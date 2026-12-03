# cadastrar_funcionario(): registra motoristas e agentes com matrícula funcional.
# gerenciar_rotas/onibus/viagens(): configura a operação de transporte.
# indicadores(): apresenta métricas administrativas para o dashboard.

# Importações principais: database, models, schemas, schemas_transport, services.auth.
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import engine
from models import Aviso, Onibus, Reserva, Rota, Usuario, Viagem
from schemas import CadastroFuncionario, UsuarioResposta
from schemas_transport import AtualizarViagem, OnibusEntrada, RotaEntrada, ViagemEntrada
from services.auth import gerar_hash_senha
from services.permissions import exigir_agente, exigir_supervisor
from services.transport import FUSO, apresentar_viagem, apresentar_viagens, data_utc, ocupacao

router = APIRouter(prefix="/prefeitura", tags=["Gestão municipal"])


def dados_funcionario(usuario: Usuario) -> dict:
    return {"id": usuario.id, "nome": usuario.nome, "email": usuario.email,
            "matricula_funcional": usuario.matricula_funcional, "perfil": usuario.perfil,
            "status": usuario.status, "supervisor": usuario.supervisor}


def registrar_funcionario(dados: CadastroFuncionario, perfil: str) -> dict:
    funcionario = Usuario(nome=dados.nome, email=str(dados.email), cpf=dados.cpf,
        matricula_academica=None, matricula_funcional=dados.matricula_funcional,
        senha_hash=gerar_hash_senha(dados.senha), perfil=perfil, status="aprovado",
        supervisor=False, troca_senha_obrigatoria=True)
    with Session(engine) as sessao:
        sessao.add(funcionario)
        try:
            sessao.commit()
        except IntegrityError:
            sessao.rollback()
            raise HTTPException(status_code=409,
                detail="E-mail, CPF ou matrícula funcional já cadastrados.") from None
        sessao.refresh(funcionario)
        return dados_funcionario(funcionario)


@router.get("/motoristas")
def listar_motoristas(agente: UsuarioResposta = Depends(exigir_agente)):
    with Session(engine) as sessao:
        return [dados_funcionario(p) for p in sessao.scalars(select(Usuario)
            .where(Usuario.perfil == "motorista").order_by(Usuario.nome))]


@router.post("/motoristas", status_code=201)
def cadastrar_motorista(dados: CadastroFuncionario,
                       agente: UsuarioResposta = Depends(exigir_agente)):
    return registrar_funcionario(dados, "motorista")


@router.get("/agentes")
def listar_agentes(agente: UsuarioResposta = Depends(exigir_supervisor)):
    with Session(engine) as sessao:
        return [dados_funcionario(p) for p in sessao.scalars(select(Usuario)
            .where(Usuario.perfil == "agente").order_by(Usuario.nome))]


@router.post("/agentes", status_code=201)
def cadastrar_agente(dados: CadastroFuncionario,
                    agente: UsuarioResposta = Depends(exigir_supervisor)):
    return registrar_funcionario(dados, "agente")


def mostrar_rota(rota: Rota) -> dict:
    return {"id": rota.id, "nome": rota.nome, "origem": rota.origem,
            "destino": rota.destino,
            "latitude_origem": rota.latitude_origem, "longitude_origem": rota.longitude_origem,
            "latitude_destino": rota.latitude_destino, "longitude_destino": rota.longitude_destino}


@router.get("/rotas")
def listar_rotas(agente: UsuarioResposta = Depends(exigir_agente)):
    with Session(engine) as sessao:
        return [mostrar_rota(rota) for rota in sessao.scalars(select(Rota).order_by(Rota.nome))]


@router.post("/rotas", status_code=201)
def criar_rota(dados: RotaEntrada, agente: UsuarioResposta = Depends(exigir_agente)):
    with Session(engine) as sessao:
        rota = Rota(**dados.model_dump())
        sessao.add(rota)
        sessao.commit()
        sessao.refresh(rota)
        return mostrar_rota(rota)


@router.patch("/rotas/{rota_id}")
def editar_rota(rota_id: int, dados: RotaEntrada,
               agente: UsuarioResposta = Depends(exigir_agente)):
    with Session(engine) as sessao:
        rota = sessao.get(Rota, rota_id)
        if rota is None:
            raise HTTPException(status_code=404, detail="Rota não encontrada.")
        for campo, valor in dados.model_dump().items():
            setattr(rota, campo, valor)
        sessao.commit()
        return mostrar_rota(rota)


def mostrar_onibus(onibus: Onibus) -> dict:
    return {"id": onibus.id, "placa": onibus.placa, "capacidade": onibus.capacidade}


@router.get("/onibus")
def listar_onibus(agente: UsuarioResposta = Depends(exigir_agente)):
    with Session(engine) as sessao:
        return [mostrar_onibus(bus) for bus in sessao.scalars(select(Onibus).order_by(Onibus.placa))]


@router.post("/onibus", status_code=201)
def criar_onibus(dados: OnibusEntrada, agente: UsuarioResposta = Depends(exigir_agente)):
    with Session(engine) as sessao:
        bus = Onibus(placa=dados.placa.upper(), capacidade=dados.capacidade)
        sessao.add(bus)
        try:
            sessao.commit()
        except IntegrityError:
            sessao.rollback()
            raise HTTPException(status_code=409, detail="Placa já cadastrada.") from None
        sessao.refresh(bus)
        return mostrar_onibus(bus)


@router.patch("/onibus/{onibus_id}")
def editar_onibus(onibus_id: int, dados: OnibusEntrada,
                 agente: UsuarioResposta = Depends(exigir_agente)):
    with Session(engine) as sessao:
        bus = sessao.get(Onibus, onibus_id)
        if bus is None:
            raise HTTPException(status_code=404, detail="Ônibus não encontrado.")
        capacidade_alocada = sessao.scalar(select(func.max(Viagem.capacidade)).where(
            Viagem.onibus_id == onibus_id, Viagem.status == "agendada",
            Viagem.partida > datetime.now(timezone.utc))) or 0
        if dados.capacidade < capacidade_alocada:
            raise HTTPException(status_code=409,
                detail="Existem viagens futuras com capacidade maior que a nova lotação.")
        bus.placa = dados.placa.upper()
        bus.capacidade = dados.capacidade
        try:
            sessao.commit()
        except IntegrityError:
            sessao.rollback()
            raise HTTPException(status_code=409, detail="Placa já cadastrada.") from None
        return mostrar_onibus(bus)


def validar_atribuicoes(sessao: Session, rota_id: int, onibus_id: int,
                         motorista_id: int, capacidade: int):
    if sessao.get(Rota, rota_id) is None:
        raise HTTPException(status_code=404, detail="Rota não encontrada.")
    bus = sessao.get(Onibus, onibus_id)
    if bus is None:
        raise HTTPException(status_code=404, detail="Ônibus não encontrado.")
    if capacidade > bus.capacidade:
        raise HTTPException(status_code=422, detail="Capacidade excede a lotação do ônibus.")
    motorista = sessao.get(Usuario, motorista_id)
    if motorista is None or motorista.perfil != "motorista" or motorista.status != "aprovado":
        raise HTTPException(status_code=422, detail="Selecione motorista aprovado.")


def validar_conflitos(sessao: Session, partida: datetime, onibus_id: int,
                       motorista_id: int, excluir_viagem: int | None = None):
    # Regra operacional simplificada: 90 min entre saídas para cada veículo/motorista.
    consulta = select(Viagem.id).where(
        Viagem.status.notin_(["concluida", "cancelada"]),
        Viagem.partida >= partida - timedelta(minutes=90),
        Viagem.partida <= partida + timedelta(minutes=90),
        or_(Viagem.onibus_id == onibus_id, Viagem.motorista_id == motorista_id),
    )
    if excluir_viagem is not None:
        consulta = consulta.where(Viagem.id != excluir_viagem)
    if sessao.scalar(consulta) is not None:
        raise HTTPException(status_code=409,
            detail="Ônibus ou motorista já possui viagem no intervalo de 90 minutos.")


@router.get("/viagens")
def listar_viagens_administrativas(agente: UsuarioResposta = Depends(exigir_agente)):
    with Session(engine) as sessao:
        viagens = sessao.scalars(select(Viagem).order_by(Viagem.partida.desc()).limit(300)).all()
        return apresentar_viagens(sessao, viagens)


@router.post("/viagens", status_code=201)
def criar_viagem(dados: ViagemEntrada, agente: UsuarioResposta = Depends(exigir_agente)):
    partida = data_utc(dados.partida)
    if partida <= datetime.now(timezone.utc):
        raise HTTPException(status_code=422, detail="Cadastre uma partida futura.")
    with Session(engine) as sessao:
        validar_atribuicoes(sessao, dados.rota_id, dados.onibus_id,
                            dados.motorista_id, dados.capacidade)
        validar_conflitos(sessao, partida, dados.onibus_id, dados.motorista_id)
        dia = partida.astimezone(FUSO).date()
        viagem = Viagem(rota_id=dados.rota_id, onibus_id=dados.onibus_id,
                        motorista_id=dados.motorista_id, partida=partida,
                        turno=dados.turno, data_servico=dia,
                        capacidade=dados.capacidade, status="agendada")
        sessao.add(viagem)
        try:
            sessao.commit()
        except IntegrityError:
            sessao.rollback()
            raise HTTPException(status_code=409,
                detail="Já existe uma viagem nesta rota, dia e turno.") from None
        sessao.refresh(viagem)
        return apresentar_viagem(sessao, viagem)


@router.patch("/viagens/{viagem_id}")
def editar_viagem(viagem_id: int, dados: AtualizarViagem,
                 agente: UsuarioResposta = Depends(exigir_agente)):
    with Session(engine) as sessao:
        viagem = sessao.scalar(select(Viagem).where(Viagem.id == viagem_id).with_for_update())
        if viagem is None:
            raise HTTPException(status_code=404, detail="Viagem não encontrada.")
        if viagem.status != "agendada":
            raise HTTPException(status_code=409, detail="Só é possível editar viagens agendadas.")
        novo_motorista = dados.motorista_id if dados.motorista_id is not None else viagem.motorista_id
        if novo_motorista is None:
            raise HTTPException(status_code=422, detail="Motorista obrigatório.")
        nova_capacidade = dados.capacidade if dados.capacidade is not None else viagem.capacidade
        nova_partida = data_utc(dados.partida) if dados.partida else data_utc(viagem.partida)
        if nova_partida <= datetime.now(timezone.utc):
            raise HTTPException(status_code=409, detail="A partida deve ser futura.")
        validar_atribuicoes(sessao, viagem.rota_id, viagem.onibus_id,
                            novo_motorista, nova_capacidade)
        if nova_capacidade < ocupacao(sessao, viagem_id):
            raise HTTPException(status_code=409, detail="Capacidade abaixo das vagas já reservadas.")
        validar_conflitos(sessao, nova_partida, viagem.onibus_id, novo_motorista, viagem_id)
        # Nunca antecipar a partida a menos de 12h se há reservas.
        if dados.partida is not None and ocupacao(sessao, viagem_id) > 0 and nova_partida < datetime.now(timezone.utc) + timedelta(hours=12):
            raise HTTPException(status_code=409, detail="Partida com reservas deve respeitar 12h.")
        viagem.motorista_id = novo_motorista
        viagem.partida = nova_partida
        viagem.turno = dados.turno if dados.turno is not None else viagem.turno
        if viagem.turno is None:
            raise HTTPException(status_code=422, detail="Defina o turno da viagem antiga.")
        viagem.data_servico = nova_partida.astimezone(FUSO).date()
        viagem.capacidade = nova_capacidade
        # Origem: models.Aviso. Informe os envolvidos sobre mudança de partida/turno/motorista.
        if dados.partida is not None or dados.turno is not None or dados.motorista_id is not None:
            ids = set(sessao.scalars(select(Reserva.aluno_id).where(
                Reserva.viagem_id == viagem_id, Reserva.cancelada_em.is_(None))).all())
            if viagem.motorista_id is not None:
                ids.add(viagem.motorista_id)
            for id_usuario in ids:
                sessao.add(Aviso(
                    titulo="Viagem atualizada",
                    mensagem=(f"A programação da viagem #{viagem_id} foi alterada. "
                              "Confira o novo horário e o motorista no aplicativo."),
                    publico="todos", destinatario_id=id_usuario, viagem_id=viagem_id,
                ))
        try:
            sessao.commit()
        except IntegrityError:
            sessao.rollback()
            raise HTTPException(status_code=409,
                detail="Já existe viagem nesta rota, dia e turno.") from None
        return apresentar_viagem(sessao, viagem)


@router.get("/indicadores")
def indicadores(agente: UsuarioResposta = Depends(exigir_agente)):
    with Session(engine) as sessao:
        def contar(query):
            return int(sessao.scalar(query) or 0)
        return {
            "alunos_pendentes": contar(select(func.count(Usuario.id)).where(
                Usuario.perfil == "aluno", Usuario.status == "pendente")),
            "alunos_aprovados": contar(select(func.count(Usuario.id)).where(
                Usuario.perfil == "aluno", Usuario.status == "aprovado")),
            "motoristas": contar(select(func.count(Usuario.id)).where(Usuario.perfil == "motorista")),
            "rotas": contar(select(func.count(Rota.id))),
            "onibus": contar(select(func.count(Onibus.id))),
            "viagens_agendadas": contar(select(func.count(Viagem.id)).where(Viagem.status == "agendada")),
            "reservas": contar(select(func.count(Reserva.id)).where(Reserva.cancelada_em.is_(None))),
        }


# SupervisorEntrada: promove ou remove o nível administrativo de um agente.
class SupervisorEntrada(BaseModel):
    supervisor: bool


@router.patch("/agentes/{agente_id}/supervisor")
def alterar_supervisor(
    agente_id: int, dados: SupervisorEntrada,
    usuario: UsuarioResposta = Depends(exigir_supervisor),
):
    with Session(engine) as sessao:
        agente = sessao.scalar(select(Usuario).where(Usuario.id == agente_id).with_for_update())
        if agente is None or agente.perfil != "agente" or agente.status != "aprovado":
            raise HTTPException(status_code=404, detail="Agente aprovado não encontrado.")
        if agente.supervisor and not dados.supervisor:
            # Trava os supervisores para impedir duas remoções simultâneas do último.
            supervisores = sessao.scalars(select(Usuario).where(
                Usuario.perfil == "agente", Usuario.supervisor.is_(True)
            ).order_by(Usuario.id).with_for_update()).all()
            if len(supervisores) <= 1:
                raise HTTPException(status_code=409,
                    detail="O último supervisor não pode ser removido.")
        agente.supervisor = dados.supervisor
        sessao.commit()
        return dados_funcionario(agente)
