# Verificações locais — v1.5.0

## Executado na preparação do pacote

- **94 testes Python aprovados** (`pytest`), incluindo 11 testes novos de correção de presenças e HTTP FastAPI, em banco SQLite em memória.
- **82% de cobertura** dos módulos `backend/routes` e `backend/services`: `1223` instruções, `219` não cobertas no relatório local.
- Arquivos Python: `compileall` sem erros de sintaxe.
- **67 arquivos TypeScript/TSX**: validador de sintaxe e imports relativos sem ocorrências.
- `dataMunicipal`: testes de borda UTC/Santa Catarina aprovados em runtime JavaScript.
- Exportação CSV: teste de execução JavaScript confirmou arquivo `.csv`, prefixo de segurança em célula que começa com fórmula e BOM UTF-8 nos bytes.

## O que estes números NÃO comprovam

- O **bcrypt verdadeiro não estava instalado** neste ambiente. Um substituto **apenas externo ao ZIP** foi usado para executar os testes sem fazer chamadas ao Render; ele não testa a robustez nem a interoperabilidade da criptografia real. **Execute a suíte novamente com bcrypt real em ambiente Windows antes de considerar a autenticação validada.**
- Não foi possível fazer `npm run build` nem `npx tsc --noEmit` com todas as dependências reais instaladas aqui. O teste de sintaxe/imports não substitui a compilação tipada do Vite e Expo.
- Não foram realizados E2E no aparelho Android, execução contra Supabase, migração SQL real, teste de carga ou varredura de segurança OWASP.
- Testes de regras não substituem a exigência de plano, 20 casos documentados, 3 fluxos E2E e evidências datadas da M3.

## Comandos para repetir amanhã

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3\backend
.\.venv\Scripts\python.exe -m pip install -r requirements-test.txt
.\.venv\Scripts\python.exe -m pytest -q tests --cov=routes --cov=services --cov-report=term-missing --cov-report=html

cd ..
npm.cmd install
npx.cmd expo install --check
npx.cmd tsc --noEmit

cd .\prefeitura-web
npm.cmd install
npm.cmd run build
```

Os logs capturados amanhã serão as evidências reais; não apresentar esses testes locais isolados como teste realizado no Supabase ou no APK.
