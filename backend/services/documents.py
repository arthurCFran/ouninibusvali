# validar_pdf(): confere tamanho e assinatura de PDF.
# salvar_comprovante(): registra o documento e marca o aluno como pendente.
# consultar_comprovante(): lê os bytes de um comprovante existente.

# Importações principais: database, models, fastapi, sqlalchemy, sqlalchemy.orm.
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from database import engine
from models import Usuario

LIMITE_PDF = 5 * 1024 * 1024

def validar_pdf(conteudo: bytes):
    if len(conteudo) > LIMITE_PDF:
        raise HTTPException(status_code=413, detail="O PDF deve ter no máximo 5 MB.")
    if not conteudo.startswith(b"%PDF-"):
        raise HTTPException(status_code=422, detail="Envie um arquivo PDF.")

def salvar_comprovante(aluno_id: int, conteudo: bytes):
    validar_pdf(conteudo)
    with Session(engine) as sessao:
        aluno = sessao.scalar(
            select(Usuario).where(Usuario.id == aluno_id).with_for_update()
        )
        if aluno is None or aluno.perfil != "aluno":
            raise HTTPException(status_code=404, detail="Aluno não encontrado.")
        aluno.comprovante_pdf = conteudo
        aluno.status = "pendente"
        aluno.comprovante_valido_ate = None
        sessao.commit()
    return {
        "mensagem": "Comprovante enviado para análise.",
        "status": "pendente",
    }

def consultar_comprovante(aluno_id: int) -> bytes:
    with Session(engine) as sessao:
        aluno = sessao.get(Usuario, aluno_id)
        if aluno is None or aluno.perfil != "aluno":
            raise HTTPException(status_code=404, detail="Aluno não encontrado.")
        if aluno.comprovante_pdf is None:
            raise HTTPException(
                status_code=404,
                detail="Esse aluno ainda não enviou comprovante.",
            )
        return aluno.comprovante_pdf
