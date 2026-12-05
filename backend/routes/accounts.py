# atualizar_funcionario(): prefeitura edita funcionário e controla inativação.
# solicitar_recuperacao(): emite código temporário após conferência presencial de identidade.
# alterar_senha(): troca mediante senha atual; recuperar_senha(): consome código único.
# Origens: models.Usuario/RecuperacaoAcesso e services.auth. Nunca registra códigos em logs.

import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone

import bcrypt
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field, model_validator
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import engine
from models import RecuperacaoAcesso, Usuario, Viagem
from schemas import UsuarioResposta
from services.auth import gerar_hash_senha, obter_usuario_atual
from services.permissions import exigir_agente

router = APIRouter(tags=["Contas"])

LIMITE_TENTATIVAS_RECUPERACAO = 5
PREFIXO_CODIGO_NUMERICO = "v2$"

class EditarFuncionarioEntrada(BaseModel):
    nome: str | None = Field(default=None, min_length=3, max_length=150)
    email: EmailStr | None = None
    matricula_funcional: str | None = Field(default=None, min_length=1, max_length=30)
    status: str | None = Field(default=None, pattern="^(aprovado|inativo)$")

    @model_validator(mode="after")
    def conferir(self):
        if not self.model_fields_set:
            raise ValueError("Informe pelo menos um campo.")
        return self

class TrocarSenhaEntrada(BaseModel):
    senha_atual: str = Field(min_length=1, max_length=72)
    nova_senha: str = Field(min_length=8, max_length=72)

class RecuperarSenhaEntrada(BaseModel):
    codigo: str = Field(pattern=r"^([0-9]{6}|[A-Za-z0-9_-]{32,128})$")
    email: EmailStr | None = None
    nova_senha: str = Field(min_length=8, max_length=72)


def senha_valida(senha: str):
    if len(senha.encode("utf-8")) > 72:
        raise HTTPException(status_code=422, detail="Senha deve ter no máximo 72 bytes.")


def consultar_funcionario(sessao: Session, id: int) -> Usuario:
    u = sessao.scalar(select(Usuario).where(Usuario.id == id).with_for_update())
    if u is None or u.perfil not in ("agente", "motorista"):
        raise HTTPException(status_code=404, detail="Funcionário não encontrado.")
    return u

@router.patch("/prefeitura/funcionarios/{usuario_id}")
def atualizar_funcionario(usuario_id: int, dados: EditarFuncionarioEntrada,
                          agente: UsuarioResposta = Depends(exigir_agente)):
    with Session(engine) as sessao:
        funcionario = consultar_funcionario(sessao, usuario_id)
        if funcionario.perfil == "agente" and not agente.supervisor:
            raise HTTPException(status_code=403, detail="Somente supervisores editam agentes.")
        campos = dados.model_dump(exclude_unset=True)
        if campos.get("status") == "inativo":
            if funcionario.id == agente.id:
                raise HTTPException(status_code=409, detail="Não é permitido desativar a própria conta.")
            if funcionario.perfil == "agente" and funcionario.supervisor:
                outros = int(sessao.scalar(select(func.count(Usuario.id)).where(
                    Usuario.perfil == "agente", Usuario.status == "aprovado",
                    Usuario.supervisor.is_(True), Usuario.id != funcionario.id)) or 0)
                if outros == 0:
                    raise HTTPException(status_code=409, detail="O último supervisor não pode ser desativado.")
            if funcionario.perfil == "motorista":
                ha_viagem = sessao.scalar(select(Viagem.id).where(
                    Viagem.motorista_id == funcionario.id,
                    Viagem.status.in_(["agendada", "em_andamento"])))
                if ha_viagem is not None:
                    raise HTTPException(status_code=409, detail="Reatribua ou cancele as viagens do motorista antes de desativá-lo.")
        for campo, valor in campos.items():
            setattr(funcionario, campo, str(valor).strip().lower() if campo == "email" else valor)
        if "status" in campos:
            funcionario.sessao_versao += 1
        try:
            sessao.commit()
        except IntegrityError:
            sessao.rollback()
            raise HTTPException(status_code=409, detail="E-mail ou matrícula funcional já cadastrados.") from None
        return {"id": funcionario.id, "nome": funcionario.nome, "email": funcionario.email,
            "matricula_funcional": funcionario.matricula_funcional,
            "perfil": funcionario.perfil, "status": funcionario.status,
            "supervisor": funcionario.supervisor}

@router.post("/auth/alterar-senha")
def alterar_senha(dados: TrocarSenhaEntrada,
                 atual: UsuarioResposta = Depends(obter_usuario_atual)):
    senha_valida(dados.nova_senha)
    if len(dados.senha_atual.encode("utf-8")) > 72:
        raise HTTPException(status_code=401, detail="Senha atual incorreta.")
    with Session(engine) as sessao:
        usuario = sessao.scalar(select(Usuario).where(Usuario.id == atual.id).with_for_update())
        if not usuario or not bcrypt.checkpw(dados.senha_atual.encode("utf-8"), usuario.senha_hash.encode("utf-8")):
            raise HTTPException(status_code=401, detail="Senha atual incorreta.")
        if dados.nova_senha == dados.senha_atual:
            raise HTTPException(status_code=422, detail="A nova senha deve ser diferente.")
        usuario.senha_hash = gerar_hash_senha(dados.nova_senha)
        usuario.sessao_versao += 1
        usuario.troca_senha_obrigatoria = False
        sessao.commit()
        return {"mensagem": "Senha alterada. Entre novamente com a nova senha."}

def hash_codigo_numerico(codigo: str, usuario_id: int, sal: str) -> str:
    mensagem = f"recuperacao:{usuario_id}:{sal}:{codigo}".encode()
    resumo = hmac.new(os.environ["JWT_SECRET"].encode(), mensagem, "sha256").hexdigest()
    return f"{PREFIXO_CODIGO_NUMERICO}{sal}{resumo[:45]}"


@router.post("/prefeitura/usuarios/{usuario_id}/codigo-recuperacao")
def solicitar_recuperacao(usuario_id: int, agente: UsuarioResposta = Depends(exigir_agente)):
    """Agente verifica identidade fora do sistema; código retornado apenas uma vez."""
    with Session(engine) as sessao:
        usuario = sessao.scalar(select(Usuario).where(Usuario.id == usuario_id).with_for_update())
        if usuario is None:
            raise HTTPException(status_code=404, detail="Usuário não encontrado.")
        if usuario.perfil != "aluno" and not agente.supervisor:
            raise HTTPException(status_code=403, detail="Recuperação de funcionários exige supervisor.")
        codigo = f"{secrets.randbelow(1_000_000):06d}"
        agora = datetime.now(timezone.utc)
        anteriores = sessao.scalars(select(RecuperacaoAcesso).where(
            RecuperacaoAcesso.usuario_id == usuario_id,
            RecuperacaoAcesso.utilizado_em.is_(None))).all()
        for anterior in anteriores:
            anterior.utilizado_em = agora
        sessao.add(RecuperacaoAcesso(usuario_id=usuario_id, gerado_por=agente.id,
            codigo_hash=hash_codigo_numerico(codigo, usuario_id, secrets.token_hex(8)),
            expira_em=agora + timedelta(minutes=20)))
        sessao.commit()
        return {"codigo": codigo, "expira_em": (agora + timedelta(minutes=20)).isoformat(),
            "aviso": "Código exibido uma única vez. Entregue após confirmar identidade; não compartilhe em chats públicos."}

@router.post("/auth/recuperar-senha")
def recuperar_senha(dados: RecuperarSenhaEntrada):
    senha_valida(dados.nova_senha)
    numerico = len(dados.codigo) == 6
    erro = HTTPException(status_code=400, detail="Código inválido ou expirado.")
    with Session(engine) as sessao:
        consulta_usuario = select(Usuario)
        if numerico:
            if dados.email is None:
                raise erro
            consulta_usuario = consulta_usuario.where(Usuario.email == dados.email.lower())
        else:
            codigo_legado = hashlib.sha256(dados.codigo.encode()).hexdigest()
            consulta_usuario = consulta_usuario.where(Usuario.id == select(
                RecuperacaoAcesso.usuario_id
            ).where(RecuperacaoAcesso.codigo_hash == codigo_legado).scalar_subquery())

        usuario = sessao.scalar(consulta_usuario.with_for_update())
        if usuario is None:
            raise erro
        recuperacao = sessao.scalar(select(RecuperacaoAcesso).where(
            RecuperacaoAcesso.usuario_id == usuario.id,
            RecuperacaoAcesso.utilizado_em.is_(None),
        ).order_by(RecuperacaoAcesso.id.desc()).limit(1))
        agora = datetime.now(timezone.utc)
        if recuperacao is None:
            raise erro
        expira_em = recuperacao.expira_em
        if expira_em.tzinfo is None:
            expira_em = expira_em.replace(tzinfo=timezone.utc)
        if expira_em <= agora:
            raise erro

        hash_salvo = recuperacao.codigo_hash
        if numerico:
            if not hash_salvo.startswith(PREFIXO_CODIGO_NUMERICO):
                raise erro
            sal = hash_salvo[len(PREFIXO_CODIGO_NUMERICO):len(PREFIXO_CODIGO_NUMERICO) + 16]
            esperado = hash_codigo_numerico(dados.codigo, usuario.id, sal)
            if not hmac.compare_digest(hash_salvo, esperado):
                recuperacao.tentativas_invalidas += 1
                if recuperacao.tentativas_invalidas >= LIMITE_TENTATIVAS_RECUPERACAO:
                    recuperacao.utilizado_em = agora
                sessao.commit()
                raise erro
        elif not hmac.compare_digest(hash_salvo, codigo_legado):
            raise erro

        usuario.senha_hash = gerar_hash_senha(dados.nova_senha)
        usuario.sessao_versao += 1
        usuario.troca_senha_obrigatoria = False
        recuperacao.utilizado_em = agora
        sessao.commit()
        return {"mensagem": "Senha redefinida. Faça login novamente."}
