# solicitar_extra(): envia comprovante para dia fora da grade.
# analisar_extra(): permite ao agente aprovar ou rejeitar uma exceção.
# consultar_comprovante_extra(): abre o PDF somente para agente aprovado.

# Importações principais: database, models, schemas, schemas_transport, services.auth.
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import engine
from models import Aviso, SolicitacaoExtra, Viagem, Usuario, Rota
from schemas import UsuarioResposta
from schemas_transport import DecisaoExtra
from services.auth import obter_usuario_atual
from services.documents import LIMITE_PDF, validar_pdf
from services.permissions import exigir_agente
from services.transport import validar_prazo

router = APIRouter(tags=["Exceções acadêmicas"])


def mostrar_solicitacao(obj: SolicitacaoExtra) -> dict:
    return {"id": obj.id, "aluno_id": obj.aluno_id, "viagem_id": obj.viagem_id,
            "motivo": obj.motivo, "status": obj.status, "criada_em": obj.criada_em}


@router.post("/alunos/me/solicitacoes-extras", status_code=201)
async def solicitar_extra(
    request: Request, viagem_id: int, motivo: str,
    usuario: UsuarioResposta = Depends(obter_usuario_atual),
):
    if usuario.perfil != "aluno" or usuario.status != "aprovado":
        raise HTTPException(status_code=403, detail="Somente alunos aprovados podem solicitar exceções.")
    motivo = motivo.strip()
    if not 10 <= len(motivo) <= 500:
        raise HTTPException(status_code=422, detail="Informe motivo entre 10 e 500 caracteres.")
    conteudo = bytearray()
    async for parte in request.stream():
        if len(conteudo) + len(parte) > LIMITE_PDF:
            raise HTTPException(status_code=413, detail="O comprovante deve ter até 5 MB.")
        conteudo.extend(parte)
    validar_pdf(bytes(conteudo))
    with Session(engine) as sessao:
        viagem = sessao.get(Viagem, viagem_id)
        if viagem is None:
            raise HTTPException(status_code=404, detail="Viagem não encontrada.")
        if viagem.status != "agendada" or not validar_prazo(viagem.partida):
            raise HTTPException(status_code=409, detail="O prazo de 12 horas para a viagem já terminou.")
        pedido = sessao.scalar(select(SolicitacaoExtra).where(
            SolicitacaoExtra.aluno_id == usuario.id,
            SolicitacaoExtra.viagem_id == viagem_id,
        ).with_for_update())
        if pedido and pedido.status != "rejeitado":
            raise HTTPException(status_code=409, detail="Já existe solicitação para essa viagem.")
        if pedido:
            pedido.motivo = motivo
            pedido.comprovante_pdf = bytes(conteudo)
            pedido.status = "pendente"
            pedido.criada_em = datetime.now(timezone.utc)
        else:
            pedido = SolicitacaoExtra(aluno_id=usuario.id, viagem_id=viagem_id,
                motivo=motivo, comprovante_pdf=bytes(conteudo), status="pendente")
            sessao.add(pedido)
        try:
            sessao.commit()
        except IntegrityError:
            sessao.rollback()
            raise HTTPException(status_code=409, detail="Já existe solicitação para essa viagem.") from None
        sessao.refresh(pedido)
        return mostrar_solicitacao(pedido)


@router.get("/alunos/me/solicitacoes-extras")
def minhas_solicitacoes(usuario: UsuarioResposta = Depends(obter_usuario_atual)):
    if usuario.perfil != "aluno":
        raise HTTPException(status_code=403, detail="Apenas alunos.")
    with Session(engine) as sessao:
        pedidos = sessao.scalars(select(SolicitacaoExtra).where(
            SolicitacaoExtra.aluno_id == usuario.id).order_by(SolicitacaoExtra.id.desc())).all()
        return [mostrar_solicitacao(p) for p in pedidos]


@router.get("/prefeitura/solicitacoes-extras")
def listar_solicitacoes(agente: UsuarioResposta = Depends(exigir_agente)):
    with Session(engine) as sessao:
        pedidos = sessao.scalars(select(SolicitacaoExtra).where(
            SolicitacaoExtra.status == "pendente").order_by(SolicitacaoExtra.id)).all()
        resultado = []
        for p in pedidos:
            item = mostrar_solicitacao(p)
            aluno = sessao.get(Usuario, p.aluno_id)
            viagem = sessao.get(Viagem, p.viagem_id)
            rota = sessao.get(Rota, viagem.rota_id) if viagem else None
            item["aluno_nome"] = aluno.nome if aluno else "Estudante não encontrado"
            item["rota_nome"] = rota.nome if rota else "Rota não encontrada"
            resultado.append(item)
        return resultado


@router.get("/prefeitura/solicitacoes-extras/{pedido_id}/comprovante")
def consultar_comprovante_extra(pedido_id: int, agente: UsuarioResposta = Depends(exigir_agente)):
    with Session(engine) as sessao:
        pedido = sessao.get(SolicitacaoExtra, pedido_id)
        if pedido is None:
            raise HTTPException(status_code=404, detail="Solicitação não encontrada.")
        return Response(content=pedido.comprovante_pdf, media_type="application/pdf",
            headers={"Content-Disposition": f'inline; filename="solicitacao-{pedido_id}.pdf"',
                     "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"})


@router.patch("/prefeitura/solicitacoes-extras/{pedido_id}/status")
def analisar_extra(
    pedido_id: int, dados: DecisaoExtra, agente: UsuarioResposta = Depends(exigir_agente),
):
    with Session(engine) as sessao:
        pedido = sessao.scalar(select(SolicitacaoExtra).where(
            SolicitacaoExtra.id == pedido_id).with_for_update())
        if pedido is None:
            raise HTTPException(status_code=404, detail="Solicitação não encontrada.")
        if pedido.status != "pendente":
            raise HTTPException(status_code=409, detail="Solicitação já analisada.")
        viagem = sessao.get(Viagem, pedido.viagem_id)
        if dados.status == "aprovado" and (
            viagem is None or viagem.status != "agendada" or not validar_prazo(viagem.partida)
        ):
            raise HTTPException(status_code=409, detail="O prazo de reserva da viagem terminou.")
        pedido.status = dados.status
        # Origem: models.Aviso — comunica a decisão, sem prometer reserva automática.
        sessao.add(Aviso(
            titulo="Solicitação extraordinária analisada",
            mensagem=("Sua solicitação extraordinária foi aprovada. "+
                      "Você ainda precisa reservar a vaga disponível dentro do prazo."
                      if dados.status == "aprovado" else
                      "Sua solicitação extraordinária foi rejeitada. Consulte a prefeitura."),
            publico="aluno", destinatario_id=pedido.aluno_id, viagem_id=pedido.viagem_id,
        ))
        sessao.commit()
        return mostrar_solicitacao(pedido)
