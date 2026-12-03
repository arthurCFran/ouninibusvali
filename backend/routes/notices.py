# criar_aviso(): prefeitura envia comunicação para público ou usuário.
# meus_avisos(): consulta mensagens da sessão autenticada.
# marcar_lido(): registra leitura sem afetar outros destinatários.
# Origens: models.Aviso/AvisoLeitura, services.auth e services.permissions.

from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import engine
from models import Aviso, AvisoLeitura, Usuario
from schemas import UsuarioResposta
from services.auth import obter_usuario_atual
from services.permissions import exigir_agente

router = APIRouter(tags=["Avisos"])

class AvisoEntrada(BaseModel):
    titulo: str = Field(min_length=3, max_length=150)
    mensagem: str = Field(min_length=5, max_length=1000)
    publico: Literal["todos", "aluno", "motorista", "agente"] = "todos"
    destinatario_id: int | None = Field(default=None, gt=0)


def visivel(usuario: UsuarioResposta):
    return or_(Aviso.destinatario_id == usuario.id,
        (Aviso.destinatario_id.is_(None)) & Aviso.publico.in_(["todos", usuario.perfil]))

@router.post("/prefeitura/avisos", status_code=201)
def criar_aviso(dados: AvisoEntrada, agente: UsuarioResposta = Depends(exigir_agente)):
    with Session(engine) as sessao:
        if dados.destinatario_id is not None and sessao.get(Usuario, dados.destinatario_id) is None:
            raise HTTPException(status_code=404, detail="Destinatário não encontrado.")
        aviso = Aviso(**dados.model_dump())
        sessao.add(aviso)
        sessao.commit()
        sessao.refresh(aviso)
        return {"id": aviso.id, "titulo": aviso.titulo, "publico": aviso.publico}

@router.get("/prefeitura/avisos")
def listar_avisos(agente: UsuarioResposta = Depends(exigir_agente)):
    with Session(engine) as sessao:
        return [{"id": a.id, "titulo": a.titulo, "mensagem": a.mensagem,
            "publico": a.publico, "criado_em": a.criado_em}
            for a in sessao.scalars(select(Aviso).order_by(Aviso.id.desc()).limit(100))]

@router.get("/auth/me/avisos")
def meus_avisos(usuario: UsuarioResposta = Depends(obter_usuario_atual)):
    with Session(engine) as sessao:
        avisos = sessao.scalars(select(Aviso).where(visivel(usuario)).order_by(Aviso.id.desc()).limit(100)).all()
        lidos = set(sessao.scalars(select(AvisoLeitura.aviso_id).where(
            AvisoLeitura.usuario_id == usuario.id,
            AvisoLeitura.aviso_id.in_([a.id for a in avisos]))).all())
        return [{"id": a.id, "titulo": a.titulo, "mensagem": a.mensagem,
            "criado_em": a.criado_em, "viagem_id": a.viagem_id, "lido": a.id in lidos}
            for a in avisos]

@router.post("/auth/me/avisos/{aviso_id}/ler")
def marcar_lido(aviso_id: int, usuario: UsuarioResposta = Depends(obter_usuario_atual)):
    with Session(engine) as sessao:
        aviso = sessao.scalar(select(Aviso).where(Aviso.id == aviso_id, visivel(usuario)))
        if aviso is None:
            raise HTTPException(status_code=404, detail="Aviso indisponível.")
        existe = sessao.scalar(select(AvisoLeitura.id).where(
            AvisoLeitura.aviso_id == aviso_id, AvisoLeitura.usuario_id == usuario.id))
        if existe is None:
            sessao.add(AvisoLeitura(aviso_id=aviso_id, usuario_id=usuario.id))
            try:
                sessao.commit()
            except IntegrityError:
                sessao.rollback()  # Leitura repetida de outra aba é idempotente.
        return {"lido": True}
