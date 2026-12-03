# Resultados da auditoria — OUninibusvali 1.0.0

## Execução realizada em 02/12/2026

- **104 testes Python aprovados** (pytest), utilizando banco **SQLite em memória**.
- **83% de cobertura de instruções** e **79% de cobertura combinada com ramificações** no conjunto `backend/routes` + `backend/services` (coverage.py, `--branch`).
- **67 arquivos TypeScript/TSX** passaram pela leitura de sintaxe com o compilador TypeScript e pela verificação dos imports relativos locais. **Isso não é um typecheck integral.**
- Arquivos Python compilados sem erros com `python -m compileall -q`.
- Foram adicionados testes de regressão para o índice único das viagens após cancelamento e para persistência do bairro, matrícula acadêmica e duplicidade de cadastro.
- Total de rotas FastAPI inspecionadas na aplicação: mais de 60, com permissões requeridas conforme perfil.

## Atenção: dependências que não puderam ser verificadas aqui

O ambiente de execução não tinha o `bcrypt` oficial. Apenas para executar testes isolados de lógica/autorização, o runner utilizou um **substituto externo ao projeto**, que não tem o comportamento criptográfico do bcrypt. Ele **não faz parte do ZIP**.

A instalação das dependências npm retornou `EAI_AGAIN`, impossibilitando `npm run build` e `tsc --noEmit` reais com React e Expo. Nenhuma migração PostgreSQL em Supabase ou deploy Render/Vercel foi executado.

**Portanto os resultados não certificam:** criptografia bcrypt real, build Android, build WEB, migração no PostgreSQL, concorrência de reservas em produção, performance, segurança OWASP e fluxos E2E no aparelho.

## Como executar com as dependências reais (PowerShell)

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3\backend
.\.venv\Scripts\python.exe -m pip install -r requirements-test.txt
.\.venv\Scripts\python.exe -m pytest -q tests
.\.venv\Scripts\python.exe -m coverage run --branch --source=routes,services -m pytest tests
.\.venv\Scripts\python.exe -m coverage report
.\.venv\Scripts\python.exe -m coverage html

cd ..
npm.cmd install
npx.cmd tsc --noEmit
npx.cmd expo install --check
cd prefeitura-web
npm.cmd install
npm.cmd run build
```

## Evidências anexadas

- `relatorios/testes-release-1.0.xml`: resultados JUnit da execução isolada.
- `relatorios/cobertura-release-1.0.xml`: cobertura com ramificações.

Os relatórios históricos de 1.2–1.6 foram preservados para rastreabilidade, mas não devem ser confundidos com evidências de homologação da 1.0.0 no aparelho real.
