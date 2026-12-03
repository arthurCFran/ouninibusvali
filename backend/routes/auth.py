# login(): expõe a autenticação JWT na API.
# consultar_meu_perfil(): retorna o usuário autenticado.

# Importações principais: schemas, services.auth, fastapi, pydantic.
from fastapi import APIRouter, Depends
from pydantic import BaseModel, EmailStr, Field

from schemas import UsuarioResposta
from services.auth import autenticar_usuario, obter_usuario_atual

router = APIRouter(prefix="/auth", tags=["Autenticação"])

class LoginEntrada(BaseModel):
    email: EmailStr
    senha: str = Field(min_length=1, max_length=72)

class LoginResposta(BaseModel):
    access_token: str
    token_type: str = "bearer"
    usuario: UsuarioResposta

@router.post("/login", response_model=LoginResposta)
def login(dados: LoginEntrada):
    token, usuario = autenticar_usuario(str(dados.email), dados.senha)
    return LoginResposta(access_token=token, usuario=usuario)

@router.get("/me", response_model=UsuarioResposta)
def consultar_meu_perfil(
    usuario: UsuarioResposta = Depends(obter_usuario_atual),
):
    return usuario
