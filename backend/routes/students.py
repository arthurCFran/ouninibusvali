# cadastrar_aluno(): recebe o formulário de registro do estudante.

# Importações principais: schemas, services.students, fastapi.
from fastapi import APIRouter

from schemas import CadastroAluno, UsuarioResposta
from services.students import cadastrar_aluno as salvar_aluno

router = APIRouter(prefix="/alunos", tags=["Alunos"])

@router.post("", response_model=UsuarioResposta, status_code=201)
def cadastrar_aluno(dados: CadastroAluno):
    return salvar_aluno(dados)
