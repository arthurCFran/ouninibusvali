# Grade municipal: consulta e define dias/turnos da passagem do estudante.
# Dependencies: FastAPI (rotas/403/404), SQLAlchemy (sessão/transação),
# models.GradeSemanal (persistência), schemas_transport.GradeEntrada (validação)
# e services.permissions.exigir_agente (somente agentes aprovados).
# Importações principais: database, models, schemas, schemas_transport, services.permissions.
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from database import engine
from models import GradeSemanal, Usuario
from schemas import UsuarioResposta
from schemas_transport import GradeEntrada
from services.permissions import exigir_agente

router = APIRouter(prefix="/prefeitura/alunos", tags=["Grade municipal"])


def aluno_existe(sessao: Session, aluno_id: int):
    """Confere o perfil: matrícula funcional não tem grade acadêmica."""
    aluno = sessao.get(Usuario, aluno_id)
    if aluno is None or aluno.perfil != "aluno":
        raise HTTPException(status_code=404, detail="Estudante não encontrado.")
    return aluno


def grade_dados(sessao: Session, aluno_id: int) -> dict:
    """Serializa a grade validada, excluindo linhas legadas ainda sem turno."""
    itens = sessao.scalars(select(GradeSemanal).where(
        GradeSemanal.aluno_id == aluno_id, GradeSemanal.turno.is_not(None)
    ).order_by(GradeSemanal.dia_semana, GradeSemanal.turno)).all()
    antigos = sessao.scalars(select(GradeSemanal.id).where(
        GradeSemanal.aluno_id == aluno_id, GradeSemanal.turno.is_(None)
    )).all()
    return {"aluno_id": aluno_id,
            "dias_turnos": [{"dia_semana": x.dia_semana, "turno": x.turno} for x in itens],
            "grade_legacy_pendente": bool(antigos)}


@router.get("/{aluno_id}/grade")
def consultar_grade_aluno(aluno_id: int,
                          agente: UsuarioResposta = Depends(exigir_agente)):
    """Visualiza a agenda de transporte aprovada por órgão municipal."""
    with Session(engine) as sessao:
        aluno_existe(sessao, aluno_id)
        return grade_dados(sessao, aluno_id)


@router.put("/{aluno_id}/grade")
def definir_grade_aluno(aluno_id: int, dados: GradeEntrada,
                       agente: UsuarioResposta = Depends(exigir_agente)):
    """Substitui atomicamente dias/turnos; é a única rota de alteração da grade."""
    with Session(engine) as sessao:
        aluno_existe(sessao, aluno_id)
        for antigo in sessao.scalars(select(GradeSemanal).where(
            GradeSemanal.aluno_id == aluno_id
        ).with_for_update()).all():
            sessao.delete(antigo)
        sessao.flush()
        for item in dados.dias_turnos:
            sessao.add(GradeSemanal(aluno_id=aluno_id,
                dia_semana=item.dia_semana, turno=item.turno))
        sessao.commit()
        return grade_dados(sessao, aluno_id)
