"""Validações complementares da M3: jornadas completas via HTTP/ASGI e controles de segurança.
Banco SQLite isolado; não são capturas do APK nem varredura OWASP ZAP.
"""
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session
from models import Viagem
from services.transport import FUSO
import services.transport as transporte
from test_integracao_api import api


def autorizar_grade(cliente, mudar, ids):
    dia = (datetime.now(timezone.utc) + timedelta(days=3)).astimezone(FUSO).weekday()
    mudar("agente")
    r = cliente.put(f'/prefeitura/alunos/{ids["aluno"]}/grade',
        json={"dias_turnos":[{"dia_semana":dia,"turno":"noturno"}]})
    assert r.status_code == 200, r.text


def reservar(cliente, mudar, ids):
    mudar("aluno")
    r = cliente.post("/alunos/me/reservas",
        json={"viagem_id":ids["viagem"],"parada_id":ids["parada"]})
    assert r.status_code == 201, r.text
    return r.json()["id"]


def test_m3_jornada_01_reserva_chegada_embarque_e_conclusao(api):
    cliente, mudar, ids = api
    autorizar_grade(cliente, mudar, ids)
    reserva_id = reservar(cliente, mudar, ids)
    # Ajuste do relógio de negócio na base ISOLADA, para testar janela de chegada.
    with Session(transporte.engine) as sessao:
        v = sessao.get(Viagem, ids["viagem"])
        v.partida = datetime.now(timezone.utc) + timedelta(minutes=80)
        sessao.commit()
    chegada = cliente.post(f"/alunos/me/reservas/{reserva_id}/chegada")
    assert chegada.status_code == 200, chegada.text
    antes = cliente.post(f"/alunos/me/reservas/{reserva_id}/embarque")
    assert antes.status_code == 409
    mudar("motorista")
    inicio = cliente.patch(f'/motorista/viagens/{ids["viagem"]}/status',
                           json={"status":"em_andamento"})
    assert inicio.status_code == 200, inicio.text
    mudar("aluno")
    sinal = cliente.post(f"/alunos/me/reservas/{reserva_id}/embarque")
    assert sinal.status_code == 200, sinal.text
    mudar("motorista")
    confirmado = cliente.patch(
        f'/motorista/viagens/{ids["viagem"]}/embarques/{reserva_id}',
        json={"embarcou":True})
    assert confirmado.status_code == 200 and confirmado.json()["embarcou"] is True
    fim = cliente.patch(f'/motorista/viagens/{ids["viagem"]}/status',
                        json={"status":"concluida"})
    assert fim.status_code == 200, fim.text
    mudar("aluno")
    historico = cliente.get('/alunos/me/reservas').json()
    assert len(historico) == 1 and historico[0]["embarcou_em"] is not None


def test_m3_jornada_02_cancelamento_reabertura_e_motorista(api):
    cliente, mudar, ids = api
    autorizar_grade(cliente, mudar, ids)
    primeiro = reservar(cliente, mudar, ids)
    cancelar = cliente.delete(f"/alunos/me/reservas/{primeiro}")
    assert cancelar.status_code == 200, cancelar.text
    segundo = reservar(cliente, mudar, ids)
    assert primeiro != segundo
    historico = cliente.get('/alunos/me/reservas').json()
    assert len(historico) == 2
    assert len([x for x in historico if x.get("cancelada_em") is None]) == 1
    mudar("motorista")
    passageiros = cliente.get(
        f'/motorista/viagens/{ids["viagem"]}/passageiros')
    assert passageiros.status_code == 200
    assert len(passageiros.json()) == 1


def test_m3_jornada_03_excecao_aprovada_e_reserva(api):
    cliente, mudar, ids = api
    mudar("aluno")
    pedido = cliente.post(
        f'/alunos/me/solicitacoes-extras?viagem_id={ids["viagem"]}&motivo=Atividade%20academica',
        content=b'%PDF-1.4\nDocumento ficticio de teste',
        headers={"Content-Type":"application/pdf"})
    assert pedido.status_code == 201, pedido.text
    mudar("agente")
    aprovado = cliente.patch(
        f'/prefeitura/solicitacoes-extras/{pedido.json()["id"]}/status',
        json={"status":"aprovado"})
    assert aprovado.status_code == 200, aprovado.text
    mudar("aluno")
    reserva = cliente.post('/alunos/me/reservas',
        json={'viagem_id':ids['viagem'],'parada_id':ids['parada']})
    assert reserva.status_code == 201, reserva.text


def test_m3_seguranca_01_sqli_nao_autentica(api):
    cliente, mudar, _ = api
    # A sobrescrita da fixture é removida somente para testar a rota real de login.
    from main import app
    from services.auth import obter_usuario_atual
    from fastapi import FastAPI
    original = app.dependency_overrides.pop(obter_usuario_atual, None)
    try:
        r = cliente.post('/auth/login', json={
            "email": "admin' OR '1'='1@teste.com", "senha": "SenhaQualquer"})
        assert r.status_code in (401,422), r.text
    finally:
        if original is not None:
            app.dependency_overrides[obter_usuario_atual] = original


def test_m3_seguranca_02_sessao_invalida(api):
    cliente, mudar, _ = api
    from main import app
    from services.auth import obter_usuario_atual
    original = app.dependency_overrides.pop(obter_usuario_atual, None)
    try:
        r = cliente.get('/auth/me',
            headers={"Authorization":"Bearer token-invalido"})
        assert r.status_code == 401, r.text
    finally:
        if original is not None:
            app.dependency_overrides[obter_usuario_atual] = original


def test_m3_seguranca_03_controle_de_acesso(api):
    cliente, mudar, _ = api
    mudar("aluno")
    assert cliente.get('/prefeitura/motoristas').status_code == 403
    mudar("motorista")
    assert cliente.get('/prefeitura/motoristas').status_code == 403
    mudar("agente")
    assert cliente.get('/prefeitura/motoristas').status_code == 200


def test_m3_seguranca_04_xss_tratado_como_dado_json(api):
    cliente, mudar, _ = api
    mudar("agente")
    script = '<script>alert("teste")</script>'
    r = cliente.post("/prefeitura/rotas", json={
        "nome":script, "origem":"Centro", "destino":"Universidade"})
    # Aceitar como texto JSON não demonstra que a interface o executa ou não.
    assert r.status_code in (201,422), r.text
    if r.status_code == 201:
        rotas = cliente.get("/prefeitura/rotas")
        assert rotas.status_code == 200
        assert rotas.headers["content-type"].startswith("application/json")
        assert any(item["nome"] == script for item in rotas.json())
