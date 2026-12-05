"""Regressão M3 1.4.0: execução em SQLite isolado, sem Render/Supabase.

Importações:
- routes.operations: recorrência, cancelamento, relatórios.
- routes.notices: mensagens e marcação de leitura.
- routes.accounts: funcionários, senha e recuperação assistida.
- models: persistência no banco isolado da fixture banco.
"""
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import pytest
from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from models import Aviso, AvisoLeitura, Onibus, ParadaRota, RecuperacaoAcesso, Reserva, Rota, Usuario, Viagem
from routes import accounts, management, notices, operations
from routes.accounts import EditarFuncionarioEntrada, RecuperarSenhaEntrada, TrocarSenhaEntrada
from routes.notices import AvisoEntrada
from routes.operations import CancelamentoEntrada, RecorrenciaEntrada
from schemas import UsuarioResposta
from services.auth import gerar_hash_senha, autenticar_usuario

FUSO = ZoneInfo("America/Sao_Paulo")

@pytest.fixture
def contexto(banco, monkeypatch):
    for modulo in [operations, notices, accounts, management]:
        monkeypatch.setattr(modulo, "engine", banco)
    import services.auth as auth
    monkeypatch.setattr(auth, "engine", banco)
    with Session(banco) as sessao:
        pessoas = [
            Usuario(nome="Supervisor", email="supervisor@teste.com", cpf="10000000001", matricula_funcional="AG001",
                senha_hash=gerar_hash_senha("SenhaTeste123"), perfil="agente", status="aprovado", supervisor=True),
            Usuario(nome="Motorista", email="motorista@teste.com", cpf="10000000002", matricula_funcional="MO001",
                senha_hash=gerar_hash_senha("SenhaTeste123"), perfil="motorista", status="aprovado"),
            Usuario(nome="Estudante", email="aluno@teste.com", cpf="10000000003", matricula_academica="20260001",
                senha_hash=gerar_hash_senha("SenhaTeste123"), perfil="aluno", status="aprovado"),
            Usuario(nome="Agente", email="agente@teste.com", cpf="10000000004", matricula_funcional="AG002",
                senha_hash=gerar_hash_senha("SenhaTeste123"), perfil="agente", status="aprovado"),
        ]
        sessao.add_all(pessoas)
        rota = Rota(nome="Itajaí", origem="Ponto A", destino="UNIVALI")
        bus = Onibus(placa="ABC1234",capacidade=40)
        sessao.add_all([rota,bus]);sessao.commit()
        return {'engine':banco, 'admin':UsuarioResposta.model_validate(pessoas[0]),
            'driver':UsuarioResposta.model_validate(pessoas[1]),
            'student':UsuarioResposta.model_validate(pessoas[2]),
            'agent':UsuarioResposta.model_validate(pessoas[3]),
            'rota':rota.id, 'bus':bus.id}


def recorrencia(ctx, dias=None):
    inicio = (datetime.now(FUSO) + timedelta(days=8)).date()
    return RecorrenciaEntrada(rota_id=ctx['rota'], onibus_id=ctx['bus'],
        motorista_id=ctx['driver'].id, capacidade=40, turno='matutino',
        inicio=inicio, fim=inicio+timedelta(days=14),
        dias_semana=dias or [0], horario='06:30')


def obter_primeira(ctx):
    with Session(ctx['engine']) as sessao:
        return sessao.scalar(select(Viagem).order_by(Viagem.partida))


def test_recorrencia_cria_apenas_dias_e_turnos_escolhidos(contexto):
    r=operations.criar_recorrencia(recorrencia(contexto), contexto['admin'])
    assert 2 <= r['criadas'] <= 3
    with Session(contexto['engine']) as sessao:
        assert all(v.data_servico.weekday()==0 and v.turno=='matutino'
                   for v in sessao.scalars(select(Viagem)))


def test_recorrencia_nao_cria_metade_quando_ha_conflito(contexto):
    dados=recorrencia(contexto)
    operations.criar_recorrencia(dados, contexto['admin'])
    with pytest.raises(HTTPException) as exc:
        operations.criar_recorrencia(dados, contexto['admin'])
    assert exc.value.status_code==409
    with Session(contexto['engine']) as sessao:
        assert sessao.scalar(select(func.count(Viagem.id)))==len([d for d in (dados.inicio+timedelta(days=i) for i in range(15)) if d.weekday()==0])


def test_recorrencia_rejeita_passado(contexto):
    dados=recorrencia(contexto)
    dados.inicio=(datetime.now(FUSO)-timedelta(days=2)).date()
    dados.fim=dados.inicio+timedelta(days=2)
    with pytest.raises(HTTPException) as exc:
        operations.criar_recorrencia(dados, contexto['admin'])
    assert exc.value.status_code==422


def test_cancelamento_preserva_reserva_e_cria_avisos(contexto):
    operations.criar_recorrencia(recorrencia(contexto),contexto['admin'])
    with Session(contexto['engine']) as sessao:
        v=sessao.scalar(select(Viagem))
        sessao.add(Reserva(aluno_id=contexto['student'].id,viagem_id=v.id))
        sessao.commit();id=v.id
    result=operations.cancelar_viagem(id,CancelamentoEntrada(motivo='Falha mecânica no veículo'),contexto['admin'])
    assert result['status']=='cancelada' and result['avisados']==2
    with Session(contexto['engine']) as sessao:
        assert sessao.scalar(select(func.count(Reserva.id)))==1
        assert sessao.scalar(select(func.count(Aviso.id)))==2
    assert notices.meus_avisos(contexto['student'])[0]['titulo']=='Viagem cancelada'
    with pytest.raises(HTTPException) as exc:
        operations.cancelar_viagem(id,CancelamentoEntrada(motivo='Falha mecânica no veículo'),contexto['admin'])
    assert exc.value.status_code==409


def test_cancelamento_avisos_so_para_afetados(contexto):
    operations.criar_recorrencia(recorrencia(contexto),contexto['admin'])
    v=obter_primeira(contexto)
    operations.cancelar_viagem(v.id,CancelamentoEntrada(motivo='Suspensão por condição climática'),contexto['admin'])
    assert notices.meus_avisos(contexto['student'])==[]
    assert len(notices.meus_avisos(contexto['driver']))==1


def test_aviso_grupo_e_leitura_individual(contexto):
    r=notices.criar_aviso(AvisoEntrada(titulo='Alteração de horário', mensagem='Confira sua grade',publico='aluno'), contexto['admin'])
    assert len(notices.meus_avisos(contexto['student']))==1
    assert not notices.meus_avisos(contexto['driver'])
    assert notices.marcar_lido(r['id'], contexto['student'])['lido']
    assert notices.marcar_lido(r['id'], contexto['student'])['lido']
    assert notices.meus_avisos(contexto['student'])[0]['lido']


def test_aviso_privado_e_impedimento_de_leitura(contexto):
    r=notices.criar_aviso(AvisoEntrada(titulo='Aviso privado', mensagem='Compareça na prefeitura', destinatario_id=contexto['student'].id), contexto['admin'])
    assert not notices.meus_avisos(contexto['driver'])
    with pytest.raises(HTTPException) as exc:
        notices.marcar_lido(r['id'], contexto['driver'])
    assert exc.value.status_code==404


def test_funcionario_inativacao_invalida_token(contexto):
    token,_=autenticar_usuario(contexto['driver'].email,'SenhaTeste123')
    result=accounts.atualizar_funcionario(contexto['driver'].id,
        EditarFuncionarioEntrada(status='inativo'),contexto['admin'])
    assert result['status']=='inativo'
    with pytest.raises(HTTPException):
        autenticar_usuario(contexto['driver'].email,'SenhaTeste123')


def test_motorista_com_viagem_nao_pode_ser_inativado(contexto):
    operations.criar_recorrencia(recorrencia(contexto),contexto['admin'])
    with pytest.raises(HTTPException) as exc:
        accounts.atualizar_funcionario(contexto['driver'].id,
            EditarFuncionarioEntrada(status='inativo'),contexto['admin'])
    assert exc.value.status_code==409


def test_agente_comum_nao_edita_outro_agente(contexto):
    with pytest.raises(HTTPException) as exc:
        accounts.atualizar_funcionario(contexto['admin'].id,
            EditarFuncionarioEntrada(nome='Novo Nome'),contexto['agent'])
    assert exc.value.status_code==403


def test_supervisor_nao_inativa_a_propria_conta(contexto):
    with pytest.raises(HTTPException) as exc:
        accounts.atualizar_funcionario(contexto['admin'].id,
            EditarFuncionarioEntrada(status='inativo'),contexto['admin'])
    assert exc.value.status_code==409


def test_relatorio_agrega_viagem_cancelada(contexto):
    operations.criar_recorrencia(recorrencia(contexto),contexto['admin'])
    v=obter_primeira(contexto)
    operations.cancelar_viagem(v.id,CancelamentoEntrada(motivo='Ausência de motorista responsável'),contexto['admin'])
    x=operations.relatorio_operacao(v.data_servico,v.data_servico,contexto['admin'])
    assert x['canceladas']==1 and x['viagens']==1


def test_recuperacao_codigo_unico_e_renova_credenciais(contexto, monkeypatch):
    monkeypatch.setattr(accounts.secrets, 'randbelow', lambda _: 42)
    aluno = contexto['student']
    r = accounts.solicitar_recuperacao(aluno.id, contexto['admin'])
    assert r['codigo'] == '000042' and 'senha' not in r
    with Session(contexto['engine']) as sessao:
        registro = sessao.scalar(select(RecuperacaoAcesso))
        assert registro.codigo_hash != r['codigo']
        assert registro.codigo_hash.startswith(accounts.PREFIXO_CODIGO_NUMERICO)
    dados = RecuperarSenhaEntrada(email=aluno.email, codigo=r['codigo'], nova_senha='NovaSenha123')
    accounts.recuperar_senha(dados)
    with pytest.raises(HTTPException):
        accounts.recuperar_senha(dados)
    autenticar_usuario(aluno.email, 'NovaSenha123')


def test_recuperacao_bloqueia_apos_cinco_erros_e_permite_nova_emissao(contexto, monkeypatch):
    valores = iter([42, 43])
    monkeypatch.setattr(accounts.secrets, 'randbelow', lambda _: next(valores))
    aluno = contexto['student']
    accounts.solicitar_recuperacao(aluno.id, contexto['admin'])
    for _ in range(5):
        with pytest.raises(HTTPException) as erro:
            accounts.recuperar_senha(RecuperarSenhaEntrada(
                email=aluno.email, codigo='111111', nova_senha='NovaSenha123'))
        assert erro.value.status_code == 400
    with Session(contexto['engine']) as sessao:
        registro = sessao.scalar(select(RecuperacaoAcesso))
        assert registro.tentativas_invalidas == 5
        assert registro.utilizado_em is not None
    with pytest.raises(HTTPException):
        accounts.recuperar_senha(RecuperarSenhaEntrada(
            email=aluno.email, codigo='000042', nova_senha='NovaSenha123'))
    novo = accounts.solicitar_recuperacao(aluno.id, contexto['admin'])
    accounts.recuperar_senha(RecuperarSenhaEntrada(
        email=aluno.email, codigo=novo['codigo'], nova_senha='NovaSenha123'))


def test_codigo_numerico_exige_email_da_conta(contexto, monkeypatch):
    monkeypatch.setattr(accounts.secrets, 'randbelow', lambda _: 42)
    aluno = contexto['student']
    r = accounts.solicitar_recuperacao(aluno.id, contexto['admin'])
    for email in (None, contexto['driver'].email):
        with pytest.raises(HTTPException) as erro:
            accounts.recuperar_senha(RecuperarSenhaEntrada(
                email=email, codigo=r['codigo'], nova_senha='NovaSenha123'))
        assert erro.value.status_code == 400
    accounts.recuperar_senha(RecuperarSenhaEntrada(
        email=aluno.email, codigo=r['codigo'], nova_senha='NovaSenha123'))


def test_recuperacao_legada_continua_valida(contexto):
    """Códigos antigos ainda ativos seguem válidos durante a transição."""
    import hashlib
    from datetime import datetime, timedelta, timezone
    legado = "codigoLegadoDeTeste1234567890123456789012345"
    with Session(contexto['engine']) as sessao:
        sessao.add(RecuperacaoAcesso(
            usuario_id=contexto['student'].id,
            gerado_por=contexto['admin'].id,
            codigo_hash=hashlib.sha256(legado.encode()).hexdigest(),
            expira_em=datetime.now(timezone.utc) + timedelta(minutes=15)))
        sessao.commit()
    accounts.recuperar_senha(RecuperarSenhaEntrada(
        codigo=legado, nova_senha="SenhaNovaLegada123"))
    autenticar_usuario(contexto['student'].email, "SenhaNovaLegada123")


def test_recuperacao_funcionario_exige_supervisor(contexto):
    with pytest.raises(HTTPException) as exc:
        accounts.solicitar_recuperacao(contexto['driver'].id,contexto['agent'])
    assert exc.value.status_code==403


def test_troca_senha_autenticada(contexto):
    accounts.alterar_senha(TrocarSenhaEntrada(senha_atual='SenhaTeste123',nova_senha='OutraSenha123'),contexto['student'])
    with pytest.raises(HTTPException):
        autenticar_usuario(contexto['student'].email,'SenhaTeste123')
    autenticar_usuario(contexto['student'].email,'OutraSenha123')


def test_cancelada_pode_ser_substituida_mantendo_historico(contexto):
    dados = recorrencia(contexto)
    operations.criar_recorrencia(dados, contexto['admin'])
    v = obter_primeira(contexto)
    operations.cancelar_viagem(v.id, CancelamentoEntrada(motivo='Veículo indisponível para o percurso'), contexto['admin'])
    # A série substituta deve ser criada na mesma rota/dia/turno sem excluir a cancelada.
    # Escolhe somente a data cancelada, para não conflitar com outras datas ativas.
    dados.inicio = v.data_servico
    dados.fim = v.data_servico
    resposta = operations.criar_recorrencia(dados, contexto['admin'])
    assert resposta['criadas'] == 1
    with Session(contexto['engine']) as sessao:
        antigas = sessao.scalars(select(Viagem).where(Viagem.data_servico == v.data_servico)).all()
        assert {item.status for item in antigas} == {'cancelada', 'agendada'}

@pytest.fixture
def cliente_api(contexto, monkeypatch):
    """Integração FastAPI com banco SQLite compartilhado, sem rede externa."""
    from fastapi.testclient import TestClient
    import routes.auth as auth_routes
    import services.auth as auth_service
    import routes.notices as avisos_routes
    import routes.operations as operation_routes
    import routes.accounts as account_routes
    import routes.management as management_routes
    import routes.city as city_routes
    import services.transport as transport_service
    import services.review as review_service
    from main import app
    for modulo in [auth_service, avisos_routes, operation_routes, account_routes,
                   management_routes, city_routes, transport_service, review_service]:
        monkeypatch.setattr(modulo, 'engine', contexto['engine'])
    client = TestClient(app)
    admin_login = client.post('/auth/login', json={
        'email': contexto['admin'].email, 'senha':'SenhaTeste123'})
    assert admin_login.status_code == 200, admin_login.text
    headers = {'Authorization': 'Bearer ' + admin_login.json()['access_token']}
    return client, headers


def test_http_recorrencia_requer_agente(cliente_api, contexto):
    client, headers = cliente_api
    dados = recorrencia(contexto).model_dump(mode='json')
    sem_token = client.post('/prefeitura/viagens/recorrentes', json=dados)
    assert sem_token.status_code in (401, 403)
    com_token = client.post('/prefeitura/viagens/recorrentes',json=dados,headers=headers)
    assert com_token.status_code == 201, com_token.text
    assert com_token.json()['criadas'] >= 2


def test_http_avisos_e_relatorios(cliente_api, contexto):
    client, headers = cliente_api
    r = client.post('/prefeitura/avisos',headers=headers,json={
        'titulo':'Recesso municipal','mensagem':'Confira os horários desta semana',
        'publico':'aluno'})
    assert r.status_code == 201, r.text
    teste = client.get('/prefeitura/avisos',headers=headers)
    assert teste.status_code == 200 and teste.json()[0]['titulo']=='Recesso municipal'
    periodo = (datetime.now(FUSO)+timedelta(days=8)).date()
    rel = client.get('/prefeitura/relatorios/operacao',headers=headers,
        params={'inicio':periodo.isoformat(),'fim':periodo.isoformat()})
    assert rel.status_code == 200 and rel.json()['viagens'] == 0


def test_http_troca_senha_e_revogacao_de_token(cliente_api, contexto):
    client, headers = cliente_api
    resposta = client.post('/auth/alterar-senha', headers=headers,
        json={'senha_atual':'SenhaTeste123','nova_senha':'SenhaNova123'})
    assert resposta.status_code == 200, resposta.text
    expirado = client.get('/auth/me', headers=headers)
    assert expirado.status_code == 401
    novo = client.post('/auth/login',json={
        'email':contexto['admin'].email,'senha':'SenhaNova123'})
    assert novo.status_code == 200
