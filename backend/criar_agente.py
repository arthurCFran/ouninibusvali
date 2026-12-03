# criar_agente(): permite cadastrar o agente inicial pelo terminal.
# CadastroFuncionario: valida matrícula funcional e dados da prefeitura.

# Importações principais: database, models, schemas, services.auth, getpass.
from getpass import getpass

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import engine
from models import Usuario
from schemas import CadastroFuncionario
from services.auth import gerar_hash_senha

def criar_agente():
    print("Criação do agente da Prefeitura")
    dados = CadastroFuncionario(
        nome=input("Nome: "),
        email=input("E-mail: "),
        cpf=input("CPF com 11 dígitos, sem pontuação: "),
        matricula_funcional=input("Matrícula funcional: "),
        senha=getpass("Senha com pelo menos 8 caracteres: "),
    )
    confirmacao = getpass("Confirme a senha: ")
    if dados.senha != confirmacao:
        print("As senhas não conferem. Nenhum agente foi criado.")
        return

    with Session(engine) as sessao:
        existente = sessao.scalar(
            select(Usuario).where(Usuario.email == str(dados.email))
        )
        if existente:
            print("Esse e-mail já está cadastrado.")
            return

        agente = Usuario(
            nome=dados.nome,
            email=str(dados.email),
            cpf=dados.cpf,
            matricula_academica=None,
            matricula_funcional=dados.matricula_funcional,
            senha_hash=gerar_hash_senha(dados.senha),
            perfil="agente",
            status="aprovado",
        )
        sessao.add(agente)
        try:
            sessao.commit()
        except IntegrityError:
            sessao.rollback()
            print("E-mail, CPF ou matrícula já cadastrado.")
            return
        print("Agente criado com sucesso.")

if __name__ == "__main__":
    criar_agente()
