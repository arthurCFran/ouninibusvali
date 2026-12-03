# criar_recorrencia(): gera viagens futuras numa operação atômica.
# cancelar_viagem(): cancela sem excluir reservas e avisa os envolvidos.
# relatorio_operacao(): resume ocupação, embarques e faltas por período.
# Origens: models (entidades), services.transport (validações), SQLAlchemy (persistência).

from datetime import date, datetime, time, timedelta, timezone
from typing import Literal
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import engine
from models import Aviso, Onibus, Reserva, Rota, Usuario, Viagem
from schemas import UsuarioResposta
from services.permissions import exigir_agente
from services.transport import apresentar_viagem, data_utc
from routes.management import validar_atribuicoes, validar_conflitos

router = APIRouter(prefix="/prefeitura", tags=["Operação municipal"])
FUSO = ZoneInfo("America/Sao_Paulo")


class RecorrenciaEntrada(BaseModel):
    rota_id: int = Field(gt=0)
    onibus_id: int = Field(gt=0)
    motorista_id: int = Field(gt=0)
    capacidade: int = Field(ge=1, le=100)
    turno: Literal["matutino", "noturno"]
    inicio: date
    fim: date
    dias_semana: list[int] = Field(min_length=1, max_length=7)
    horario: time

    @model_validator(mode="after")
    def validar_periodo(self):
        if self.fim < self.inicio or (self.fim - self.inicio).days > 62:
            raise ValueError("O período deve ter de 1 a 63 dias.")
        if len(set(self.dias_semana)) != len(self.dias_semana) or any(d < 0 or d > 6 for d in self.dias_semana):
            raise ValueError("Os dias da semana devem ser distintos e estar entre 0 e 6.")
        if self.horario.tzinfo is not None:
            raise ValueError("Informe somente hora local de Brasília, sem fuso.")
        return self


class CancelamentoEntrada(BaseModel):
    motivo: str = Field(min_length=10, max_length=300)


@router.post("/viagens/recorrentes", status_code=201)
def criar_recorrencia(dados: RecorrenciaEntrada, agente: UsuarioResposta = Depends(exigir_agente)):
    """Cria toda a série ou nenhuma viagem; evita cadastros parciais silenciosos."""
    dias = [dados.inicio + timedelta(days=i) for i in range((dados.fim - dados.inicio).days + 1)]
    datas = [dia for dia in dias if dia.weekday() in dados.dias_semana]
    if not datas or len(datas) > 63:
        raise HTTPException(status_code=422, detail="Nenhum dia aplicável ou limite excedido.")
    partidas = [datetime.combine(dia, dados.horario, tzinfo=FUSO).astimezone(timezone.utc) for dia in datas]
    if any(partida <= datetime.now(timezone.utc) for partida in partidas):
        raise HTTPException(status_code=422, detail="Todas as partidas devem estar no futuro.")
    with Session(engine) as sessao:
        validar_atribuicoes(sessao, dados.rota_id, dados.onibus_id, dados.motorista_id, dados.capacidade)
        criadas: list[Viagem] = []
        for dia, partida in zip(datas, partidas):
            validar_conflitos(sessao, partida, dados.onibus_id, dados.motorista_id)
            existe = sessao.scalar(select(Viagem.id).where(
                Viagem.rota_id == dados.rota_id, Viagem.data_servico == dia,
                Viagem.turno == dados.turno, Viagem.status != "cancelada"
            ))
            if existe is not None:
                raise HTTPException(status_code=409, detail=f"Já existe viagem na rota no dia {dia} ({dados.turno}).")
            viagem = Viagem(rota_id=dados.rota_id, onibus_id=dados.onibus_id,
                motorista_id=dados.motorista_id, capacidade=dados.capacidade,
                partida=partida, data_servico=dia, turno=dados.turno, status="agendada")
            sessao.add(viagem)
            try:
                sessao.flush()  # Consulta seguinte vê as viagens já planejadas nesta transação.
            except IntegrityError:
                sessao.rollback()
                raise HTTPException(status_code=409, detail="Conflito com viagem existente. Nenhuma viagem foi criada.") from None
            criadas.append(viagem)
        resultado = [apresentar_viagem(sessao, v) for v in criadas]
        sessao.commit()
        return {"criadas": len(criadas), "viagens": resultado}


@router.post("/viagens/{viagem_id}/cancelar")
def cancelar_viagem(viagem_id: int, dados: CancelamentoEntrada,
                   agente: UsuarioResposta = Depends(exigir_agente)):
    """Preserva reservas e gera avisos privados para cada passageiro e motorista."""
    with Session(engine) as sessao:
        viagem = sessao.scalar(select(Viagem).where(Viagem.id == viagem_id).with_for_update())
        if viagem is None:
            raise HTTPException(status_code=404, detail="Viagem não encontrada.")
        if viagem.status != "agendada":
            raise HTTPException(status_code=409, detail="Apenas viagens agendadas podem ser canceladas.")
        viagem.status = "cancelada"
        viagem.cancelada_em = datetime.now(timezone.utc)
        viagem.motivo_cancelamento = dados.motivo.strip()
        titulo = "Viagem cancelada"
        mensagem = f"A viagem #{viagem.id} foi cancelada pela prefeitura. Motivo: {viagem.motivo_cancelamento}"
        ids = set(sessao.scalars(select(Reserva.aluno_id).where(
            Reserva.viagem_id == viagem.id, Reserva.cancelada_em.is_(None)
        )).all())
        if viagem.motorista_id is not None:
            ids.add(viagem.motorista_id)
        for usuario_id in ids:
            sessao.add(Aviso(titulo=titulo, mensagem=mensagem, publico="todos",
                destinatario_id=usuario_id, viagem_id=viagem.id))
        sessao.commit()
        return {"id": viagem.id, "status": "cancelada", "avisados": len(ids),
                "motivo_cancelamento": viagem.motivo_cancelamento}


@router.get("/relatorios/operacao")
def relatorio_operacao(
    inicio: date = Query(...), fim: date = Query(...),
    agente: UsuarioResposta = Depends(exigir_agente),
):
    """Agrega somente números operacionais, sem divulgar dados pessoais."""
    if fim < inicio or (fim - inicio).days > 366:
        raise HTTPException(status_code=422, detail="Selecione um intervalo de até 366 dias.")
    with Session(engine) as sessao:
        viagens = sessao.scalars(select(Viagem).where(
            Viagem.data_servico >= inicio, Viagem.data_servico <= fim
        ).order_by(Viagem.data_servico, Viagem.id)).all()
        ids = [v.id for v in viagens]
        contagens = {}
        if ids:
            for v_id, total, embarques, faltas in sessao.execute(select(
                Reserva.viagem_id, func.count(Reserva.id),
                func.count(Reserva.embarcou_em), func.count(Reserva.faltou_em)
            ).where(Reserva.viagem_id.in_(ids), Reserva.cancelada_em.is_(None))
            .group_by(Reserva.viagem_id)):
                contagens[v_id] = (int(total), int(embarques), int(faltas))
        # Contagem independente: cancelamentos do ALUNO não são viagens canceladas.
        cancelamentos = {}
        if ids:
            cancelamentos = dict(sessao.execute(select(
                Reserva.viagem_id, func.count(Reserva.id)
            ).where(
                Reserva.viagem_id.in_(ids), Reserva.cancelada_em.is_not(None)
            ).group_by(Reserva.viagem_id)).all())
        itens = []
        for v in viagens:
            total, embarques, faltas = contagens.get(v.id, (0, 0, 0))
            itens.append({"viagem_id": v.id, "data": v.data_servico.isoformat() if v.data_servico else None,
                "turno": v.turno, "status": v.status, "capacidade": v.capacidade,
                "reservas": total, "embarques": embarques, "faltas": faltas,
                "cancelamentos_alunos": int(cancelamentos.get(v.id, 0))})
        return {"inicio": inicio.isoformat(), "fim": fim.isoformat(),
            "viagens": len(viagens), "canceladas": sum(v.status == "cancelada" for v in viagens),
            "concluidas": sum(v.status == "concluida" for v in viagens),
            "reservas": sum(i["reservas"] for i in itens),
            "embarques": sum(i["embarques"] for i in itens),
            "faltas": sum(i["faltas"] for i in itens),
            "cancelamentos_alunos": sum(i["cancelamentos_alunos"] for i in itens),
            "ocupacao_media": round(sum(i["reservas"] for i in itens if i["status"] != "cancelada") / max(1, sum(i["capacidade"] for i in itens if i["status"] != "cancelada")) * 100, 2),
            "itens": itens}
