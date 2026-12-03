# app: inicializa FastAPI, CORS e as rotas do projeto.
# verificar_api(): retorna a disponibilidade da API.
# verificar_banco(): consulta a conexão PostgreSQL.

# Importações principais: database, routes.auth, routes.city, routes.documents, routes.students.
import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import SQLAlchemyError

from database import testar_conexao
from routes.auth import router as autenticacao_router
from routes.city import router as prefeitura_router
from routes.documents import router as documentos_router
from routes.students import router as usuarios_router
from routes.transport import router as transport_router
from routes.stops import router as paradas_router
from routes.management import router as management_router
from routes.driver import router as driver_router
from routes.extras import router as extras_router
from routes.schedules import router as schedules_router
# routes.operations: recorrência, cancelamento e relatórios.
# routes.accounts: administração de contas e recuperação de senha.
# routes.notices: avisos personalizados e leitura.
from routes.operations import router as operations_router
from routes.accounts import router as accounts_router
from routes.notices import router as notices_router
from routes.attendance import router as attendance_router  # Retificações auditadas

app = FastAPI(title="API OUninibusvali", version="1.0.0")

origens_permitidas = ["http://localhost:5173", "http://127.0.0.1:5173"]
origens_permitidas.extend(
    origem.strip()
    for origem in os.getenv("CORS_ORIGINS", "").split(",")
    if origem.strip()
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origens_permitidas,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(usuarios_router)
app.include_router(autenticacao_router)
app.include_router(prefeitura_router)
app.include_router(documentos_router)
app.include_router(transport_router)
app.include_router(paradas_router)
app.include_router(management_router)
app.include_router(driver_router)
app.include_router(extras_router)
app.include_router(schedules_router)
app.include_router(operations_router)
app.include_router(accounts_router)
app.include_router(notices_router)
app.include_router(attendance_router)

@app.get("/health", tags=["Sistema"])
def verificar_api():
    return {"status": "ok"}

@app.get("/health/database", tags=["Sistema"])
def verificar_banco():
    try:
        testar_conexao()
    except SQLAlchemyError:
        raise HTTPException(
            status_code=503,
            detail="Não foi possível conectar ao banco de dados.",
        ) from None
    return {"status": "ok", "banco": "ouninibusvali"}
