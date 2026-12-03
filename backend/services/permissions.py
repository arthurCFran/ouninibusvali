# exigir_agente(): restringe operações da prefeitura a agentes aprovados.
# exigir_aluno(): restringe o upload de comprovante a estudantes.

# Importações principais: schemas, services.auth, fastapi.
from fastapi import Depends, HTTPException

from schemas import UsuarioResposta
from services.auth import obter_usuario_atual

def exigir_agente(
    usuario: UsuarioResposta = Depends(obter_usuario_atual),
) -> UsuarioResposta:
    if usuario.perfil != "agente" or usuario.status != "aprovado" or usuario.troca_senha_obrigatoria:
        raise HTTPException(
            status_code=403,
            detail="Acesso permitido somente a agentes aprovados.",
        )
    return usuario

def exigir_aluno(usuario: UsuarioResposta) -> None:
    if usuario.perfil != "aluno":
        raise HTTPException(
            status_code=403,
            detail="Somente alunos podem enviar comprovantes.",
        )


# exigir_supervisor(): restringe a criação de novos agentes administrativos.
def exigir_supervisor(
    agente: UsuarioResposta = Depends(exigir_agente),
) -> UsuarioResposta:
    if not agente.supervisor:
        raise HTTPException(status_code=403, detail="Somente supervisores criam agentes.")
    return agente
