# cadastrar_aluno(): cria conta pendente e salva bairro e matrícula acadêmica no PostgreSQL.

# Importações principais: database, models, schemas, services.auth, fastapi.
from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import engine
from models import Usuario
from schemas import CadastroAluno, UsuarioResposta
from services.auth import gerar_hash_senha

def cadastrar_aluno(dados: CadastroAluno) -> UsuarioResposta:
    usuario = Usuario(
        nome=dados.nome,
        email=str(dados.email),
        cpf=dados.cpf,
        bairro=dados.bairro,
        matricula_academica=dados.matricula,
        matricula_funcional=None,
        senha_hash=gerar_hash_senha(dados.senha),
        perfil="aluno",
        status="pendente",
    )
    with Session(engine) as sessao:
        sessao.add(usuario)
        try:
            sessao.commit()
        except IntegrityError:
            sessao.rollback()
            raise HTTPException(
                status_code=409,
                detail="E-mail, CPF ou matrícula já cadastrado.",
            ) from None
        sessao.refresh(usuario)
        return UsuarioResposta.model_validate(usuario)
