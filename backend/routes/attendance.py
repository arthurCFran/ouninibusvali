# Rotas administrativas de presença após a conclusão de uma viagem.
# listar_presencas(): reúne reservas e status atuais sem expor CPF.
# corrigir_presenca(): registra justificativa e auditoria antes de alterar a reserva.
# listar_correcoes(): permite conferir quem corrigiu e por qual motivo.
# Origens: models (SQLAlchemy), schemas (Pydantic) e exigir_supervisor (permissões).

from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from database import engine
from models import Aviso, CorrecaoPresenca, Reserva, Usuario, Viagem
from schemas import UsuarioResposta
from services.permissions import exigir_agente, exigir_supervisor

router = APIRouter(prefix="/prefeitura", tags=["Correção de presenças"])


class CorrecaoPresencaEntrada(BaseModel):
    # status: o resultado que deverá aparecer no histórico do estudante.
    status: Literal["embarcou", "faltou"]
    motivo: str = Field(min_length=10, max_length=300)


def status_reserva(reserva: Reserva) -> str:
    # Reserva.embarcou_em prevalece sobre a ausência quando há registro histórico.
    if reserva.embarcou_em is not None:
        return "embarcou"
    if reserva.faltou_em is not None:
        return "faltou"
    return "sem_registro"


@router.get("/viagens/{viagem_id}/presencas")
def listar_presencas(
    viagem_id: int,
    agente: UsuarioResposta = Depends(exigir_agente),
):
    with Session(engine) as sessao:
        viagem = sessao.get(Viagem, viagem_id)
        if viagem is None:
            raise HTTPException(status_code=404, detail="Viagem não encontrada.")
        registros = sessao.execute(
            select(Reserva, Usuario)
            .join(Usuario, Usuario.id == Reserva.aluno_id)
            .where(Reserva.viagem_id == viagem_id, Reserva.cancelada_em.is_(None))
            .order_by(Usuario.nome, Reserva.id)
        ).all()
        return {
            "viagem_id": viagem.id,
            "status_viagem": viagem.status,
            "passageiros": [
                {
                    "reserva_id": reserva.id,
                    "aluno_id": aluno.id,
                    "nome": aluno.nome,
                    "matricula_academica": aluno.matricula_academica,
                    "status": status_reserva(reserva),
                }
                for reserva, aluno in registros
            ],
        }


@router.patch("/viagens/{viagem_id}/presencas/{reserva_id}")
def corrigir_presenca(
    viagem_id: int,
    reserva_id: int,
    dados: CorrecaoPresencaEntrada,
    agente: UsuarioResposta = Depends(exigir_supervisor),
):
    """Somente supervisor corrige viagens concluídas; mantém trilha de auditoria.

    O horário corrigido é o horário da retificação, não uma hora de embarque
    presumida. A justificativa e o estado anterior ficam no histórico imutável.
    """
    with Session(engine) as sessao:
        viagem = sessao.scalar(
            select(Viagem).where(Viagem.id == viagem_id).with_for_update()
        )
        if viagem is None:
            raise HTTPException(status_code=404, detail="Viagem não encontrada.")
        if viagem.status != "concluida":
            raise HTTPException(
                status_code=409,
                detail="Presenças só podem ser retificadas após a conclusão da viagem.",
            )
        reserva = sessao.scalar(
            select(Reserva)
            .where(Reserva.id == reserva_id, Reserva.viagem_id == viagem_id,
                   Reserva.cancelada_em.is_(None))
            .with_for_update()
        )
        if reserva is None:
            raise HTTPException(status_code=404, detail="Reserva não encontrada nessa viagem.")
        anterior = status_reserva(reserva)
        if anterior == dados.status:
            raise HTTPException(status_code=409, detail="A presença já possui esse status.")
        agora = datetime.now(timezone.utc)
        if dados.status == "embarcou":
            reserva.embarcou_em = agora
            reserva.faltou_em = None
        else:
            reserva.embarcou_em = None
            reserva.faltou_em = agora
        sessao.add(
            CorrecaoPresenca(
                reserva_id=reserva.id,
                agente_id=agente.id,
                status_anterior=anterior,
                status_novo=dados.status,
                motivo=dados.motivo.strip(),
                corrigida_em=agora,
            )
        )
        sessao.add(
            Aviso(
                titulo="Presença retificada",
                mensagem=(
                    f"A prefeitura corrigiu o registro da sua viagem #{viagem_id} "
                    f"para '{dados.status}'. Motivo: {dados.motivo.strip()}"
                ),
                publico="aluno",
                destinatario_id=reserva.aluno_id,
                viagem_id=viagem_id,
            )
        )
        sessao.commit()
        return {
            "reserva_id": reserva.id,
            "status_anterior": anterior,
            "status": dados.status,
            "mensagem": "Presença corrigida, auditada e comunicada ao estudante.",
        }


@router.get("/viagens/{viagem_id}/correcoes")
def listar_correcoes(
    viagem_id: int,
    agente: UsuarioResposta = Depends(exigir_supervisor),
):
    with Session(engine) as sessao:
        if sessao.get(Viagem, viagem_id) is None:
            raise HTTPException(status_code=404, detail="Viagem não encontrada.")
        eventos = sessao.execute(
            select(CorrecaoPresenca, Usuario.nome)
            .join(Usuario, Usuario.id == CorrecaoPresenca.agente_id)
            .join(Reserva, Reserva.id == CorrecaoPresenca.reserva_id)
            .where(Reserva.viagem_id == viagem_id, Reserva.cancelada_em.is_(None))
            .order_by(CorrecaoPresenca.corrigida_em.desc())
        ).all()
        return [
            {
                "id": correcao.id,
                "reserva_id": correcao.reserva_id,
                "responsavel": nome,
                "status_anterior": correcao.status_anterior,
                "status_novo": correcao.status_novo,
                "motivo": correcao.motivo,
                "corrigida_em": correcao.corrigida_em,
            }
            for correcao, nome in eventos
        ]
