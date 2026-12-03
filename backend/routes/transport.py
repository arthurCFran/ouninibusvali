# listar_rotas/viagens(): catálogo e disponibilidade do transporte.
# consultar_grade(): consulta dias/turnos definidos pela prefeitura.
# reservas(): cria, lista e cancela reservas do estudante.
# sinalizar_chegada/embarque(): recebem sinais do aluno sem GPS.
# get_grade(): somente leitura; alteração de grade fica em routes/schedules.py.

# Importações principais: database, models, schemas, schemas_transport, services.auth.
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from database import engine
from models import GradeSemanal, PosicaoViagem, Rota, Viagem
from schemas import UsuarioResposta
from schemas_transport import ReservaEntrada
from services.auth import obter_usuario_atual
from services.transport import (
    cancelar_reserva, consultar_reservas, listar_viagens, reservar_vaga, sinalizar_etapa,
)

router = APIRouter(tags=["Transporte"])


def exigir_estudante(usuario: UsuarioResposta):
    if usuario.perfil != "aluno":
        raise HTTPException(status_code=403, detail="Apenas estudantes podem usar esta operação.")


@router.get("/transportes/rotas")
def listar_rotas(usuario: UsuarioResposta = Depends(obter_usuario_atual)):
    with Session(engine) as sessao:
        rotas = sessao.scalars(select(Rota).order_by(Rota.nome)).all()
        return [{
            "id": r.id, "nome": r.nome, "origem": r.origem, "destino": r.destino,
            "latitude_origem": r.latitude_origem, "longitude_origem": r.longitude_origem,
            "latitude_destino": r.latitude_destino, "longitude_destino": r.longitude_destino,
        } for r in rotas]


@router.get("/transportes/viagens")
def consultar_viagens(
    data: date | None = Query(default=None),
    usuario: UsuarioResposta = Depends(obter_usuario_atual),
):
    return listar_viagens(data=data, aluno_id=usuario.id if usuario.perfil == "aluno" else None)


@router.get("/transportes/viagens/{viagem_id}/posicao")
def consultar_posicao(
    viagem_id: int, usuario: UsuarioResposta = Depends(obter_usuario_atual)
):
    from models import Reserva
    with Session(engine) as sessao:
        viagem = sessao.get(Viagem, viagem_id)
        if viagem is None:
            raise HTTPException(status_code=404, detail="Viagem não encontrada.")
        if usuario.perfil == "aluno":
            autorizado = sessao.scalar(select(Reserva.id).where(
                Reserva.aluno_id == usuario.id, Reserva.viagem_id == viagem_id,
                Reserva.cancelada_em.is_(None),
            ))
            if autorizado is None:
                raise HTTPException(status_code=403, detail="Reserve a viagem para acompanhar o veículo.")
        elif usuario.perfil == "motorista" and viagem.motorista_id != usuario.id:
            raise HTTPException(status_code=403, detail="Esta viagem pertence a outro motorista.")
        posicao = sessao.get(PosicaoViagem, viagem_id)
        if posicao is None:
            return {"latitude": None, "longitude": None, "atualizada_em": None}
        return {
            "latitude": posicao.latitude, "longitude": posicao.longitude,
            "atualizada_em": posicao.atualizada_em,
        }


@router.get("/alunos/me/grade")
def consultar_grade(usuario: UsuarioResposta = Depends(obter_usuario_atual)):
    exigir_estudante(usuario)
    with Session(engine) as sessao:
        return {
            "dias_semana": sorted(set(item.dia_semana for item in sessao.scalars(select(GradeSemanal).where(
                GradeSemanal.aluno_id == usuario.id, GradeSemanal.turno.is_not(None)
            )))),
            "dias_turnos": [{"dia_semana": item.dia_semana, "turno": item.turno}
                for item in sessao.scalars(select(GradeSemanal).where(
                    GradeSemanal.aluno_id == usuario.id, GradeSemanal.turno.is_not(None)
                ).order_by(GradeSemanal.dia_semana, GradeSemanal.turno))],
            "aviso": "Grade definida pela prefeitura com dias e turnos de transporte.",
        }


@router.put("/alunos/me/grade")
def grade_somente_prefeitura(usuario: UsuarioResposta = Depends(obter_usuario_atual)):
    """Mantém URL antiga, mas bloqueia alterações pelos estudantes."""
    exigir_estudante(usuario)
    raise HTTPException(status_code=403,
        detail="A grade semanal deve ser configurada pela prefeitura.")


@router.get("/alunos/me/reservas")
def minhas_reservas(usuario: UsuarioResposta = Depends(obter_usuario_atual)):
    exigir_estudante(usuario)
    return consultar_reservas(usuario.id)


@router.post("/alunos/me/reservas", status_code=201)
def criar_reserva(dados: ReservaEntrada, usuario: UsuarioResposta = Depends(obter_usuario_atual)):
    exigir_estudante(usuario)
    return reservar_vaga(usuario.id, dados.viagem_id, dados.parada_id)


@router.delete("/alunos/me/reservas/{reserva_id}")
def excluir_reserva(reserva_id: int, usuario: UsuarioResposta = Depends(obter_usuario_atual)):
    exigir_estudante(usuario)
    return cancelar_reserva(usuario.id, reserva_id)


@router.post("/alunos/me/reservas/{reserva_id}/chegada")
def sinalizar_chegada(reserva_id: int, usuario: UsuarioResposta = Depends(obter_usuario_atual)):
    """Aluno indica presença no ponto contratado, sem usar GPS."""
    exigir_estudante(usuario)
    return sinalizar_etapa(usuario.id, reserva_id, "chegada")


@router.post("/alunos/me/reservas/{reserva_id}/embarque")
def sinalizar_embarque(reserva_id: int, usuario: UsuarioResposta = Depends(obter_usuario_atual)):
    """Autodeclaração do aluno; motorista mantém confirmação final."""
    exigir_estudante(usuario)
    return sinalizar_etapa(usuario.id, reserva_id, "embarque")
