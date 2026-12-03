# DATABASE_URL: conexão PostgreSQL remota ou banco de testes.
# engine: pool SQLAlchemy usado pelos serviços.
# testar_conexao(): verifica a disponibilidade do banco.

# Importações principais: os, sqlalchemy.
import os
from sqlalchemy import URL, create_engine, text

DATABASE_URL = os.getenv("DATABASE_URL")
if DATABASE_URL:
    url = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1) if DATABASE_URL.startswith("postgresql://") else DATABASE_URL
else:
    url = URL.create(
        drivername="postgresql+psycopg",
        username="postgres", password=os.environ["DB_PASSWORD"],
        host="127.0.0.1", port=5432, database="ouninibusvali",
    )

# Timeout de conexão do psycopg não é aceito pelo driver SQLite dos testes.
argumentos = {"pool_pre_ping": True}
if str(url).startswith("postgresql"):
    argumentos["connect_args"] = {"connect_timeout": 5}

engine = create_engine(url, **argumentos)


def testar_conexao():
    with engine.connect() as conexao:
        conexao.execute(text("SELECT 1"))
