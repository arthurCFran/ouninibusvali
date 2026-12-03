# RotaEntrada, OnibusEntrada e ViagemEntrada: administração de transporte.
# ReservaEntrada e GradeEntrada: seleção de ponto e grade por dia/turno.

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field, ConfigDict, model_validator


class RotaEntrada(BaseModel):
    nome: str = Field(min_length=3, max_length=150)
    origem: str = Field(min_length=2, max_length=150)
    destino: str = Field(min_length=2, max_length=150)
    latitude_origem: float | None = Field(default=None, ge=-90, le=90)
    longitude_origem: float | None = Field(default=None, ge=-180, le=180)
    latitude_destino: float | None = Field(default=None, ge=-90, le=90)
    longitude_destino: float | None = Field(default=None, ge=-180, le=180)


class OnibusEntrada(BaseModel):
    placa: str = Field(pattern=r"^[A-Za-z0-9]{7}$")
    capacidade: int = Field(ge=1, le=100)


class ViagemEntrada(BaseModel):
    rota_id: int = Field(gt=0)
    onibus_id: int = Field(gt=0)
    motorista_id: int = Field(gt=0)
    turno: Literal["matutino", "noturno"]
    partida: datetime
    capacidade: int = Field(ge=1, le=100)

    @model_validator(mode="after")
    def exigir_fuso(self):
        if self.partida.tzinfo is None or self.partida.utcoffset() is None:
            raise ValueError("Informe a data e hora com fuso, como -03:00.")
        return self


class AtualizarViagem(BaseModel):
    motorista_id: int | None = Field(default=None, gt=0)
    turno: Literal["matutino", "noturno"] | None = None
    partida: datetime | None = None
    capacidade: int | None = Field(default=None, ge=1, le=100)

    @model_validator(mode="after")
    def exigir_fuso(self):
        if self.partida is not None and (
            self.partida.tzinfo is None or self.partida.utcoffset() is None
        ):
            raise ValueError("Informe a data e hora com fuso.")
        return self


# GradeDiaTurno: cada entrada representa dia e turno autorizados pela prefeitura.
class GradeDiaTurno(BaseModel):
    dia_semana: int = Field(ge=0, le=6)
    turno: Literal["matutino", "noturno"]


class GradeEntrada(BaseModel):
    dias_turnos: list[GradeDiaTurno] = Field(max_length=14)

    @model_validator(mode="after")
    def pares_unicos(self):
        pares = [(item.dia_semana, item.turno) for item in self.dias_turnos]
        if len(pares) != len(set(pares)):
            raise ValueError("Cada dia/turno deve aparecer uma única vez.")
        return self


class ReservaEntrada(BaseModel):
    viagem_id: int = Field(gt=0)
    parada_id: int = Field(gt=0)


class DecisaoExtra(BaseModel):
    status: Literal["aprovado", "rejeitado"]


class AtualizarStatusViagem(BaseModel):
    status: Literal["em_andamento", "concluida"]


class LocalizacaoEntrada(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class ParadaEntrada(BaseModel):
    """Contrato de criação/edição de pontos intermediários."""
    model_config = ConfigDict(extra="forbid")
    ordem: int = Field(ge=1, le=100)
    nome: str = Field(min_length=2, max_length=150)
    bairro: str | None = Field(default=None, max_length=100)
    minutos_apos_partida: int = Field(default=0, ge=0, le=600)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


class EmbarqueEntrada(BaseModel):
    """Contrato para confirmar ou desfazer um embarque."""
    model_config = ConfigDict(extra="forbid")
    embarcou: bool
