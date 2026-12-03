# listar_alunos_pendentes(): rota administrativa de consulta.
# analisar_cadastro(): rota administrativa de decisão.

# Importações principais: database, models, schemas, services.permissions, services.review.
from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session
from database import engine
from models import Usuario
from pydantic import BaseModel

from schemas import UsuarioResposta
from services.permissions import exigir_agente
from services.review import (
    analisar_cadastro as registrar_decisao,
    listar_alunos_pendentes as consultar_pendentes,
)

router = APIRouter(prefix="/prefeitura", tags=["Prefeitura"])

class DecisaoCadastro(BaseModel):
    status: Literal["aprovado", "rejeitado"]

@router.get("/alunos/pendentes", response_model=list[UsuarioResposta])
def listar_alunos_pendentes(
    agente: UsuarioResposta = Depends(exigir_agente),
):
    return consultar_pendentes()

@router.get("/alunos", response_model=list[UsuarioResposta])
def consultar_cadastros(
    status: Literal["pendente", "aprovado", "rejeitado"] = Query(default="pendente"),
    agente: UsuarioResposta = Depends(exigir_agente),
):
    """Lista estudantes pelo status para a visão histórica do painel.

    Origem: Usuario (models), Session/select (SQLAlchemy), exigir_agente
    (services.permissions); nunca devolve CPF ou senha ao frontend.
    """
    with Session(engine) as sessao:
        itens = sessao.scalars(select(Usuario).where(
            Usuario.perfil == "aluno", Usuario.status == status
        ).order_by(Usuario.nome).limit(500)).all()
        return [UsuarioResposta.model_validate(item) for item in itens]


@router.patch("/alunos/{aluno_id}/status", response_model=UsuarioResposta)
def analisar_cadastro(
    aluno_id: int,
    decisao: DecisaoCadastro,
    agente: UsuarioResposta = Depends(exigir_agente),
):
    return registrar_decisao(aluno_id, decisao.status)
