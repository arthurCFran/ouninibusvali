# Paradas: rotas de consulta e gestão de pontos intermediários.
# Origem dos imports: FastAPI (HTTP), SQLAlchemy (persistência),
# models.ParadaRota (entidade) e permissions (autorização).

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import engine
from models import ParadaRota, Reserva, Rota
from schemas import UsuarioResposta
from schemas_transport import ParadaEntrada
from services.auth import obter_usuario_atual
from services.permissions import exigir_agente

router = APIRouter(tags=["Paradas de rota"])


def representar_parada(item: ParadaRota) -> dict:
    """Transforma a entidade persistida em resposta JSON pública."""
    return {
        "id": item.id, "rota_id": item.rota_id,
        "ordem": item.ordem, "nome": item.nome,
        "bairro": item.bairro,
        "minutos_apos_partida": item.minutos_apos_partida,
        "latitude": item.latitude, "longitude": item.longitude,
    }


@router.get("/transportes/rotas/{rota_id}/paradas")
def listar_paradas(
    rota_id: int,
    usuario: UsuarioResposta = Depends(obter_usuario_atual),
):
    """Retorna paradas ordenadas para estudantes, motoristas e agentes."""
    with Session(engine) as sessao:
        if sessao.get(Rota, rota_id) is None:
            raise HTTPException(status_code=404, detail="Rota não encontrada.")
        itens = sessao.scalars(select(ParadaRota).where(
            ParadaRota.rota_id == rota_id
        ).order_by(ParadaRota.ordem)).all()
        return [representar_parada(item) for item in itens]


@router.post("/prefeitura/rotas/{rota_id}/paradas", status_code=201)
def criar_parada(
    rota_id: int, dados: ParadaEntrada,
    agente: UsuarioResposta = Depends(exigir_agente),
):
    """Adiciona parada intermediária; ordem única por rota."""
    with Session(engine) as sessao:
        if sessao.get(Rota, rota_id) is None:
            raise HTTPException(status_code=404, detail="Rota não encontrada.")
        item = ParadaRota(rota_id=rota_id, **dados.model_dump())
        sessao.add(item)
        try:
            sessao.commit()
        except IntegrityError:
            sessao.rollback()
            raise HTTPException(status_code=409, detail="A ordem já está ocupada nesta rota.") from None
        sessao.refresh(item)
        return representar_parada(item)


@router.put("/prefeitura/rotas/{rota_id}/paradas/{parada_id}")
def editar_parada(
    rota_id: int, parada_id: int, dados: ParadaEntrada,
    agente: UsuarioResposta = Depends(exigir_agente),
):
    """Atualiza a posição e informações de uma parada existente."""
    with Session(engine) as sessao:
        item = sessao.get(ParadaRota, parada_id)
        if item is None or item.rota_id != rota_id:
            raise HTTPException(status_code=404, detail="Parada não encontrada.")
        for campo, valor in dados.model_dump().items():
            setattr(item, campo, valor)
        try:
            sessao.commit()
        except IntegrityError:
            sessao.rollback()
            raise HTTPException(status_code=409, detail="Ordem já utilizada por outra parada.") from None
        sessao.refresh(item)
        return representar_parada(item)


@router.delete("/prefeitura/rotas/{rota_id}/paradas/{parada_id}")
def remover_parada(
    rota_id: int, parada_id: int,
    agente: UsuarioResposta = Depends(exigir_agente),
):
    """Remove a parada informada, sem excluir reservas/viagens."""
    with Session(engine) as sessao:
        item = sessao.get(ParadaRota, parada_id)
        if item is None or item.rota_id != rota_id:
            raise HTTPException(status_code=404, detail="Parada não encontrada.")
        reserva_ativa = sessao.scalar(select(Reserva.id).where(Reserva.parada_id == parada_id))
        if reserva_ativa is not None:
            raise HTTPException(status_code=409,
                detail="Ponto utilizado em reservas; não pode ser excluído.")
        sessao.delete(item)
        try:
            sessao.commit()
        except IntegrityError:
            sessao.rollback()
            raise HTTPException(status_code=409,
                detail="Ponto utilizado em reservas; não pode ser excluído.") from None
        return {"mensagem": "Parada removida."}
