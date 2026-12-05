# Usuario, Rota, Onibus, Viagem e Reserva: entidades do transporte.
# GradeSemanal: dias/turnos definidos pela prefeitura; SolicitacaoExtra: exceções.
# PosicaoViagem: última localização compartilhada pelo motorista.
# ParadaRota: paradas intermediárias ordenadas por itinerário.
# Reserva.embarcou_em: confirmação de embarque feita pelo motorista.

# Importações principais: datetime, sqlalchemy, sqlalchemy.orm.
from datetime import datetime, date, timezone

from sqlalchemy import (
    Boolean, CheckConstraint, Date, DateTime, Float, ForeignKey, Index, LargeBinary, text,
    String, UniqueConstraint,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class Usuario(Base):
    __tablename__ = "usuarios"
    __table_args__ = (
        CheckConstraint("perfil IN ('aluno', 'motorista', 'agente')", name="ck_usuario_perfil"),
        CheckConstraint("status IN ('pendente', 'aprovado', 'rejeitado', 'inativo')", name="ck_usuario_status"),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(150))
    email: Mapped[str] = mapped_column(String(254), unique=True)
    cpf: Mapped[str] = mapped_column(String(11), unique=True)
    matricula_academica: Mapped[str | None] = mapped_column(String(30), unique=True, nullable=True)
    matricula_funcional: Mapped[str | None] = mapped_column(String(30), unique=True, nullable=True)
    bairro: Mapped[str | None] = mapped_column(String(100), nullable=True)
    comprovante_valido_ate: Mapped[date | None] = mapped_column(Date, nullable=True)
    supervisor: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, server_default="false")
    # sessao_versao: revoga JWTs anteriores após troca de senha ou desativação.
    sessao_versao: Mapped[int] = mapped_column(default=0, nullable=False, server_default="0")
    troca_senha_obrigatoria: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, server_default="false")
    senha_hash: Mapped[str] = mapped_column(String(255))
    perfil: Mapped[str] = mapped_column(String(20), default="aluno")
    status: Mapped[str] = mapped_column(String(20), default="pendente")
    comprovante_pdf: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True)


class Rota(Base):
    __tablename__ = "rotas"
    id: Mapped[int] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(150))
    origem: Mapped[str] = mapped_column(String(150))
    destino: Mapped[str] = mapped_column(String(150))
    latitude_origem: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude_origem: Mapped[float | None] = mapped_column(Float, nullable=True)
    latitude_destino: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude_destino: Mapped[float | None] = mapped_column(Float, nullable=True)


class ParadaRota(Base):
    """Pontos intermediários ordenados de uma rota municipal."""
    __tablename__ = "paradas_rota"
    __table_args__ = (
        UniqueConstraint("rota_id", "ordem", name="uq_parada_rota_ordem"),
        CheckConstraint("ordem > 0", name="ck_parada_ordem"),
        CheckConstraint("minutos_apos_partida >= 0", name="ck_parada_minutos"),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    rota_id: Mapped[int] = mapped_column(ForeignKey("rotas.id", ondelete="CASCADE"), index=True)
    ordem: Mapped[int]
    nome: Mapped[str] = mapped_column(String(150))
    bairro: Mapped[str | None] = mapped_column(String(100), nullable=True)
    minutos_apos_partida: Mapped[int] = mapped_column(default=0)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)


class Onibus(Base):
    __tablename__ = "onibus"
    __table_args__ = (CheckConstraint("capacidade > 0", name="ck_onibus_capacidade"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    placa: Mapped[str] = mapped_column(String(7), unique=True)
    capacidade: Mapped[int]


class Viagem(Base):
    __tablename__ = "viagens"
    __table_args__ = (
        CheckConstraint("capacidade > 0", name="ck_viagem_capacidade"),
        CheckConstraint(
            "status IN ('agendada', 'em_andamento', 'concluida', 'cancelada')",
            name="ck_viagem_status",
        ),
        CheckConstraint("turno IS NULL OR turno IN ('matutino','noturno')", name="ck_viagem_turno"),
        # Índice parcial: uma viagem cancelada permanece no histórico, mas pode ser substituída.
        Index("uq_viagem_rota_dia_turno_ativa", "rota_id", "data_servico", "turno",
              unique=True, postgresql_where=text("status <> 'cancelada'"),
              sqlite_where=text("status <> 'cancelada'")),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    rota_id: Mapped[int] = mapped_column(ForeignKey("rotas.id", ondelete="RESTRICT"), index=True)
    onibus_id: Mapped[int] = mapped_column(ForeignKey("onibus.id", ondelete="RESTRICT"), index=True)
    motorista_id: Mapped[int | None] = mapped_column(ForeignKey("usuarios.id", ondelete="SET NULL"), index=True, nullable=True)
    turno: Mapped[str | None] = mapped_column(String(12), nullable=True)
    data_servico: Mapped[date | None] = mapped_column(Date, nullable=True)
    partida: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    capacidade: Mapped[int]
    status: Mapped[str] = mapped_column(String(20), default="agendada")
    cancelada_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    motivo_cancelamento: Mapped[str | None] = mapped_column(String(300), nullable=True)


class Reserva(Base):
    __tablename__ = "reservas"
    # SQLAlchemy Index: a mesma pessoa só pode ter uma reserva ATIVA por viagem.
    # Reserva cancelada permanece no histórico sem ocupar vaga.
    __table_args__ = (
        Index(
            "uq_reserva_aluno_viagem_ativa", "aluno_id", "viagem_id",
            unique=True,
            postgresql_where=text("cancelada_em IS NULL"),
            sqlite_where=text("cancelada_em IS NULL"),
        ),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    aluno_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id", ondelete="RESTRICT"), index=True)
    viagem_id: Mapped[int] = mapped_column(ForeignKey("viagens.id", ondelete="RESTRICT"), index=True)
    criada_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    embarcou_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    faltou_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # cancelada_em: cancelamento voluntário, diferente do cancelamento da viagem.
    # index=True mantém o modelo alinhado à migração incremental v1.6.
    cancelada_em: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True, index=True
    )
    parada_id: Mapped[int | None] = mapped_column(ForeignKey("paradas_rota.id", ondelete="RESTRICT", name="fk_reservas_parada_id"), nullable=True, index=True)
    chegou_ponto_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    embarque_sinalizado_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class GradeSemanal(Base):
    __tablename__ = "grade_semanal"
    __table_args__ = (
        UniqueConstraint("aluno_id", "dia_semana", "turno", name="uq_grade_aluno_dia_turno"),
        CheckConstraint("dia_semana BETWEEN 0 AND 6", name="ck_grade_dia"),
        CheckConstraint("turno IS NULL OR turno IN ('matutino','noturno')", name="ck_grade_turno"),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    aluno_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id", ondelete="CASCADE"), index=True)
    dia_semana: Mapped[int]
    turno: Mapped[str | None] = mapped_column(String(12), nullable=True)  # Legados sem turno exigem revisão municipal.


class SolicitacaoExtra(Base):
    __tablename__ = "solicitacoes_extras"
    __table_args__ = (
        UniqueConstraint("aluno_id", "viagem_id", name="uq_extra_aluno_viagem"),
        CheckConstraint("status IN ('pendente', 'aprovado', 'rejeitado')", name="ck_extra_status"),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    aluno_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id", ondelete="RESTRICT"), index=True)
    viagem_id: Mapped[int] = mapped_column(ForeignKey("viagens.id", ondelete="RESTRICT"), index=True)
    motivo: Mapped[str] = mapped_column(String(500))
    comprovante_pdf: Mapped[bytes] = mapped_column(LargeBinary)
    status: Mapped[str] = mapped_column(String(20), default="pendente")
    criada_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class PosicaoViagem(Base):
    __tablename__ = "posicoes_viagem"
    viagem_id: Mapped[int] = mapped_column(ForeignKey("viagens.id", ondelete="CASCADE"), primary_key=True)
    latitude: Mapped[float]
    longitude: Mapped[float]
    atualizada_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class Aviso(Base):
    """Mensagem institucional pública ou individual, criada pela prefeitura."""
    __tablename__ = "avisos"
    __table_args__ = (
        CheckConstraint("publico IN ('todos', 'aluno', 'motorista', 'agente')", name="ck_aviso_publico"),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    titulo: Mapped[str] = mapped_column(String(150))
    mensagem: Mapped[str] = mapped_column(String(1000))
    publico: Mapped[str] = mapped_column(String(20), default="todos")
    destinatario_id: Mapped[int | None] = mapped_column(ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=True, index=True)
    viagem_id: Mapped[int | None] = mapped_column(ForeignKey("viagens.id", ondelete="SET NULL"), nullable=True)
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class AvisoLeitura(Base):
    """Registro individual de avisos lidos."""
    __tablename__ = "avisos_leituras"
    __table_args__ = (UniqueConstraint("aviso_id", "usuario_id", name="uq_aviso_usuario"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    aviso_id: Mapped[int] = mapped_column(ForeignKey("avisos.id", ondelete="CASCADE"), index=True)
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id", ondelete="CASCADE"), index=True)
    lido_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class RecuperacaoAcesso(Base):
    """Código de uso único, nunca armazenado em texto puro."""
    __tablename__ = "recuperacoes_acesso"
    id: Mapped[int] = mapped_column(primary_key=True)
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id", ondelete="CASCADE"), index=True)
    gerado_por: Mapped[int] = mapped_column(ForeignKey("usuarios.id", ondelete="RESTRICT"))
    codigo_hash: Mapped[str] = mapped_column(String(64), unique=True)
    tentativas_invalidas: Mapped[int] = mapped_column(default=0, server_default="0")
    expira_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    utilizado_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class CorrecaoPresenca(Base):
    """Auditoria de retificações de faltas/embarques feitas por supervisores."""
    __tablename__ = "correcoes_presenca"
    __table_args__ = (
        CheckConstraint("status_anterior IN ('embarcou','faltou','sem_registro')",
                        name="ck_correcao_status_anterior"),
        CheckConstraint("status_novo IN ('embarcou','faltou')",
                        name="ck_correcao_status_novo"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    reserva_id: Mapped[int] = mapped_column(
        ForeignKey("reservas.id", ondelete="RESTRICT"), index=True
    )
    agente_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="RESTRICT"), index=True
    )
    status_anterior: Mapped[str] = mapped_column(String(20))
    status_novo: Mapped[str] = mapped_column(String(20))
    motivo: Mapped[str] = mapped_column(String(300))
    corrigida_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
