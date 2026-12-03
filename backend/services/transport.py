# listar_viagens(): apresenta horários e vagas disponíveis.
# reservar_vaga(): aplica aprovação, grade, prazo e lotação de forma transacional.
# cancelar_reserva(): registra cancelamento voluntário sem apagar o histórico.
# consultar_reservas(): retorna a agenda e ponto/horário planejado.
# sinalizar_etapa(): recebe presença no ponto e autodeclaração de embarque.
# Importações: FastAPI para erros, SQLAlchemy para transações e models para entidades.

from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import engine
from models import GradeSemanal, Onibus, ParadaRota, PosicaoViagem, Reserva, Rota, SolicitacaoExtra, Usuario, Viagem

FUSO = ZoneInfo("America/Sao_Paulo")
ANTECEDENCIA_MINIMA = timedelta(hours=12)


def data_utc(data: datetime) -> datetime:
    if data.tzinfo is None:
        return data.replace(tzinfo=timezone.utc)
    return data.astimezone(timezone.utc)


def validar_prazo(partida: datetime, agora: datetime | None = None) -> bool:
    momento = agora or datetime.now(timezone.utc)
    return data_utc(partida) - data_utc(momento) >= ANTECEDENCIA_MINIMA


def ocupacao(sessao: Session, viagem_id: int) -> int:
    return int(sessao.scalar(select(func.count(Reserva.id)).where(
        Reserva.viagem_id == viagem_id, Reserva.cancelada_em.is_(None)
    )) or 0)


def apresentar_viagem(sessao: Session, viagem: Viagem, aluno_id: int | None = None) -> dict:
    rota = sessao.get(Rota, viagem.rota_id)
    onibus = sessao.get(Onibus, viagem.onibus_id)
    motorista = sessao.get(Usuario, viagem.motorista_id) if viagem.motorista_id else None
    reservados = ocupacao(sessao, viagem.id)
    minha_reserva = None
    if aluno_id is not None:
        minha_reserva = sessao.scalar(select(Reserva.id).where(
            Reserva.aluno_id == aluno_id, Reserva.viagem_id == viagem.id,
            Reserva.cancelada_em.is_(None),
        ))
    return {
        "id": viagem.id,
        "rota_id": viagem.rota_id,
        "rota_nome": rota.nome if rota else "Rota removida",
        "origem": rota.origem if rota else "",
        "destino": rota.destino if rota else "",
        "latitude_origem": rota.latitude_origem if rota else None,
        "longitude_origem": rota.longitude_origem if rota else None,
        "latitude_destino": rota.latitude_destino if rota else None,
        "longitude_destino": rota.longitude_destino if rota else None,
        "onibus_id": viagem.onibus_id,
        "placa": onibus.placa if onibus else "",
        "motorista_id": viagem.motorista_id,
        "motorista_nome": motorista.nome if motorista else "Não atribuído",
        "partida": data_utc(viagem.partida).isoformat(),
        "capacidade": viagem.capacidade,
        "ocupacao": reservados,
        "vagas_disponiveis": max(0, viagem.capacidade - reservados),
        "status": viagem.status,
        "turno": viagem.turno,
        "minha_reserva": minha_reserva is not None,
        "pode_reservar": viagem.status == "agendada" and validar_prazo(viagem.partida),
    }



def apresentar_viagens(sessao: Session, viagens: list[Viagem], aluno_id: int | None = None) -> list[dict]:
    """Carrega rotas, ônibus, motoristas e contagens em lotes para evitar N+1 queries."""
    if not viagens:
        return []
    ids = [v.id for v in viagens]
    rotas = {r.id: r for r in sessao.scalars(select(Rota).where(Rota.id.in_(set(v.rota_id for v in viagens))))}
    onibus = {b.id: b for b in sessao.scalars(select(Onibus).where(Onibus.id.in_(set(v.onibus_id for v in viagens))))}
    motoristas_ids = {v.motorista_id for v in viagens if v.motorista_id is not None}
    motoristas = {m.id: m for m in sessao.scalars(select(Usuario).where(Usuario.id.in_(motoristas_ids)))} if motoristas_ids else {}
    contagens = dict(sessao.execute(select(Reserva.viagem_id, func.count(Reserva.id))
        .where(Reserva.viagem_id.in_(ids), Reserva.cancelada_em.is_(None))
        .group_by(Reserva.viagem_id)).all())
    minhas = set(sessao.scalars(select(Reserva.viagem_id).where(
        Reserva.viagem_id.in_(ids), Reserva.aluno_id == aluno_id,
        Reserva.cancelada_em.is_(None))).all()) if aluno_id is not None else set()
    saida = []
    for v in viagens:
        rota, bus, motorista = rotas.get(v.rota_id), onibus.get(v.onibus_id), motoristas.get(v.motorista_id)
        ocupada = int(contagens.get(v.id, 0))
        saida.append({
            "id": v.id, "rota_id": v.rota_id, "rota_nome": rota.nome if rota else "Rota removida",
            "origem": rota.origem if rota else "", "destino": rota.destino if rota else "",
            "latitude_origem": rota.latitude_origem if rota else None,
            "longitude_origem": rota.longitude_origem if rota else None,
            "latitude_destino": rota.latitude_destino if rota else None,
            "longitude_destino": rota.longitude_destino if rota else None,
            "onibus_id": v.onibus_id, "placa": bus.placa if bus else "",
            "motorista_id": v.motorista_id,
            "motorista_nome": motorista.nome if motorista else "Não atribuído",
            "partida": data_utc(v.partida).isoformat(), "capacidade": v.capacidade,
            "ocupacao": ocupada, "vagas_disponiveis": max(0, v.capacidade - ocupada),
            "status": v.status, "turno": v.turno, "minha_reserva": v.id in minhas,
            "motivo_cancelamento": v.motivo_cancelamento,
            "cancelada_em": data_utc(v.cancelada_em).isoformat() if v.cancelada_em else None,
            "pode_reservar": v.status == "agendada" and validar_prazo(v.partida),
        })
    return saida

def listar_viagens(data: date | None = None, aluno_id: int | None = None) -> list[dict]:
    with Session(engine) as sessao:
        consulta = select(Viagem)
        if data is not None:
            inicio = datetime.combine(data, datetime.min.time(), tzinfo=FUSO).astimezone(timezone.utc)
            fim = datetime.combine(data + timedelta(days=1), datetime.min.time(), tzinfo=FUSO).astimezone(timezone.utc)
            consulta = consulta.where(Viagem.partida >= inicio, Viagem.partida < fim)
        else:
            consulta = consulta.where(Viagem.partida >= datetime.now(timezone.utc) - timedelta(days=1))
        viagens = sessao.scalars(consulta.order_by(Viagem.partida).limit(300)).all()
        return apresentar_viagens(sessao, viagens, aluno_id)


# reservar_vaga(): recebe ponto de coleta cadastrado na mesma rota.
# O motorista confirma o embarque; a sinalização do aluno é registrada separadamente.
def reservar_vaga(aluno_id: int, viagem_id: int, parada_id: int) -> dict:
    with Session(engine) as sessao:
        # O lock na viagem serializa reservas concorrentes no PostgreSQL.
        viagem = sessao.scalar(select(Viagem).where(Viagem.id == viagem_id).with_for_update())
        if viagem is None:
            raise HTTPException(status_code=404, detail="Viagem não encontrada.")
        aluno = sessao.get(Usuario, aluno_id)
        if aluno is None or aluno.perfil != "aluno" or aluno.status != "aprovado":
            raise HTTPException(status_code=403, detail="Somente alunos aprovados podem reservar.")
        if aluno.comprovante_valido_ate is not None and aluno.comprovante_valido_ate < datetime.now(FUSO).date():
            raise HTTPException(status_code=403, detail="Comprovante do semestre vencido. Envie novo documento para análise.")
        if viagem.status != "agendada":
            raise HTTPException(status_code=409, detail="A viagem não está aberta para reservas.")
        if viagem.turno not in ("matutino", "noturno"):
            raise HTTPException(status_code=409, detail="O turno desta viagem ainda não foi definido pela prefeitura.")
        parada = sessao.get(ParadaRota, parada_id)
        if parada is None or parada.rota_id != viagem.rota_id:
            raise HTTPException(status_code=422, detail="Escolha um ponto de coleta cadastrado para esta rota.")
        if not validar_prazo(viagem.partida):
            raise HTTPException(status_code=409, detail="É necessário reservar com 12 horas de antecedência.")
        existente = sessao.scalar(select(Reserva.id).where(
            Reserva.aluno_id == aluno_id, Reserva.viagem_id == viagem_id,
            Reserva.cancelada_em.is_(None),
        ))
        if existente is not None:
            raise HTTPException(status_code=409, detail="Você já possui uma reserva nesta viagem.")
        dia = data_utc(viagem.partida).astimezone(FUSO).weekday()
        possui_aula = sessao.scalar(select(GradeSemanal.id).where(
            GradeSemanal.aluno_id == aluno_id, GradeSemanal.dia_semana == dia,
            GradeSemanal.turno == viagem.turno
        )) is not None
        excecao = sessao.scalar(select(SolicitacaoExtra.id).where(
            SolicitacaoExtra.aluno_id == aluno_id,
            SolicitacaoExtra.viagem_id == viagem_id,
            SolicitacaoExtra.status == "aprovado",
        )) is not None
        if not possui_aula and not excecao:
            raise HTTPException(status_code=403,
                detail="Essa data não está na sua grade. Solicite autorização extraordinária.")
        if ocupacao(sessao, viagem_id) >= viagem.capacidade:
            raise HTTPException(status_code=409, detail="Não há vagas disponíveis nessa viagem.")
        reserva = Reserva(aluno_id=aluno_id, viagem_id=viagem_id, parada_id=parada_id)
        sessao.add(reserva)
        try:
            sessao.commit()
        except IntegrityError:
            sessao.rollback()
            raise HTTPException(status_code=409, detail="Reserva duplicada.") from None
        sessao.refresh(reserva)
        return {"id": reserva.id, "viagem_id": viagem_id, "parada_id": parada_id, "mensagem": "Reserva confirmada."}


def cancelar_reserva(aluno_id: int, reserva_id: int) -> dict:
    """Marca cancelamento voluntário sem apagar a trilha histórica.

    A transação bloqueia a viagem, usando o mesmo lock de reservar_vaga().
    Assim, cancelamentos e reservas concorrentes atualizam a lotação em ordem.
    """
    with Session(engine) as sessao:
        reserva_local = sessao.get(Reserva, reserva_id)
        if reserva_local is None or reserva_local.aluno_id != aluno_id:
            raise HTTPException(status_code=404, detail="Reserva não encontrada.")
        viagem = sessao.scalar(select(Viagem).where(
            Viagem.id == reserva_local.viagem_id
        ).with_for_update())
        reserva = sessao.scalar(select(Reserva).where(
            Reserva.id == reserva_id, Reserva.aluno_id == aluno_id
        ).with_for_update())
        if reserva is None or reserva.cancelada_em is not None:
            raise HTTPException(status_code=409, detail="Esta reserva já foi cancelada.")
        if viagem is None or viagem.status != "agendada" or data_utc(viagem.partida) <= datetime.now(timezone.utc):
            raise HTTPException(status_code=409, detail="Esta viagem não permite mais cancelamento.")
        reserva.cancelada_em = datetime.now(timezone.utc)
        sessao.commit()
        return {"mensagem": "Reserva cancelada; vaga liberada.",
                "reserva_id": reserva.id, "cancelada_em": reserva.cancelada_em}


def consultar_reservas(aluno_id: int) -> list[dict]:
    with Session(engine) as sessao:
        pares = sessao.execute(select(Reserva, Viagem).join(Viagem, Reserva.viagem_id == Viagem.id)
            .where(Reserva.aluno_id == aluno_id).order_by(Viagem.partida.desc())).all()
        paradas_ids = {r.parada_id for r, _ in pares if r.parada_id is not None}
        pontos = {p.id: p for p in sessao.scalars(
            select(ParadaRota).where(ParadaRota.id.in_(paradas_ids))
        )} if paradas_ids else {}
        return [
            {
                "reserva_id": reserva.id,
                "criada_em": data_utc(reserva.criada_em).isoformat(),
                "parada_id": reserva.parada_id,
                "parada_nome": pontos[reserva.parada_id].nome if reserva.parada_id in pontos else "Ponto não definido (reserva anterior)",
                "horario_coleta": (data_utc(viagem.partida) + timedelta(
                    minutes=pontos[reserva.parada_id].minutos_apos_partida
                )).isoformat() if reserva.parada_id in pontos else None,
                "chegou_ponto_em": data_utc(reserva.chegou_ponto_em).isoformat() if reserva.chegou_ponto_em else None,
                "embarque_sinalizado_em": data_utc(reserva.embarque_sinalizado_em).isoformat() if reserva.embarque_sinalizado_em else None,
                "embarcou_em": data_utc(reserva.embarcou_em).isoformat() if reserva.embarcou_em else None,
                "faltou_em": data_utc(reserva.faltou_em).isoformat() if reserva.faltou_em else None,
                "cancelada_em": data_utc(reserva.cancelada_em).isoformat() if reserva.cancelada_em else None,
                "viagem": apresentar_viagem(sessao, viagem, aluno_id),
            }
            for reserva, viagem in pares
        ]


# sinalizar_etapa(): aluno informa chegada ao ponto ou embarque (autodeclaração).
# A confirmação oficial permanece sob responsabilidade do motorista.
def sinalizar_etapa(aluno_id: int, reserva_id: int, etapa: str) -> dict:
    if etapa not in ("chegada", "embarque"):
        raise HTTPException(status_code=422, detail="Etapa inválida.")
    with Session(engine) as sessao:
        reserva = sessao.scalar(select(Reserva).where(
            Reserva.id == reserva_id, Reserva.aluno_id == aluno_id,
            Reserva.cancelada_em.is_(None),
        ).with_for_update())
        if reserva is None:
            raise HTTPException(status_code=404, detail="Reserva não encontrada.")
        viagem = sessao.get(Viagem, reserva.viagem_id)
        if viagem is None or viagem.status not in ("agendada", "em_andamento"):
            raise HTTPException(status_code=409, detail="A viagem não permite sinalizar presença.")
        agora = datetime.now(timezone.utc)
        if etapa == "chegada":
            if data_utc(viagem.partida) - agora > timedelta(hours=3):
                raise HTTPException(status_code=409,
                    detail="A chegada só pode ser sinalizada nas 3 horas anteriores à partida.")
            if reserva.chegou_ponto_em is None:
                reserva.chegou_ponto_em = agora
        else:
            if viagem.status != "em_andamento":
                raise HTTPException(status_code=409, detail="O motorista ainda não iniciou a viagem.")
            if reserva.chegou_ponto_em is None:
                raise HTTPException(status_code=409, detail="Sinalize primeiro que chegou ao ponto.")
            if reserva.embarque_sinalizado_em is None:
                reserva.embarque_sinalizado_em = agora
        sessao.commit()
        return {
            "reserva_id": reserva.id,
            "chegou_ponto_em": reserva.chegou_ponto_em,
            "embarque_sinalizado_em": reserva.embarque_sinalizado_em,
            "embarcou_em": reserva.embarcou_em,
        }
