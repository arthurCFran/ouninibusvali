# CadastroAluno: dados para matrícula acadêmica.
# CadastroFuncionario: dados para matrícula funcional.
# UsuarioResposta: dados públicos da conta, sem senha.

# Importações principais: datetime, pydantic.
from datetime import date
from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
)



def cpf_valido(numero: str) -> bool:
    # cpf_valido(): confere os dígitos verificadores sem consultar serviços externos.
    if len(numero) != 11 or not numero.isdigit() or len(set(numero)) == 1:
        return False
    digitos = [int(c) for c in numero]
    for indice, peso in ((9, 10), (10, 11)):
        resto = sum(digitos[i] * (peso - i) for i in range(indice))
        resultado = (resto * 10) % 11
        if (0 if resultado == 10 else resultado) != digitos[indice]:
            return False
    return True


class CadastroAluno(BaseModel):
    model_config = ConfigDict(extra="forbid")

    nome: str = Field(min_length=3, max_length=150)
    email: EmailStr = Field(max_length=254)
    cpf: str = Field(pattern=r"^[0-9]{11}$")
    matricula: str = Field(min_length=1, max_length=30)
    senha: str = Field(min_length=8, max_length=72)
    bairro: str | None = Field(default=None, max_length=100)

    @field_validator("nome", "matricula", mode="before")
    @classmethod
    def remover_espacos(cls, valor):
        return valor.strip() if isinstance(valor, str) else valor

    @field_validator("email", mode="before")
    @classmethod
    def normalizar_email(cls, valor):
        return valor.strip().lower() if isinstance(valor, str) else valor

    @field_validator("cpf")
    @classmethod
    def verificar_cpf(cls, valor):
        if not cpf_valido(valor):
            raise ValueError("CPF inválido.")
        return valor

    @field_validator("senha")
    @classmethod
    def limitar_bytes_senha(cls, valor):
        if len(valor.encode("utf-8")) > 72:
            raise ValueError("A senha deve ter no máximo 72 bytes.")
        return valor

class CadastroFuncionario(BaseModel):
    model_config = ConfigDict(extra="forbid")

    nome: str = Field(min_length=3, max_length=150)
    email: EmailStr = Field(max_length=254)
    cpf: str = Field(pattern=r"^[0-9]{11}$")
    matricula_funcional: str = Field(min_length=1, max_length=30)
    senha: str = Field(min_length=8, max_length=72)

    @field_validator("nome", "matricula_funcional", mode="before")
    @classmethod
    def remover_espacos(cls, valor):
        return valor.strip() if isinstance(valor, str) else valor

    @field_validator("email", mode="before")
    @classmethod
    def normalizar_email(cls, valor):
        return valor.strip().lower() if isinstance(valor, str) else valor

    @field_validator("cpf")
    @classmethod
    def verificar_cpf(cls, valor):
        if not cpf_valido(valor):
            raise ValueError("CPF inválido.")
        return valor

    @field_validator("senha")
    @classmethod
    def limitar_bytes_senha(cls, valor):
        if len(valor.encode("utf-8")) > 72:
            raise ValueError("A senha deve ter no máximo 72 bytes.")
        return valor

class UsuarioResposta(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nome: str
    email: str
    perfil: str
    status: str
    matricula_academica: str | None = None
    matricula_funcional: str | None = None
    bairro: str | None = None
    supervisor: bool = False
    troca_senha_obrigatoria: bool = False
    comprovante_valido_ate: date | None = None
