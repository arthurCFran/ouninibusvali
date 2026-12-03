"""Regressão v1.6: cancelamento do estudante, histórico e vagas.

Origem dos imports:
- services.transport: regras de reserva e ocupação sem FastAPI HTTP;
- models: entidades SQLAlchemy no SQLite isolado da fixture `banco`;
- test_regras_transporte.semear: dados fictícios compatíveis com a grade municipal.
"""
from datetime import datetime, timedelta, timezone

import pytest
from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from models import Reserva, Viagem
from services.transport import (
    cancelar_reserva, consultar_reservas, listar_viagens, ocupacao,
    reservar_vaga, sinalizar_etapa,
)
from test_regras_transporte import semear


def test_cancelamento_persiste_e_libera_lotacao(banco):
    aluno, segundo, _, viagem = semear(banco, capacidade=1)
    primeira = reservar_vaga(aluno, viagem, 1)
    resposta = cancelar_reserva(aluno, primeira['id'])
    assert resposta['cancelada_em'] is not None
    with Session(banco) as sessao:
        assert sessao.get(Reserva, primeira['id']).cancelada_em is not None
        assert ocupacao(sessao, viagem) == 0
    assert consultar_reservas(aluno)[0]['cancelada_em'] is not None
    assert listar_viagens(aluno_id=aluno)[0]['minha_reserva'] is False
    assert reservar_vaga(segundo, viagem, 1)['id'] != primeira['id']


def test_reagendar_apos_cancelamento_mantem_duas_linhas_historicas(banco):
    aluno, _, _, viagem = semear(banco)
    primeira = reservar_vaga(aluno, viagem, 1)['id']
    cancelar_reserva(aluno, primeira)
    segunda = reservar_vaga(aluno, viagem, 1)['id']
    assert primeira != segunda
    historico = consultar_reservas(aluno)
    assert len(historico) == 2
    assert sum(r['cancelada_em'] is None for r in historico) == 1
    assert sum(r['cancelada_em'] is not None for r in historico) == 1
    with Session(banco) as sessao:
        assert ocupacao(sessao, viagem) == 1


def test_cancelamento_repetido_e_presenca_na_reserva_cancelada(banco):
    aluno, _, _, viagem = semear(banco)
    ident = reservar_vaga(aluno, viagem, 1)['id']
    cancelar_reserva(aluno, ident)
    with pytest.raises(HTTPException) as e:
        cancelar_reserva(aluno, ident)
    assert e.value.status_code == 409
    with pytest.raises(HTTPException) as e:
        sinalizar_etapa(aluno, ident, 'chegada')
    assert e.value.status_code == 404


def test_viagem_cancelada_nao_permite_sinalizar_presenca(banco):
    aluno, _, _, viagem = semear(banco)
    ident = reservar_vaga(aluno, viagem, 1)['id']
    with Session(banco) as sessao:
        sessao.get(Viagem, viagem).status = 'cancelada'
        sessao.commit()
    with pytest.raises(HTTPException) as e:
        sinalizar_etapa(aluno, ident, 'chegada')
    assert e.value.status_code == 409


def test_indice_unico_parcial_impede_duas_reservas_ativas(banco):
    aluno, _, _, viagem = semear(banco)
    reservar_vaga(aluno, viagem, 1)
    with pytest.raises(HTTPException) as e:
        reservar_vaga(aluno, viagem, 1)
    assert e.value.status_code == 409
