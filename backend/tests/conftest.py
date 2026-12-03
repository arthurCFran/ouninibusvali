# banco_teste: isola cada cenário em SQLite local, sem acessar Supabase.
import os
import sys
from pathlib import Path

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ.setdefault("DATABASE_URL", "sqlite+pysqlite:///:memory:")
os.environ.setdefault("JWT_SECRET", "chave-somente-para-testes-nao-usar-em-producao")

from models import Base  # noqa: E402
import services.transport as transporte  # noqa: E402


@pytest.fixture
def banco(monkeypatch):
    engine = create_engine("sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    monkeypatch.setattr(transporte, "engine", engine)
    yield engine
    Base.metadata.drop_all(engine)
    engine.dispose()
