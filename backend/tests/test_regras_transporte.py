# Testa regras reais de reserva, lotação, horário, perfil e exceções.
from datetime import datetime, timedelta, timezone

import pytest
from fastapi import HTTPException
from sqlalchemy.orm import Session

from models import GradeSemanal, Onibus, ParadaRota, Reserva, Rota, SolicitacaoExtra, Usuario, Viagem
from schemas_transport import GradeEntrada, ViagemEntrada
from services.transport import (
    cancelar_reserva, consultar_reservas, data_utc, listar_viagens,
    reservar_vaga, validar_prazo,
)


def semear(banco, capacidade=2, aprovado=True, com_grade=True, status="agendada", horas=48):
    partida = datetime.now(timezone.utc) + timedelta(hours=horas)
    with Session(banco) as sessao:
        aluno = Usuario(nome="Aluno Teste", email="aluno@example.org", cpf="00000000001",
            matricula_academica="A-001", senha_hash="teste", perfil="aluno",
            status="aprovado" if aprovado else "pendente")
        segundo = Usuario(nome="Aluno Dois", email="segundo@example.org", cpf="00000000002",
            matricula_academica="A-002", senha_hash="teste", perfil="aluno", status="aprovado")
        motorista = Usuario(nome="Motorista", email="motorista@example.org", cpf="00000000003",
            matricula_funcional="M-001", senha_hash="teste", perfil="motorista", status="aprovado")
        rota = Rota(nome="Itajaí - Univali", origem="Centro", destino="Univali")
        bus = Onibus(placa="ABC1D23", capacidade=capacidade)
        sessao.add_all([aluno, segundo, motorista, rota, bus]); sessao.flush()
        from services.transport import FUSO
        viagem = Viagem(rota_id=rota.id, onibus_id=bus.id, motorista_id=motorista.id,
            partida=partida, capacidade=capacidade, status=status, turno="noturno",
            data_servico=partida.astimezone(FUSO).date())
        sessao.add(ParadaRota(rota_id=rota.id, ordem=1, nome="Terminal Centro"))
        sessao.add(viagem); sessao.flush()
        if com_grade:
            # Usa o dia local real da viagem.
            from services.transport import FUSO
            sessao.add_all([
                GradeSemanal(aluno_id=aluno.id, dia_semana=partida.astimezone(FUSO).weekday(), turno="noturno"),
                GradeSemanal(aluno_id=segundo.id, dia_semana=partida.astimezone(FUSO).weekday(), turno="noturno"),
            ])
        resp = (aluno.id, segundo.id, motorista.id, viagem.id)
        sessao.commit()
        return resp


def erro_codigo(fn, codigo):
    with pytest.raises(HTTPException) as erro:
        fn()
    assert erro.value.status_code == codigo


def test_prazo_exatamente_12_horas():
    agora = datetime(2026, 12, 1, 8, tzinfo=timezone.utc)
    assert validar_prazo(agora + timedelta(hours=12), agora)


def test_prazo_menor_que_12_horas():
    agora = datetime(2026, 12, 1, 8, tzinfo=timezone.utc)
    assert not validar_prazo(agora + timedelta(hours=11, minutes=59), agora)


def test_prazo_com_fuso_igual():
    agora = datetime(2026, 12, 1, 8, tzinfo=timezone.utc)
    assert validar_prazo((agora + timedelta(hours=12)).astimezone(timezone(timedelta(hours=-3))), agora)


def test_reserva_bem_sucedida(banco):
    aluno, _, _, viagem = semear(banco)
    resposta = reservar_vaga(aluno, viagem, 1)
    assert resposta["id"] > 0
    assert consultar_reservas(aluno)[0]["viagem"]["vagas_disponiveis"] == 1


def test_reserva_duplicada_bloqueada(banco):
    aluno, _, _, viagem = semear(banco)
    reservar_vaga(aluno, viagem, 1)
    erro_codigo(lambda: reservar_vaga(aluno, viagem, 1), 409)


def test_aluno_pendente_bloqueado(banco):
    aluno, _, _, viagem = semear(banco, aprovado=False)
    erro_codigo(lambda: reservar_vaga(aluno, viagem, 1), 403)


def test_fora_da_grade_bloqueado(banco):
    aluno, _, _, viagem = semear(banco, com_grade=False)
    erro_codigo(lambda: reservar_vaga(aluno, viagem, 1), 403)


def test_excecao_aprovada_autoriza(banco):
    aluno, _, _, viagem = semear(banco, com_grade=False)
    with Session(banco) as sessao:
        sessao.add(SolicitacaoExtra(aluno_id=aluno, viagem_id=viagem, motivo="defesa de trabalho",
            comprovante_pdf=b"%PDF-1.7\n", status="aprovado"))
        sessao.commit()
    assert reservar_vaga(aluno, viagem, 1)["viagem_id"] == viagem


def test_excecao_pendente_nao_autoriza(banco):
    aluno, _, _, viagem = semear(banco, com_grade=False)
    with Session(banco) as sessao:
        sessao.add(SolicitacaoExtra(aluno_id=aluno, viagem_id=viagem, motivo="defesa de trabalho",
            comprovante_pdf=b"%PDF-1.7\n", status="pendente"))
        sessao.commit()
    erro_codigo(lambda: reservar_vaga(aluno, viagem, 1), 403)


def test_lotacao_maxima(banco):
    aluno, segundo, _, viagem = semear(banco, capacidade=1)
    reservar_vaga(aluno, viagem, 1)
    erro_codigo(lambda: reservar_vaga(segundo, viagem, 1), 409)


def test_cancelamento_libera_vaga(banco):
    aluno, segundo, _, viagem = semear(banco, capacidade=1)
    ident = reservar_vaga(aluno, viagem, 1)["id"]
    assert cancelar_reserva(aluno, ident)["mensagem"].startswith("Reserva cancelada")
    assert reservar_vaga(segundo, viagem, 1)["id"] > 0


def test_terceiro_nao_cancela(banco):
    aluno, segundo, _, viagem = semear(banco)
    ident = reservar_vaga(aluno, viagem, 1)["id"]
    erro_codigo(lambda: cancelar_reserva(segundo, ident), 404)


def test_viagem_iniciada_nao_reserva(banco):
    aluno, _, _, viagem = semear(banco, status="em_andamento")
    erro_codigo(lambda: reservar_vaga(aluno, viagem, 1), 409)


def test_viagem_em_menos_de_12_horas(banco):
    aluno, _, _, viagem = semear(banco, horas=10)
    erro_codigo(lambda: reservar_vaga(aluno, viagem, 1), 409)


def test_viagem_inexistente(banco):
    erro_codigo(lambda: reservar_vaga(1, 999999, 1), 404)


def test_motorista_nao_reserva(banco):
    _, _, motorista, viagem = semear(banco)
    erro_codigo(lambda: reservar_vaga(motorista, viagem, 1), 403)


def test_lista_viagens_reflete_ocupacao(banco):
    aluno, _, _, viagem = semear(banco)
    reservar_vaga(aluno, viagem, 1)
    lista = listar_viagens()
    item = next(v for v in lista if v["id"] == viagem)
    assert item["ocupacao"] == 1 and item["vagas_disponiveis"] == 1


def test_grade_rejeita_dia_oito():
    with pytest.raises(Exception):
        GradeEntrada(dias_turnos=[{"dia_semana":7,"turno":"noturno"}])


def test_grade_rejeita_dia_repetido():
    with pytest.raises(Exception):
        GradeEntrada(dias_turnos=[{"dia_semana":1,"turno":"noturno"},{"dia_semana":1,"turno":"noturno"}])


def test_viagem_rejeita_data_sem_fuso():
    with pytest.raises(Exception):
        ViagemEntrada(rota_id=1, onibus_id=1, motorista_id=1, turno="noturno",
            partida=datetime(2026, 12, 10, 17), capacidade=40)


def test_data_utc_converte_deslocamento():
    tz = timezone(timedelta(hours=-3))
    assert data_utc(datetime(2026, 12, 10, 17, tzinfo=tz)).hour == 20


def test_cpf_rejeita_numeros_repetidos():
    from schemas import cpf_valido
    assert not cpf_valido('11111111111')


def test_cpf_valido_digitos_verificadores():
    from schemas import cpf_valido
    assert cpf_valido('12345678909')
    assert not cpf_valido('12345678900')
