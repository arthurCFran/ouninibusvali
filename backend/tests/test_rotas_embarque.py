# Testes de integração: paradas e confirmação de embarque usando SQLite.
# Reaproveita a fixture api de test_integracao_api.py (banco isolado).

from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from models import GradeSemanal, Reserva, Usuario, Viagem
from services.transport import FUSO
from test_integracao_api import api  # fixture de integração com FastAPI e SQLite


def test_paradas_crud_e_permissoes(api):
    cliente, mudar, ids = api
    rota_id = ids["rota"]
    assert len(cliente.get(f"/transportes/rotas/{rota_id}/paradas").json()) == 1
    resp = cliente.post(f"/prefeitura/rotas/{rota_id}/paradas", json={"ordem":2,"nome":"Terminal Novo","bairro":"Centro","minutos_apos_partida":5})
    assert resp.status_code == 403
    mudar("agente")
    resp = cliente.post(f"/prefeitura/rotas/{rota_id}/paradas", json={"ordem":2,"nome":"Terminal Novo","bairro":"Centro","minutos_apos_partida":5})
    assert resp.status_code == 201, resp.text
    parada_id = resp.json()["id"]
    assert cliente.get(f"/transportes/rotas/{rota_id}/paradas").json()[0]["nome"] == "Terminal Centro"
    repetido = cliente.post(f"/prefeitura/rotas/{rota_id}/paradas", json={"ordem":2,"nome":"Outro ponto"})
    assert repetido.status_code == 409
    res = cliente.put(f"/prefeitura/rotas/{rota_id}/paradas/{parada_id}", json={"ordem":3,"nome":"Bairro São João"})
    assert res.status_code == 200
    assert cliente.delete(f"/prefeitura/rotas/{rota_id}/paradas/{parada_id}").status_code == 200


def test_motorista_confirma_embarque_e_controle_de_acesso(api):
    cliente, mudar, ids = api
    dia = (datetime.now(timezone.utc) + timedelta(days=3)).astimezone(FUSO).weekday()
    mudar("agente")
    assert cliente.put(f'/prefeitura/alunos/{ids["aluno"]}/grade',
        json={"dias_turnos":[{"dia_semana":dia,"turno":"noturno"}]}).status_code == 200
    mudar("aluno")
    r = cliente.post("/alunos/me/reservas", json={"viagem_id": ids["viagem"],"parada_id":ids["parada"]})
    assert r.status_code == 201
    reserva_id = r.json()["id"]
    assert cliente.patch(f"/motorista/viagens/{ids['viagem']}/embarques/{reserva_id}",json={"embarcou":True}).status_code == 403
    mudar("motorista")
    assert cliente.patch(f"/motorista/viagens/{ids['viagem']}/status", json={"status":"em_andamento"}).status_code == 200
    embarque = cliente.patch(f"/motorista/viagens/{ids['viagem']}/embarques/{reserva_id}", json={"embarcou":True})
    assert embarque.status_code == 200, embarque.text
    assert embarque.json()["embarcou"] is True
    passageiros = cliente.get(f"/motorista/viagens/{ids['viagem']}/passageiros").json()
    assert passageiros[0]["embarcou_em"] is not None
    assert cliente.patch(f"/motorista/viagens/{ids['viagem']}/embarques/{reserva_id}", json={"embarcou":False}).json()["embarcou"] is False
