# Verificação v1.6.0

- **100 testes automatizados aprovados** em ambiente de execução isolado, com SQLAlchemy/SQLite e FastAPI TestClient.
- **82% de cobertura de linhas** medida em `backend/routes` e `backend/services`, conforme `relatorios/cobertura-1.6-local.xml`.
- **67 arquivos TypeScript** verificados quanto à sintaxe e imports relativos. A verificação usa o compilador TypeScript instalado no ambiente, mas não substitui o build completo do Expo e Vite.
- Novos casos: cancelamento preservado, vaga liberada, reserva novamente possível, unicidade de reserva ativa, bloqueio de presença de reserva cancelada, bloqueio de sinais em viagem cancelada e fluxo HTTP de histórico, motoristas e relatório.

## Limitações importantes

O ambiente de execução não tinha `bcrypt` disponível. Os cenários que importam autenticação rodaram com substituto local de testes, **fora do ZIP**. O aplicativo continua dependendo da implementação real de bcrypt declarada em `backend/requirements.txt`. Não atribua esses testes à criptografia oficial do bcrypt. O PostgreSQL do Supabase, o Render, a Vercel, o EAS e o APK não foram acessados por esta execução.

## Evidências e reprodutibilidade

O relatório JUnit está em `relatorios/testes-1.6-local.xml`. O relatório de cobertura está em `relatorios/cobertura-1.6-local.xml`. Reexecute a suíte com as dependências reais e armazene o log completo com data/hora na pasta do Drive exigida pela M3. Não apresente os testes isolados como E2E do celular.
