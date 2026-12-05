"""Microbenchmark da API via ASGI local e SQLite em arquivo efêmero.

Executa consultas de leitura, sem rede e sem usuários reais.
Não representa capacidade ou latência da hospedagem Render/Supabase.
"""
import asyncio
import csv
import json
import math
import os
import statistics
import tempfile
import time
from pathlib import Path

from sqlalchemy.orm import Session
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

TMP = tempfile.TemporaryDirectory(prefix="m3-bench-")
os.environ["DATABASE_URL"] = "sqlite+pysqlite:///" + str(Path(TMP.name)/"m3.db")
os.environ["JWT_SECRET"] = "apenas-medicao-local-nao-usar-em-producao"

from models import Base, Usuario, Rota, Onibus, Viagem
from main import app
from database import engine
from schemas import UsuarioResposta
from services.auth import obter_usuario_atual
from datetime import datetime, timedelta, timezone

Base.metadata.create_all(engine)
with Session(engine) as sessao:
    pessoa = Usuario(nome="Aluno Benchmark",email="bench@teste.invalid",cpf="12345678909",
         matricula_academica="BENCH",perfil="aluno",status="aprovado",senha_hash="nao-usado")
    rota = Rota(nome="Rota ficticia para benchmark", origem="Ponto A", destino="Ponto B")
    bus = Onibus(placa="ABC1D23",capacidade=40)
    sessao.add_all([pessoa, rota, bus]);sessao.commit()
    sessao.refresh(pessoa)
    usuario=UsuarioResposta.model_validate(pessoa)
app.dependency_overrides[obter_usuario_atual] = lambda: usuario
ROWS=[]

def percentile(data, q):
    data=sorted(data)
    return round(data[min(len(data)-1,max(0,math.ceil(len(data)*q)-1))],2)

async def executar(categoria,caminho,clientes,operacoes):
    limite=asyncio.Semaphore(clientes)
    latencias=[]
    erros=0
    async with AsyncClient(transport=ASGITransport(app=app),base_url="http://m3-isolado") as cliente:
        inicio_global=time.perf_counter()
        async def requisicao():
            nonlocal erros
            async with limite:
                inicio=time.perf_counter()
                try:
                    resposta=await cliente.get(caminho,timeout=30.0)
                    if resposta.status_code!=200: erros+=1
                except Exception:
                    erros+=1
                latencias.append((time.perf_counter()-inicio)*1000)
        await asyncio.gather(*(requisicao() for _ in range(operacoes)))
        duracao=max(time.perf_counter()-inicio_global,0.00001)
    row={"categoria":categoria,"endpoint":caminho,"concorrencia":clientes,
         "requisicoes":operacoes,"tempo_total_s":round(duracao,3),
         "media_ms":round(statistics.mean(latencias),2),
         "p95_ms":percentile(latencias,.95),
         "throughput_req_s":round(operacoes/duracao,2),
         "erros":erros,"taxa_erro_pct":round(100*erros/operacoes,2),
         "ambiente":"GitHub Actions / FastAPI ASGI / SQLite isolado"}
    ROWS.append(row)
    print(json.dumps(row,ensure_ascii=False))

async def main():
    for endpoint in ("/health","/health/database","/transportes/rotas","/transportes/viagens"):
        await executar("performance",endpoint,1,40)
    for simultaneos,requisicoes in ((5,50),(10,100),(25,200),(50,200)):
        await executar("carga","/transportes/rotas",simultaneos,requisicoes)
    for categoria in ("performance","carga"):
        rows=[r for r in ROWS if r["categoria"]==categoria]
        p=Path(f"../m3-{categoria}.csv")
        with p.open("w",encoding="utf-8",newline="") as f:
            w=csv.DictWriter(f,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
    Path("../m3-metricas.json").write_text(json.dumps(ROWS,indent=2,ensure_ascii=False),encoding="utf-8")
    assert all(r["erros"]==0 for r in ROWS), "Alguma consulta retornou erro."
    app.dependency_overrides.clear()
    TMP.cleanup()
if __name__=="__main__":
    asyncio.run(main())
