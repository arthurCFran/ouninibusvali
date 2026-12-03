"""Jornada 1.3: grade municipal, ponto de coleta e etapas de embarque.

Importa a fixture api de test_integracao_api: FastAPI TestClient sobre SQLite
isolado. Nenhuma requisição é enviada a Render ou Supabase.
"""
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from models import ParadaRota, Rota, Viagem
from services.transport import FUSO
from test_integracao_api import api
import routes.management as management


def grade_e_reserva(api):
    cliente, mudar, ids = api
    dia = (datetime.now(timezone.utc) + timedelta(days=3)).astimezone(FUSO).weekday()
    mudar('agente')
    res = cliente.put(f'/prefeitura/alunos/{ids["aluno"]}/grade', json={
        'dias_turnos':[{'dia_semana':dia,'turno':'noturno'}]
    })
    assert res.status_code == 200, res.text
    mudar('aluno')
    booking = cliente.post('/alunos/me/reservas', json={
        'viagem_id': ids['viagem'], 'parada_id': ids['parada']
    })
    assert booking.status_code == 201, booking.text
    return cliente, mudar, ids, booking.json()['id']


def test_01_aluno_nao_altera_grade(api):
    cliente, _, _ = api
    assert cliente.put('/alunos/me/grade', json={
        'dias_turnos':[{'dia_semana':0,'turno':'noturno'}]
    }).status_code == 403


def test_02_motorista_nao_altera_grade(api):
    cliente, mudar, ids = api
    mudar('motorista')
    res = cliente.put(f'/prefeitura/alunos/{ids["aluno"]}/grade', json={
        'dias_turnos':[{'dia_semana':0,'turno':'noturno'}]
    })
    assert res.status_code == 403


def test_03_agente_define_dois_turnos_mesmo_dia(api):
    cliente, mudar, ids = api
    mudar('agente')
    res = cliente.put(f'/prefeitura/alunos/{ids["aluno"]}/grade', json={
        'dias_turnos':[{'dia_semana':2,'turno':'matutino'},{'dia_semana':2,'turno':'noturno'}]
    })
    assert res.status_code == 200, res.text
    assert len(res.json()['dias_turnos']) == 2
    mudar('aluno')
    assert len(cliente.get('/alunos/me/grade').json()['dias_turnos']) == 2


def test_04_grade_rejeita_duplicidade(api):
    cliente, mudar, ids = api
    mudar('agente')
    res = cliente.put(f'/prefeitura/alunos/{ids["aluno"]}/grade', json={
        'dias_turnos':[{'dia_semana':2,'turno':'noturno'},{'dia_semana':2,'turno':'noturno'}]
    })
    assert res.status_code == 422


def test_05_reserva_sem_ponto_recusada(api):
    cliente, _, ids = api
    r = cliente.post('/alunos/me/reservas', json={'viagem_id': ids['viagem']})
    assert r.status_code == 422


def test_06_reserva_sem_grade_bloqueada(api):
    cliente, _, ids = api
    r = cliente.post('/alunos/me/reservas', json={'viagem_id':ids['viagem'],'parada_id':ids['parada']})
    assert r.status_code == 403


def test_07_reserva_com_turno_errado_bloqueada(api):
    cliente, mudar, ids = api
    dia = (datetime.now(timezone.utc)+timedelta(days=3)).astimezone(FUSO).weekday()
    mudar('agente')
    cliente.put(f'/prefeitura/alunos/{ids["aluno"]}/grade', json={
        'dias_turnos':[{'dia_semana':dia,'turno':'matutino'}]
    })
    mudar('aluno')
    r = cliente.post('/alunos/me/reservas', json={'viagem_id':ids['viagem'],'parada_id':ids['parada']})
    assert r.status_code == 403


def test_08_ponto_outra_rota_rejeitado(api):
    cliente, mudar, ids = api
    mudar('agente')
    rota = cliente.post('/prefeitura/rotas', json={
        'nome':'Outra rota', 'origem':'Bairro 2', 'destino':'UNIVALI'
    }).json()
    parada = cliente.post(f'/prefeitura/rotas/{rota["id"]}/paradas', json={
        'ordem':1,'nome':'Ponto de outra rota'
    }).json()
    dia = (datetime.now(timezone.utc)+timedelta(days=3)).astimezone(FUSO).weekday()
    cliente.put(f'/prefeitura/alunos/{ids["aluno"]}/grade', json={
        'dias_turnos':[{'dia_semana':dia,'turno':'noturno'}]
    })
    mudar('aluno')
    r = cliente.post('/alunos/me/reservas', json={'viagem_id':ids['viagem'],'parada_id':parada['id']})
    assert r.status_code == 422


def test_09_reserva_registra_ponto_para_aluno_e_motorista(api):
    cliente, mudar, ids, reserva_id = grade_e_reserva(api)
    item = cliente.get('/alunos/me/reservas').json()[0]
    assert item['reserva_id'] == reserva_id
    assert item['parada_nome'] == 'Terminal Centro'
    mudar('motorista')
    passageiro = cliente.get(f'/motorista/viagens/{ids["viagem"]}/passageiros').json()[0]
    assert passageiro['parada_nome'] == 'Terminal Centro'


def test_10_chegada_antecipada_bloqueada(api):
    cliente, mudar, ids, reserva_id = grade_e_reserva(api)
    r = cliente.post(f'/alunos/me/reservas/{reserva_id}/chegada')
    assert r.status_code == 409


def test_11_fluxo_completo_sinalizacao_embarque_e_conclusao(api):
    cliente, mudar, ids, reserva_id = grade_e_reserva(api)
    # Antecipação artificial só no SQLite de teste; produção preserva prazo de 12h.
    with Session(management.engine) as s:
        v=s.get(Viagem,ids['viagem'])
        v.partida=datetime.now(timezone.utc)+timedelta(minutes=35)
        s.commit()
    antes=cliente.post(f'/alunos/me/reservas/{reserva_id}/embarque')
    assert antes.status_code == 409
    chegada=cliente.post(f'/alunos/me/reservas/{reserva_id}/chegada')
    assert chegada.status_code == 200, chegada.text
    mudar('motorista')
    assert cliente.patch(f'/motorista/viagens/{ids["viagem"]}/status',json={
        'status':'em_andamento'
    }).status_code == 200
    mudar('aluno')
    auto=cliente.post(f'/alunos/me/reservas/{reserva_id}/embarque')
    assert auto.status_code == 200, auto.text
    assert auto.json()['embarque_sinalizado_em'] is not None
    assert auto.json()['embarcou_em'] is None
    mudar('motorista')
    passageiro=cliente.get(f'/motorista/viagens/{ids["viagem"]}/passageiros').json()[0]
    assert passageiro['chegou_ponto_em'] is not None
    assert passageiro['embarque_sinalizado_em'] is not None
    confirmado=cliente.patch(f'/motorista/viagens/{ids["viagem"]}/embarques/{reserva_id}',
        json={'embarcou':True})
    assert confirmado.status_code == 200, confirmado.text
    assert cliente.patch(f'/motorista/viagens/{ids["viagem"]}/status',json={
        'status':'concluida'
    }).status_code == 200
    mudar('aluno')
    final=cliente.get('/alunos/me/reservas').json()[0]
    assert final['viagem']['status'] == 'concluida'
    assert final['embarcou_em'] is not None
    assert cliente.post(f'/alunos/me/reservas/{reserva_id}/chegada').status_code == 409


def test_12_parada_com_reserva_nao_pode_ser_excluida(api):
    cliente, mudar, ids, reserva_id = grade_e_reserva(api)
    mudar('agente')
    resp=cliente.delete(f'/prefeitura/rotas/{ids["rota"]}/paradas/{ids["parada"]}')
    assert resp.status_code == 409
    # Validação antecipada também funciona nos testes SQLite sem FK habilitada.


def test_13_renomear_ponto_mantem_a_reserva(api):
    cliente, mudar, ids, reserva_id = grade_e_reserva(api)
    mudar('agente')
    r=cliente.put(f'/prefeitura/rotas/{ids["rota"]}/paradas/{ids["parada"]}',
        json={'ordem':1,'nome':'Terminal Atualizado'})
    assert r.status_code == 200
    mudar('aluno')
    assert cliente.get('/alunos/me/reservas').json()[0]['parada_nome'] == 'Terminal Atualizado'


def test_14_um_percurso_por_rota_dia_turno(api):
    """Mesmo com ônibus diferente, não devem existir duas saídas no mesmo turno."""
    import pytest
    from sqlalchemy.exc import IntegrityError
    cliente, mudar, ids = api
    with Session(management.engine) as sessao:
        viagem = sessao.get(Viagem, ids['viagem'])
        duplicada = Viagem(rota_id=viagem.rota_id, onibus_id=viagem.onibus_id,
            motorista_id=viagem.motorista_id, partida=viagem.partida,
            turno=viagem.turno, data_servico=viagem.data_servico,
            capacidade=viagem.capacidade, status='agendada')
        sessao.add(duplicada)
        with pytest.raises(IntegrityError):
            sessao.commit()
        sessao.rollback()
