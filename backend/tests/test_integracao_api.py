# Integração: exercita rotas reais FastAPI com SQLite isolado.
# Autenticação é substituída apenas no teste, sem tocar em credenciais reais.

from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from main import app
from models import GradeSemanal, Onibus, ParadaRota, Rota, Usuario, Viagem
from schemas import UsuarioResposta
from services.auth import obter_usuario_atual, gerar_hash_senha
import services.auth as autenticacao
import routes.driver as driver
import routes.extras as extras
import routes.management as management
import routes.transport as transport
import routes.stops as stops
import routes.schedules as schedules
import routes.city as city
import services.documents as documents
import services.review as review
import services.students as students
import services.transport as transport_service


@pytest.fixture
def api(banco, monkeypatch):
    for modulo in (driver, extras, management, transport, stops, schedules, city, documents, autenticacao,
                   review, students, transport_service):
        monkeypatch.setattr(modulo, 'engine', banco)
    with Session(banco) as sessao:
        aluno = Usuario(nome='Aluno Integração', email='a@teste.com', cpf='11111111111',
            matricula_academica='UV001', senha_hash=gerar_hash_senha('SenhaCorreta!'), perfil='aluno', status='aprovado')
        agente = Usuario(nome='Agente Integração', email='b@teste.com', cpf='22222222222',
            matricula_funcional='PF001', senha_hash='nao-usado', perfil='agente', status='aprovado', supervisor=True)
        motorista = Usuario(nome='Motorista Integração', email='c@teste.com', cpf='33333333333',
            matricula_funcional='PF002', senha_hash='nao-usado', perfil='motorista', status='aprovado')
        sessao.add_all([aluno, agente, motorista]);sessao.flush()
        rota = Rota(nome='Centro - Univali', origem='Centro', destino='UNIVALI')
        onibus = Onibus(placa='ABC1D23', capacidade=2)
        sessao.add_all([rota, onibus]);sessao.flush()
        from services.transport import FUSO
        partida = datetime.now(timezone.utc) + timedelta(days=3)
        viagem = Viagem(rota_id=rota.id, onibus_id=onibus.id, motorista_id=motorista.id,
            partida=partida, turno='noturno', data_servico=partida.astimezone(FUSO).date(),
            capacidade=2, status='agendada')
        parada = ParadaRota(rota_id=rota.id,ordem=1,nome='Terminal Centro')
        sessao.add(parada)
        sessao.add(viagem);sessao.flush()
        usuarios = {nome: UsuarioResposta.model_validate(obj) for nome, obj in
            [('aluno', aluno), ('agente', agente), ('motorista', motorista)]}
        ids = {'rota': rota.id, 'onibus': onibus.id, 'viagem': viagem.id, 'parada': parada.id, 'aluno': aluno.id}
        sessao.commit()
    def alterar_perfil(nome):
        app.dependency_overrides[obter_usuario_atual] = lambda: usuarios[nome]
    alterar_perfil('aluno')
    with TestClient(app) as cliente:
        yield cliente, alterar_perfil, ids
    app.dependency_overrides.clear()


def test_integracao_01_catalogo_rotas(api):
    cliente, _, _ = api
    resposta = cliente.get('/transportes/rotas')
    assert resposta.status_code == 200 and len(resposta.json()) == 1


def test_integracao_02_consulta_viagens(api):
    cliente, _, ids = api
    res = cliente.get('/transportes/viagens')
    assert res.status_code == 200
    assert res.json()[0]['id'] == ids['viagem']


def test_integracao_03_alterar_grade(api):
    cliente, _, _ = api
    assert cliente.put('/alunos/me/grade', json={'dias_semana':[0,1,4]}).status_code == 403
    cliente, mudar, ids = api
    mudar('agente')
    res = cliente.put(f'/prefeitura/alunos/{ids["aluno"]}/grade', json={
        'dias_turnos':[{'dia_semana':0,'turno':'matutino'},
                       {'dia_semana':1,'turno':'noturno'},
                       {'dia_semana':4,'turno':'noturno'}]})
    assert res.status_code == 200, res.text
    mudar('aluno')
    assert cliente.get('/alunos/me/grade').json()['dias_semana'] == [0,1,4]


def test_integracao_04_reservar_e_consultar(api):
    cliente, alterar, ids = api
    dia = datetime.now(timezone.utc) + timedelta(days=3)
    from services.transport import FUSO
    dia = dia.astimezone(FUSO).weekday()
    alterar('agente')
    cliente.put(f'/prefeitura/alunos/{ids["aluno"]}/grade', json={'dias_turnos':[{'dia_semana':dia,'turno':'noturno'}]})
    alterar('aluno')
    resposta = cliente.post('/alunos/me/reservas', json={'viagem_id':ids['viagem'],'parada_id':ids['parada']})
    assert resposta.status_code == 201, resposta.text
    assert len(cliente.get('/alunos/me/reservas').json()) == 1


def test_integracao_05_cancelar_reserva(api):
    cliente, alterar, ids = api
    from services.transport import FUSO
    dia = (datetime.now(timezone.utc) + timedelta(days=3)).astimezone(FUSO).weekday()
    alterar('agente')
    cliente.put(f'/prefeitura/alunos/{ids["aluno"]}/grade', json={'dias_turnos':[{'dia_semana':dia,'turno':'noturno'}]})
    alterar('aluno')
    res = cliente.post('/alunos/me/reservas', json={'viagem_id':ids['viagem'],'parada_id':ids['parada']})
    assert res.status_code == 201
    assert cliente.delete(f'/alunos/me/reservas/{res.json()["id"]}').status_code == 200
    historico = cliente.get('/alunos/me/reservas').json()
    assert len(historico) == 1 and historico[0]['cancelada_em'] is not None
    assert cliente.get('/transportes/viagens').json()[0]['ocupacao'] == 0


def test_integracao_06_cadastro_rota_prefeitura(api):
    cliente, alterar, _ = api
    alterar('agente')
    r = cliente.post('/prefeitura/rotas', json={'nome':'Rota Bairro São João',
        'origem':'São João', 'destino':'UNIVALI'})
    assert r.status_code == 201, r.text
    assert len(cliente.get('/prefeitura/rotas').json()) == 2


def test_integracao_07_listagem_passageiros_motorista(api):
    cliente, alterar, ids = api
    from services.transport import FUSO
    dia = (datetime.now(timezone.utc) + timedelta(days=3)).astimezone(FUSO).weekday()
    alterar('agente')
    cliente.put(f'/prefeitura/alunos/{ids["aluno"]}/grade', json={'dias_turnos':[{'dia_semana':dia,'turno':'noturno'}]})
    alterar('aluno')
    assert cliente.post('/alunos/me/reservas', json={'viagem_id':ids['viagem'],'parada_id':ids['parada']}).status_code == 201
    alterar('motorista')
    r = cliente.get(f'/motorista/viagens/{ids["viagem"]}/passageiros')
    assert r.status_code == 200 and r.json()[0]['nome'] == 'Aluno Integração'


def test_integracao_08_controle_de_acesso(api):
    cliente, alterar, _ = api
    alterar('aluno')
    assert cliente.get('/prefeitura/motoristas').status_code == 403
    alterar('motorista')
    assert cliente.get('/prefeitura/motoristas').status_code == 403
    alterar('agente')
    assert cliente.get('/prefeitura/motoristas').status_code == 200


def test_integracao_09_excecao_documental(api):
    cliente, alterar, ids = api
    r = cliente.post(
        f'/alunos/me/solicitacoes-extras?viagem_id={ids["viagem"]}&motivo=Defesa%20de%20trabalho',
        content=b'%PDF-1.4\nconteudo-testes', headers={'Content-Type':'application/pdf'},
    )
    assert r.status_code == 201, r.text
    alterar('agente')
    pedido_id = r.json()['id']
    assert cliente.get(f'/prefeitura/solicitacoes-extras/{pedido_id}/comprovante').status_code == 200
    assert cliente.patch(f'/prefeitura/solicitacoes-extras/{pedido_id}/status',json={'status':'aprovado'}).status_code == 200


def test_integracao_10_supervisor_restrito(api):
    cliente, alterar, _ = api
    alterar('aluno')
    assert cliente.get('/prefeitura/agentes').status_code == 403
    alterar('agente')
    assert cliente.get('/prefeitura/agentes').status_code == 200


def test_integracao_11_criar_motorista(api):
    cliente, alterar, _ = api
    alterar('agente')
    r = cliente.post('/prefeitura/motoristas', json={
        'nome':'Motorista Novo','email':'novo.motorista@teste.com',
        'cpf':'00000000434','matricula_funcional':'PREF444','senha':'SenhaTeste!123',
    })
    assert r.status_code == 201, r.text
    assert r.json()['matricula_funcional'] == 'PREF444'
    assert 'senha_hash' not in r.json()


def test_integracao_12_cadastrar_agente_com_supervisor(api):
    cliente, alterar, _ = api
    alterar('agente')
    r = cliente.post('/prefeitura/agentes', json={
        'nome':'Agente Novo','email':'agente.novo@teste.com',
        'cpf':'00000000515','matricula_funcional':'PREF555','senha':'SenhaTeste!123',
    })
    assert r.status_code == 201, r.text
    assert r.json()['supervisor'] is False


def test_integracao_13_cadastrar_onibus(api):
    cliente, alterar, _ = api
    alterar('agente')
    r = cliente.post('/prefeitura/onibus', json={'placa':'ZZZ9H99','capacidade':34})
    assert r.status_code == 201, r.text
    assert any(x['placa'] == 'ZZZ9H99' for x in cliente.get('/prefeitura/onibus').json())


def test_integracao_14_criar_viagem(api):
    cliente, alterar, ids = api
    alterar('agente')
    with Session(management.engine) as sessao:
        novo_bus = Onibus(placa='DEF2G34', capacidade=50)
        sessao.add(novo_bus); sessao.flush()
        driver_id = sessao.query(Usuario.id).filter(Usuario.perfil == 'motorista').scalar()
        bus_id = novo_bus.id
        sessao.commit()
    futura = (datetime.now(timezone.utc)+timedelta(days=5)).isoformat()
    r = cliente.post('/prefeitura/viagens', json={
        'rota_id':ids['rota'],'onibus_id':bus_id,'motorista_id':driver_id,
        'partida':futura,'turno':'matutino','capacidade':40,
    })
    assert r.status_code == 201, r.text
    assert r.json()['vagas_disponiveis'] == 40


def test_integracao_15_editar_rota(api):
    cliente, alterar, ids = api
    alterar('agente')
    r = cliente.patch(f'/prefeitura/rotas/{ids["rota"]}', json={
        'nome':'Nova rota Centro','origem':'Praça Central','destino':'UNIVALI',
    })
    assert r.status_code == 200 and r.json()['origem'] == 'Praça Central'


def test_integracao_16_editar_onibus(api):
    cliente, alterar, ids = api
    alterar('agente')
    r = cliente.patch(f'/prefeitura/onibus/{ids["onibus"]}', json={
        'placa':'ABC1D23','capacidade':45,
    })
    assert r.status_code == 200 and r.json()['capacidade'] == 45


def test_integracao_17_indicadores(api):
    cliente, alterar, _ = api
    alterar('agente')
    r = cliente.get('/prefeitura/indicadores')
    assert r.status_code == 200
    assert r.json()['motoristas'] == 1 and r.json()['rotas'] == 1


def test_integracao_18_motorista_iniciar_e_finalizar(api):
    cliente, alterar, ids = api
    alterar('motorista')
    id = ids['viagem']
    r = cliente.patch(f'/motorista/viagens/{id}/status', json={'status':'em_andamento'})
    assert r.status_code == 200, r.text
    local = cliente.put(f'/motorista/viagens/{id}/posicao', json={
        'latitude':-26.91,'longitude':-48.66,
    })
    assert local.status_code == 200, local.text
    fim = cliente.patch(f'/motorista/viagens/{id}/status', json={'status':'concluida'})
    assert fim.status_code == 200, fim.text


def test_integracao_19_enviar_e_aprovar_comprovante(api):
    cliente, alterar, ids = api
    r = cliente.put('/alunos/me/comprovante', content=b'%PDF-1.6\nconteudo-simulacao',
        headers={'Content-Type':'application/pdf'})
    assert r.status_code == 200, r.text
    alterar('agente')
    pendentes = cliente.get('/prefeitura/alunos/pendentes')
    assert pendentes.status_code == 200 and len(pendentes.json()) == 1
    aluno_id = pendentes.json()[0]['id']
    doc = cliente.get(f'/prefeitura/alunos/{aluno_id}/comprovante')
    assert doc.status_code == 200 and doc.headers['content-type'].startswith('application/pdf')
    aprov = cliente.patch(f'/prefeitura/alunos/{aluno_id}/status',json={'status':'aprovado'})
    assert aprov.status_code == 200 and aprov.json()['comprovante_valido_ate'] is not None


def test_integracao_20_limite_pdf_invalido(api):
    cliente, _, _ = api
    r = cliente.put('/alunos/me/comprovante', content=b'nao-e-pdf',
        headers={'Content-Type':'application/pdf'})
    assert r.status_code == 422


def test_integracao_21_supervisor_promocao(api):
    cliente, alterar, _ = api
    alterar('agente')
    novo = cliente.post('/prefeitura/agentes', json={
        'nome':'Novo Super','email':'novosuper@teste.com',
        'cpf':'00000000604','matricula_funcional':'PREF666',
        'senha':'SenhaTeste!123'
    })
    assert novo.status_code == 201, novo.text
    atual = cliente.patch(f'/prefeitura/agentes/{novo.json()["id"]}/supervisor', json={'supervisor':True})
    assert atual.status_code == 200 and atual.json()['supervisor'] is True


def test_integracao_22_login_jwt_real(api):
    cliente, _, _ = api
    app.dependency_overrides.pop(obter_usuario_atual, None)
    r = cliente.post('/auth/login', json={'email':'A@TESTE.COM','senha':'SenhaCorreta!'})
    assert r.status_code == 200, r.text
    assert r.json()['token_type'] == 'bearer'
    token = r.json()['access_token']
    me = cliente.get('/auth/me', headers={'Authorization': f'Bearer {token}'})
    assert me.status_code == 200 and me.json()['perfil'] == 'aluno'


def test_integracao_23_senha_errada(api):
    cliente, _, _ = api
    app.dependency_overrides.pop(obter_usuario_atual, None)
    assert cliente.post('/auth/login', json={'email':'a@teste.com','senha':'errada'}).status_code == 401


def test_integracao_24_jwt_invalido(api):
    cliente, _, _ = api
    app.dependency_overrides.pop(obter_usuario_atual, None)
    resposta = cliente.get('/auth/me',headers={'Authorization':'Bearer nao.eh.token'})
    assert resposta.status_code == 401


def test_integracao_17_listagem_historica_somente_agentes(api):
    cliente, alterar, _ = api
    assert cliente.get('/prefeitura/alunos?status=aprovado').status_code == 403
    alterar('agente')
    aprovado = cliente.get('/prefeitura/alunos?status=aprovado')
    assert aprovado.status_code == 200
    assert len(aprovado.json()) == 1
    assert 'cpf' not in aprovado.json()[0]
    assert cliente.get('/prefeitura/alunos?status=outra').status_code == 422


def test_integracao_1_6_cancelamento_preserva_historico_e_reabre_vaga(api, monkeypatch):
    """TestClient -> FastAPI -> SQLAlchemy: nova reserva após cancelamento próprio.

    Origem: routes.transport e routes.driver (operações HTTP reais).
    Nenhuma credencial, URL de produção ou banco Supabase é utilizado.
    """
    cliente, mudar, ids = api
    import routes.operations as operations
    monkeypatch.setattr(operations, 'engine', transport_service.engine)

    from services.transport import FUSO
    partida = datetime.fromisoformat(cliente.get('/transportes/viagens').json()[0]['partida'])
    dia = partida.astimezone(FUSO).weekday()
    mudar('agente')
    resposta = cliente.put(f'/prefeitura/alunos/{ids["aluno"]}/grade', json={
        'dias_turnos': [{'dia_semana': dia, 'turno': 'noturno'}]
    })
    assert resposta.status_code == 200, resposta.text
    mudar('aluno')
    primeira = cliente.post('/alunos/me/reservas', json={
        'viagem_id': ids['viagem'], 'parada_id': ids['parada']
    })
    assert primeira.status_code == 201, primeira.text
    cancelada = cliente.delete(f'/alunos/me/reservas/{primeira.json()["id"]}')
    assert cancelada.status_code == 200
    assert cancelada.json()['cancelada_em']
    listagem = cliente.get('/alunos/me/reservas').json()
    assert len(listagem) == 1 and listagem[0]['cancelada_em']
    assert cliente.get('/transportes/viagens').json()[0]['ocupacao'] == 0
    nova = cliente.post('/alunos/me/reservas', json={
        'viagem_id': ids['viagem'], 'parada_id': ids['parada']
    })
    assert nova.status_code == 201, nova.text
    assert nova.json()['id'] != primeira.json()['id']
    assert len(cliente.get('/alunos/me/reservas').json()) == 2
    mudar('motorista')
    passageiros = cliente.get(f'/motorista/viagens/{ids["viagem"]}/passageiros')
    assert passageiros.status_code == 200 and len(passageiros.json()) == 1
    mudar('agente')
    data = partida.astimezone(FUSO).date().isoformat()
    relatorio = cliente.get(f'/prefeitura/relatorios/operacao?inicio={data}&fim={data}')
    assert relatorio.status_code == 200, relatorio.text
    dados = relatorio.json()
    assert dados['reservas'] == 1
    assert dados['cancelamentos_alunos'] == 1
