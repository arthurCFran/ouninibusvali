# Relatório técnico — desenvolvimento da versão 1.4.0

## Resultados de execução neste ambiente

- **83 casos automatizados Python aprovados**, incluindo os 64 anteriores e
  19 novos para recorrência, atomicidade, substituição após cancelamento,
  avisos públicos/privados, leitura, revogação de acesso, funcionários, relatório,
  recuperação e troca de senha.
- Cobertura de `routes` e `services`: **81%** no ensaio anterior à última
  correção de interface e teste incremental. Para uma medição de referência
  atualizada, rode os comandos abaixo no ambiente local com dependências reais.
- Sintaxe dos módulos Python compilada. Sintaxe de 64 arquivos TS/TSX analisada
  com TypeScript global sem erros de parsing.

**Limitação importante:** o ambiente de geração não tinha a dependência
`bcrypt` nem acesso ao registro npm. Apenas durante os testes Python foi
usado um substituto _fora do pacote_, que não oferece segurança criptográfica.
Logo **os testes não comprovam o funcionamento da biblioteca bcrypt real**.
O APK, a versão Vercel e o PostgreSQL remoto **não foram validados nesta
execução**. Não inventamos imagens, tempos de resposta ou evidências.

O ZIP inclui código de teste em `backend/tests/` e resultados XML em
`relatorios/`, com esses limites documentados.

## Comandos oficiais de validação no Windows

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3\backend
.\.venv\Scripts\python.exe -m pip install -r requirements-test.txt
.\.venv\Scripts\python.exe -m pytest -q tests --cov=routes --cov=services --cov-report=term-missing --cov-report=html

cd ..
npm.cmd install
npx.cmd expo install expo-secure-store
npx.cmd tsc --noEmit

cd prefeitura-web
npm.cmd install
npm.cmd run build
```

## Próximos testes exigidos pela M3

- 3 fluxos E2E completos, com evidências e casos documentados.
- Performance com p95, tempo médio e throughput medidos em ambiente próprio.
- Carga controlada sem sobrecarregar produção.
- Segurança: SQL Injection, XSS, sessão/autorização, relatório de achados.
- Usabilidade com 3 usuários, defeitos e reexecução de regressão.
- Vídeo do sistema funcionando como plano B.

**Nunca apresente como executadas verificações que não rodaram.**
