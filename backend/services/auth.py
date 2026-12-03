# autenticar_usuario(): valida credenciais e produz o token JWT.
# obter_usuario_atual(): valida o token e consulta a conta.
# gerar_hash_senha(): cria hash bcrypt para novas contas.

# Importações principais: database, models, schemas, os, datetime.
import os
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from database import engine
from models import Usuario
from schemas import UsuarioResposta

seguranca = HTTPBearer()
ALGORITMO = "HS256"

def erro_autenticacao():
    return HTTPException(
        status_code=401,
        detail="Credenciais inválidas ou sessão expirada.",
        headers={"WWW-Authenticate": "Bearer"},
    )

def gerar_hash_senha(senha: str) -> str:
    return bcrypt.hashpw(
        senha.encode("utf-8"), bcrypt.gensalt(rounds=12)
    ).decode("utf-8")

def autenticar_usuario(email: str, senha_texto: str) -> tuple[str, UsuarioResposta]:
    email = email.strip().lower()
    senha = senha_texto.encode("utf-8")
    if len(senha) > 72:
        raise erro_autenticacao()

    with Session(engine) as sessao:
        usuario = sessao.scalar(
            select(Usuario).where(Usuario.email == email)
        )
        if usuario is None or usuario.status == "inativo":
            raise erro_autenticacao()

        if not bcrypt.checkpw(senha, usuario.senha_hash.encode("utf-8")):
            raise erro_autenticacao()

        agora = datetime.now(timezone.utc)
        token = jwt.encode(
            {
                "sub": str(usuario.id),
                "iat": agora,
                "exp": agora + timedelta(hours=2),
                "cv": usuario.sessao_versao,
            },
            os.environ["JWT_SECRET"],
            algorithm=ALGORITMO,
        )
        return token, UsuarioResposta.model_validate(usuario)

def obter_usuario_atual(
    credenciais: HTTPAuthorizationCredentials = Depends(seguranca),
) -> UsuarioResposta:
    try:
        payload = jwt.decode(
            credenciais.credentials,
            os.environ["JWT_SECRET"],
            algorithms=[ALGORITMO],
            options={"require": ["sub", "iat", "exp"]},
        )
        usuario_id = int(payload["sub"])
    except (jwt.InvalidTokenError, ValueError, TypeError):
        raise erro_autenticacao() from None

    with Session(engine) as sessao:
        usuario = sessao.get(Usuario, usuario_id)
        if usuario is None or usuario.status == "inativo":
            raise erro_autenticacao()
        if payload.get("cv", 0) != usuario.sessao_versao:
            raise erro_autenticacao()
        return UsuarioResposta.model_validate(usuario)
