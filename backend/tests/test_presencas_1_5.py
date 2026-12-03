"""Retificações administrativas: isolamento SQLite, auditoria e autorização.

Origens: routes.attendance (endpoints); models (entidades); schemas.UsuarioResposta
para representar a identidade de agente/supervisor sem tocar no Supabase.
"""

from datetime import datetime, timedelta, timezone

import pytest
from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from models import Aviso, CorrecaoPresenca, Onibus, Reserva, Rota, Usuario, Viagem
from routes import attendance
from routes.attendance import CorrecaoPresencaEntrada
from schemas import UsuarioResposta
from services.permissions import exigir_supervisor


@pytest.fixture
def contexto_presencas(banco, monkeypatch):
    monkeypatch.setattr(attendance, "engine", banco)
    with Session(banco) as sessao:
        admin = Usuario(nome="Supervisor Municipal", email="admin@exemplo.org",
                        cpf="00000000001", matricula_funcional="AG-01",
                        senha_hash="nao-usado", perfil="agente", status="aprovado", supervisor=True)
        agent = Usuario(nome="Agente Comum", email="agente@exemplo.org",
                        cpf="00000000002", matricula_funcional="AG-02",
                        senha_hash="nao-usado", perfil="agente", status="aprovado")
        student = Usuario(nome="Aluno Teste", email="aluno@exemplo.org",
                        cpf="00000000003", matricula_academica="AC-01",
                        senha_hash="nao-usado", perfil="aluno", status="aprovado")
        bus = Onibus(placa="ZZZ1A23", capacidade=30)
        route = Rota(nome="Rota de teste", origem="Ponto", destino="Campus")
        sessao.add_all([admin, agent, student, bus, route]);sessao.flush()
        trip = Viagem(rota_id=route.id, onibus_id=bus.id, motorista_id=None,
                      partida=datetime.now(timezone.utc)-timedelta(days=1),
                      capacidade=30, status="concluida", turno="matutino")
        sessao.add(trip);sessao.flush()
        reservation = Reserva(aluno_id=student.id, viagem_id=trip.id,
                              faltou_em=datetime.now(timezone.utc))
        sessao.add(reservation);sessao.commit()
        return {"engine": banco, "trip":trip.id, "reservation":reservation.id,
                "admin":UsuarioResposta.model_validate(admin),
                "agent":UsuarioResposta.model_validate(agent), "student":student.id}


def corrigir(ctx, status="embarcou", motivo="Conferência do cartão de embarque"):
    return attendance.corrigir_presenca(
        ctx["trip"], ctx["reservation"],
        CorrecaoPresencaEntrada(status=status, motivo=motivo), ctx["admin"])


def test_listagem_mostra_presenca_sem_cpf(contexto_presencas):
    c=contexto_presencas
    data=attendance.listar_presencas(c["trip"], c["agent"])
    assert data["passageiros"][0]["status"]=="faltou"
    assert "cpf" not in data["passageiros"][0]


def test_corrige_falta_preserva_auditoria_e_notifica(contexto_presencas):
    c=contexto_presencas
    result=corrigir(c)
    assert result["status"]=="embarcou"
    with Session(c["engine"]) as sessao:
        reserva=sessao.get(Reserva,c["reservation"])
        assert reserva.embarcou_em is not None and reserva.faltou_em is None
        evento=sessao.scalar(select(CorrecaoPresenca))
        assert evento.status_anterior=="faltou" and evento.status_novo=="embarcou"
        assert evento.motivo=="Conferência do cartão de embarque"
        aviso=sessao.scalar(select(Aviso))
        assert aviso.destinatario_id==c["student"]
    historico=attendance.listar_correcoes(c["trip"],c["admin"])
    assert len(historico)==1 and historico[0]["responsavel"]=="Supervisor Municipal"


def test_idempotencia_recusa_duplicata(contexto_presencas):
    c=contexto_presencas
    corrigir(c)
    with pytest.raises(HTTPException) as error:
        corrigir(c)
    assert error.value.status_code==409
    with Session(c["engine"]) as sessao:
        assert sessao.scalar(select(func.count(CorrecaoPresenca.id)))==1


def test_corrige_para_falta_com_historico_bidirecional(contexto_presencas):
    c=contexto_presencas
    corrigir(c)
    result=corrigir(c,"faltou", "Registrado após conferência presencial")
    assert result["status_anterior"]=="embarcou" and result["status"]=="faltou"
    with Session(c["engine"]) as sessao:
        reserva=sessao.get(Reserva,c["reservation"])
        assert reserva.faltou_em and reserva.embarcou_em is None
        assert sessao.scalar(select(func.count(CorrecaoPresenca.id)))==2


@pytest.mark.parametrize('estado',["agendada", "em_andamento", "cancelada"])
def test_nao_permite_retificar_viagem_aberta_ou_cancelada(contexto_presencas,estado):
    c=contexto_presencas
    with Session(c["engine"]) as sessao:
        sessao.get(Viagem,c["trip"]).status=estado; sessao.commit()
    with pytest.raises(HTTPException) as error:
        corrigir(c)
    assert error.value.status_code==409


def test_nao_permite_reserva_de_outra_viagem(contexto_presencas):
    c=contexto_presencas
    with pytest.raises(HTTPException) as error:
        attendance.corrigir_presenca(c["trip"], 99999,
            CorrecaoPresencaEntrada(status="embarcou",motivo="Validação fora da viagem"),c["admin"])
    assert error.value.status_code==404


def test_apenas_supervisor_tem_permissao(contexto_presencas):
    c=contexto_presencas
    with pytest.raises(HTTPException) as error:
        exigir_supervisor(c["agent"])
    assert error.value.status_code==403


def test_justificativa_minima(contexto_presencas):
    from pydantic import ValidationError
    with pytest.raises(ValidationError):
        CorrecaoPresencaEntrada(status="embarcou", motivo="Curto")


def test_http_presencas_e_correcao_exigem_token_supervisor(contexto_presencas):
    """FastAPI real (HTTP local) com substituição da identidade, em SQLite isolado."""
    from fastapi.testclient import TestClient
    from main import app
    from services.auth import obter_usuario_atual

    c = contexto_presencas
    cliente = TestClient(app)
    sem_token = cliente.get(f"/prefeitura/viagens/{c['trip']}/presencas")
    assert sem_token.status_code in (401, 403)

    try:
        app.dependency_overrides[obter_usuario_atual] = lambda: c['agent']
        listado = cliente.get(f"/prefeitura/viagens/{c['trip']}/presencas")
        assert listado.status_code == 200
        negado = cliente.patch(
            f"/prefeitura/viagens/{c['trip']}/presencas/{c['reservation']}",
            json={"status": "embarcou", "motivo": "Conferência documental municipal"},
        )
        assert negado.status_code == 403

        app.dependency_overrides[obter_usuario_atual] = lambda: c['admin']
        aceito = cliente.patch(
            f"/prefeitura/viagens/{c['trip']}/presencas/{c['reservation']}",
            json={"status": "embarcou", "motivo": "Conferência documental municipal"},
        )
        assert aceito.status_code == 200, aceito.text
        auditoria = cliente.get(f"/prefeitura/viagens/{c['trip']}/correcoes")
        assert auditoria.status_code == 200 and len(auditoria.json()) == 1
    finally:
        app.dependency_overrides.clear()
