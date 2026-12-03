# criar_tabelas.py: cria tabelas ausentes; não executa migrações.
# Importações principais: database, models.
from database import engine
from models import Base

Base.metadata.create_all(bind=engine)
print("Tabelas criadas com sucesso.")
