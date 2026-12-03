# listar_alunos_pendentes(): consulta as solicitações abertas.
# analisar_cadastro(): registra a decisão sobre uma solicitação.

# Importações principais: database, models, schemas, fastapi, datetime.
from fastapi import HTTPException
from datetime import date
from sqlalchemy import select
from sqlalchemy.orm import Session

from database import engine
from models import Usuario
from schemas import UsuarioResposta

def listar_alunos_pendentes() -> list[UsuarioResposta]:
    with Session(engine) as sessao:
        alunos = sessao.scalars(
            select(Usuario)
            .where(Usuario.perfil == "aluno", Usuario.status == "pendente")
            .order_by(Usuario.id)
        ).all()
        return [UsuarioResposta.model_validate(aluno) for aluno in alunos]

def analisar_cadastro(aluno_id: int, novo_status: str) -> UsuarioResposta:
    with Session(engine) as sessao:
        aluno = sessao.scalar(
            select(Usuario).where(Usuario.id == aluno_id).with_for_update()
        )
        if aluno is None or aluno.perfil != "aluno":
            raise HTTPException(status_code=404, detail="Aluno não encontrado.")
        if aluno.comprovante_pdf is None:
            raise HTTPException(
                status_code=409, detail="O aluno ainda não enviou comprovante."
            )
        if aluno.status != "pendente":
            raise HTTPException(
                status_code=409, detail="Esse cadastro já foi analisado."
            )
        aluno.status = novo_status
        if novo_status == "aprovado":
            hoje = date.today()
            fim_mes = 6 if hoje.month <= 6 else 12
            aluno.comprovante_valido_ate = date(hoje.year, 6, 30) if fim_mes == 6 else date(hoje.year, 12, 31)
        else:
            aluno.comprovante_valido_ate = None
        sessao.commit()
        sessao.refresh(aluno)
        return UsuarioResposta.model_validate(aluno)
