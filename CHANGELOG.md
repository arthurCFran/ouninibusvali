# Histórico de versões — OUninibusvali

## 1.0.0 — Primeira versão funcional consolidada (02/12/2026)

Marco de lançamento do escopo acadêmico M3, reunindo o trabalho desenvolvido nas iterações internas 1.1–1.6.

- Mesmas funcionalidades existentes na candidata 1.6: aluno, motorista e prefeitura.
- **Correção de integridade:** removido o índice único antigo de viagens da migração 1.4, permitindo a criação de uma viagem substituta após cancelamento. Migração corretiva adicional para bancos já migrados.
- **Correção de persistência:** cadastro agora grava o bairro informado pelo estudante.
- **Consistência visual:** datas do painel WEB e avisos exibidos no fuso America/Sao_Paulo.
- **Comentários:** origem dos imports anotada nos módulos que ainda não a indicavam; criado índice técnico de funções e importações.
- **Regressão:** adicionados testes para a substituição de viagem e cadastro/duplicidade de estudante.
- **Padronização da versão:** Expo, package.json mobile, package.json WEB e metadata da API usam 1.0.0.

### Status da versão

Candidata à **homologação**, ainda não implantada. Testes reais em PostgreSQL, build do Vite/Expo, validação do bcrypt real, teste em telefone, segurança, carga, E2E e usabilidade permanecem necessários antes de declarar a entrega operacionalmente aprovada.
