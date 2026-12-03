# minhas_viagens(): mostra as viagens atribuídas ao motorista.
# passageiros(): lista apenas reservas ativas na viagem.
# alterar_status(): registra início e fim do percurso.
# compartilhar_posicao(): recebe a localização autorizada do motorista.

# Importações principais: database, models, schemas, schemas_transport, services.auth.
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from database import engine
from models import ParadaRota, PosicaoViagem, Reserva, Usuario, Viagem
from schemas import UsuarioResposta
from schemas_transport import AtualizarStatusViagem, LocalizacaoEntrada, EmbarqueEntrada
from services.auth import obter_usuario_atual
from services.transport import apresentar_viagens, data_utc

router = APIRouter(prefix="/motorista", tags=["Motorista"])


def conferir_motorista(usuario: UsuarioResposta):
    if usuario.perfil != "motorista" or usuario.status != "aprovado" or usuario.troca_senha_obrigatoria:
        raise HTTPException(status_code=403, detail="Acesso restrito a motoristas aprovados.")


def carregar_viagem(sessao: Session, viagem_id: int, motorista_id: int) -> Viagem:
    viagem = sessao.get(Viagem, viagem_id)
    if viagem is None:
        raise HTTPException(status_code=404, detail="Viagem não encontrada.")
    if viagem.motorista_id != motorista_id:
        raise HTTPException(status_code=403, detail="Viagem atribuída a outro motorista.")
    return viagem


@router.get("/me/viagens")
def minhas_viagens(usuario: UsuarioResposta = Depends(obter_usuario_atual)):
    conferir_motorista(usuario)
    with Session(engine) as sessao:
        viagens = sessao.scalars(select(Viagem).where(Viagem.motorista_id == usuario.id)
            .order_by(Viagem.partida.desc()).limit(100)).all()
        return apresentar_viagens(sessao, viagens)


@router.get("/viagens/{viagem_id}/passageiros")
def passageiros(viagem_id: int, usuario: UsuarioResposta = Depends(obter_usuario_atual)):
    conferir_motorista(usuario)
    with Session(engine) as sessao:
        viagem = carregar_viagem(sessao, viagem_id, usuario.id)
        itens = sessao.execute(select(Usuario, Reserva).join(Reserva, Usuario.id == Reserva.aluno_id)
            .outerjoin(ParadaRota, ParadaRota.id == Reserva.parada_id)
            .where(Reserva.viagem_id == viagem_id, Reserva.cancelada_em.is_(None)).order_by(ParadaRota.ordem, Usuario.nome)).all()
        ids_pontos = {r.parada_id for _, r in itens if r.parada_id is not None}
        pontos = {p.id:p for p in sessao.scalars(select(ParadaRota).where(
            ParadaRota.id.in_(ids_pontos)))} if ids_pontos else {}
        return [{"id": aluno.id, "nome": aluno.nome, "reserva_id": reserva.id,
                 "parada_id": reserva.parada_id,
                 "parada_nome": pontos[reserva.parada_id].nome if reserva.parada_id in pontos else "Ponto legado",
                 "horario_coleta": (data_utc(viagem.partida) + timedelta(
                     minutes=pontos[reserva.parada_id].minutos_apos_partida
                 )).isoformat() if reserva.parada_id in pontos else None,
                 "chegou_ponto_em": reserva.chegou_ponto_em,
                 "embarque_sinalizado_em": reserva.embarque_sinalizado_em,
                 "embarcou_em": reserva.embarcou_em,
                 "faltou_em": reserva.faltou_em,
                 "bairro": aluno.bairro or "Não informado", "matricula_academica": aluno.matricula_academica}
                for aluno, reserva in itens]


@router.patch("/viagens/{viagem_id}/status")
def alterar_status(
    viagem_id: int, dados: AtualizarStatusViagem,
    usuario: UsuarioResposta = Depends(obter_usuario_atual),
):
    conferir_motorista(usuario)
    with Session(engine) as sessao:
        viagem = sessao.scalar(select(Viagem).where(Viagem.id == viagem_id).with_for_update())
        if viagem is None or viagem.motorista_id != usuario.id:
            raise HTTPException(status_code=403, detail="Viagem não atribuída a este motorista.")
        proximo = {"agendada": "em_andamento", "em_andamento": "concluida"}.get(viagem.status)
        if proximo != dados.status:
            raise HTTPException(status_code=409, detail="Transição de status inválida.")
        viagem.status = dados.status
        if dados.status == "concluida":
            # Ausências calculadas ao fechar o percurso, sem apagar reservas.
            agora = datetime.now(timezone.utc)
            for reserva in sessao.scalars(select(Reserva).where(
                Reserva.viagem_id == viagem_id, Reserva.embarcou_em.is_(None),
                Reserva.cancelada_em.is_(None),
            )):
                reserva.faltou_em = agora
        sessao.commit()
        return {"id": viagem.id, "status": viagem.status}


@router.put("/viagens/{viagem_id}/posicao")
def compartilhar_posicao(
    viagem_id: int, dados: LocalizacaoEntrada,
    usuario: UsuarioResposta = Depends(obter_usuario_atual),
):
    conferir_motorista(usuario)
    with Session(engine) as sessao:
        viagem = carregar_viagem(sessao, viagem_id, usuario.id)
        if viagem.status != "em_andamento":
            raise HTTPException(status_code=409, detail="Inicie a viagem antes de compartilhar a localização.")
        atual = sessao.get(PosicaoViagem, viagem_id)
        if atual is None:
            atual = PosicaoViagem(viagem_id=viagem_id, latitude=dados.latitude, longitude=dados.longitude)
            sessao.add(atual)
        else:
            atual.latitude = dados.latitude
            atual.longitude = dados.longitude
        atual.atualizada_em = datetime.now(timezone.utc)
        sessao.commit()
        return {"mensagem": "Localização atualizada.", "atualizada_em": atual.atualizada_em}


@router.patch("/viagens/{viagem_id}/embarques/{reserva_id}")
def confirmar_embarque(
    viagem_id: int, reserva_id: int, dados: EmbarqueEntrada,
    usuario: UsuarioResposta = Depends(obter_usuario_atual),
):
    """Marca/desmarca o embarque durante a viagem do motorista autorizado.

    Origem: Reserva (models) e Session (SQLAlchemy). Não altera a reserva
    original nem expõe CPF ou outros dados sensíveis ao cliente.
    """
    conferir_motorista(usuario)
    with Session(engine) as sessao:
        viagem = carregar_viagem(sessao, viagem_id, usuario.id)
        if viagem.status != "em_andamento":
            raise HTTPException(status_code=409, detail="Embarque permitido somente durante a viagem.")
        reserva = sessao.scalar(select(Reserva).where(
            Reserva.id == reserva_id, Reserva.viagem_id == viagem_id,
            Reserva.cancelada_em.is_(None),
        ).with_for_update())
        if reserva is None:
            raise HTTPException(status_code=404, detail="Reserva não encontrada nessa viagem.")
        reserva.embarcou_em = datetime.now(timezone.utc) if dados.embarcou else None
        sessao.commit()
        return {"reserva_id": reserva.id, "embarcou": reserva.embarcou_em is not None,
                "embarcou_em": reserva.embarcou_em}
