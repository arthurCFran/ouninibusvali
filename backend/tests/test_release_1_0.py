"""Regressões da versão 1.0: cancelamento e índices únicos de viagens."""

from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from models import Onibus, Rota, Viagem


def test_release_corrige_indice_legado_de_viagens():
    """A migração remove o índice 1.3, que impedia substituição de viagem cancelada."""
    pasta = Path(__file__).resolve().parents[1]
    script = (pasta / "migracoes_lancamento_1_0.sql").read_text(encoding="utf-8")
    assert "DROP INDEX IF EXISTS uq_viagem_rota_dia_turno" in script
    assert "CREATE UNIQUE INDEX IF NOT EXISTS uq_viagem_rota_dia_turno_ativa" in script
    assert "WHERE status <> 'cancelada'" in script
    historico = (pasta / "migracoes_m3_1_4.sql").read_text(encoding="utf-8")
    assert "DROP INDEX IF EXISTS uq_viagem_rota_dia_turno" in historico


def test_viagem_cancelada_permite_substituta_sem_duplicidade_ativa(banco):
    """Índice parcial aceita cancelada+agendada, mas rejeita duas agendadas."""
    partida = datetime.now(timezone.utc) + timedelta(days=10)
    dia = partida.date()
    with Session(banco) as sessao:
        rota = Rota(nome="Circular teste", origem="Ponto A", destino="Campus")
        onibus = Onibus(placa="ABC1D23", capacidade=40)
        sessao.add_all([rota, onibus])
        sessao.flush()
        id_rota, id_onibus = rota.id, onibus.id
        cancelada = Viagem(
            rota_id=id_rota, onibus_id=id_onibus, partida=partida,
            data_servico=dia, turno="noturno", capacidade=40, status="cancelada",
        )
        substituta = Viagem(
            rota_id=id_rota, onibus_id=id_onibus, partida=partida,
            data_servico=dia, turno="noturno", capacidade=40, status="agendada",
        )
        sessao.add_all([cancelada, substituta])
        sessao.commit()

    with Session(banco) as sessao:
        sessao.add(Viagem(
            rota_id=id_rota, onibus_id=id_onibus, partida=partida,
            data_servico=dia, turno="noturno", capacidade=40, status="agendada",
        ))
        with pytest.raises(IntegrityError):
            sessao.commit()
        sessao.rollback()


def test_cadastro_aluno_grava_matricula_academica_em_banco_isolado(banco, monkeypatch):
    """Cadastro HTTP/serviço preserva a distinção entre matrículas acadêmica e funcional."""
    import services.students as student_service
    from models import Usuario
    from schemas import CadastroAluno
    from sqlalchemy import select

    monkeypatch.setattr(student_service, "engine", banco)
    dados = CadastroAluno(
        nome="Aluno Release", email="aluno.release@teste.com", cpf="52998224725",
        matricula="ACADEMICA001", senha="SenhaDeTeste123", bairro="Centro",
    )
    resposta = student_service.cadastrar_aluno(dados)
    assert resposta.perfil == "aluno" and resposta.status == "pendente"
    assert resposta.matricula_academica == "ACADEMICA001"
    assert resposta.matricula_funcional is None
    with Session(banco) as sessao:
        usuario = sessao.scalar(select(Usuario).where(Usuario.id == resposta.id))
        assert usuario is not None and usuario.bairro == "Centro"
        assert usuario.senha_hash != dados.senha


def test_cadastro_aluno_impede_email_cpf_e_matricula_repetidos(banco, monkeypatch):
    """Banco rejeita duplicidade mesmo sob chamadas repetidas de cadastro."""
    import services.students as student_service
    from schemas import CadastroAluno
    from fastapi import HTTPException

    monkeypatch.setattr(student_service, "engine", banco)
    dados = CadastroAluno(
        nome="Aluno Repetido", email="aluno.repetido@teste.com", cpf="52998224725",
        matricula="ACADEMICA002", senha="SenhaDeTeste123",
    )
    student_service.cadastrar_aluno(dados)
    with pytest.raises(HTTPException) as erro:
        student_service.cadastrar_aluno(dados)
    assert erro.value.status_code == 409
