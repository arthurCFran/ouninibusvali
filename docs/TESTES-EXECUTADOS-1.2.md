# Execução técnica — backend OUninibusvali v1.2.0

**Data:** 29/11/2026. **Ambiente:** contêiner isolado Linux, Python 3.13.5, SQLite para transações de teste, TestClient FastAPI. Os testes não usaram o banco de produção.

## Resultados comprovados

| Verificação | Resultado |
|---|---|
| Suíte Pytest (`backend/tests`) | **50 aprovados / 50 executados** |
| Cobertura de linhas `routes` + `services` | **80%** (794 linhas analisadas; 161 não cobertas) |
| Parser/compilação sintática Python | Sem erros |
| Parser TypeScript/TSX | 47 arquivos, sem erros sintáticos |
| Resolução estática de imports relativos TS | 47 arquivos, zero destinos ausentes |

**Artefatos originais:** `relatorios/testes-backend-1.2.xml`, `relatorios/cobertura-1.2.xml` e `relatorios/cobertura-html-1.2/index.html`. Os números vêm da execução da suíte, não de estimativa.

## Áreas exercitadas

Autenticação JWT, cadastro de alunos, restrições de perfil, consulta e aprovação documental, grade semanal, validade de documentos, reservas e cancelamentos, horário mínimo de 12 horas, capacidade, exceções extraordinárias, programação de viagens, paradas intermediárias, embarque e atualização de status.

## Limites da evidência

**Não comprovado por esses resultados:** disponibilidade da API no Render, esquema real do Supabase após migração, latência/escala de produção, renderização do aplicativo no Android/iOS, segurança OWASP, carga e usabilidade com usuários. Também não foi possível executar `npm run build` / `tsc --noEmit` com as dependências do projeto instaladas nesta sessão; será necessário realizá-los no Windows antes do push.

## Reexecução pelo grupo

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3\backend
.\.venv\Scripts\python.exe -m pip install -r requirements-test.txt
.\.venv\Scripts\python.exe -m pytest -q tests --cov=routes --cov=services --cov-report=term-missing --cov-report=html
```

Registrem data/hora, comando e saída ao produzir as evidências da M3.
