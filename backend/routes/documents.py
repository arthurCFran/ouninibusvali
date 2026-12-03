# enviar_comprovante(): recebe PDF multipart pelo Swagger.
# enviar_pdf_direto(): recebe bytes enviados pelo aplicativo.
# consultar_comprovante(): entrega o PDF a um agente aprovado.

# Importações principais: schemas, services.auth, services.documents, services.permissions, fastapi.
from fastapi import APIRouter, Depends, HTTPException, Request, UploadFile
from fastapi.responses import Response
from starlette.concurrency import run_in_threadpool

from schemas import UsuarioResposta
from services.auth import obter_usuario_atual
from services.documents import (
    LIMITE_PDF,
    consultar_comprovante as buscar_pdf,
    salvar_comprovante,
)
from services.permissions import exigir_agente, exigir_aluno

router = APIRouter(tags=["Comprovantes"])

@router.post("/alunos/me/comprovante")
def enviar_comprovante(
    arquivo: UploadFile,
    usuario: UsuarioResposta = Depends(obter_usuario_atual),
):
    try:
        exigir_aluno(usuario)
        conteudo = arquivo.file.read(LIMITE_PDF + 1)
    finally:
        arquivo.file.close()
    return salvar_comprovante(usuario.id, conteudo)

@router.put("/alunos/me/comprovante")
async def enviar_pdf_direto(
    request: Request,
    usuario: UsuarioResposta = Depends(obter_usuario_atual),
):
    exigir_aluno(usuario)
    conteudo = bytearray()
    async for parte in request.stream():
        if len(conteudo) + len(parte) > LIMITE_PDF:
            raise HTTPException(
                status_code=413, detail="O PDF deve ter no máximo 5 MB."
            )
        conteudo.extend(parte)
    return await run_in_threadpool(
        salvar_comprovante, usuario.id, bytes(conteudo)
    )

@router.get("/prefeitura/alunos/{aluno_id}/comprovante")
def consultar_comprovante(
    aluno_id: int,
    agente: UsuarioResposta = Depends(exigir_agente),
):
    conteudo = buscar_pdf(aluno_id)
    return Response(
        content=conteudo,
        media_type="application/pdf",
        headers={
            "Content-Disposition":
                f'inline; filename="comprovante-{aluno_id}.pdf"',
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )
