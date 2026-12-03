# Auditoria técnica — OUninibusvali 1.0.0

## Escopo efetivamente analisado

A base foi o ZIP `OUninibusvali-M3-v1.6.0-projeto-completo.zip`. Foram inspecionados os módulos Python do backend (rotas, serviços, modelos, esquemas e migrações), os arquivos TypeScript/TSX de mobile e prefeitura, a organização dos componentes visuais, a configuração de Expo/EAS e as regras documentadas. A verificação automática inclui parse Python, análise dos imports relativos e da sintaxe TypeScript e testes isolados SQLite.

## Resultado por componente

| Componente | Revisão | Estado de homologação |
|---|---|---|
| API e autorização | Rotas de login, cadastro e recuperação públicas; demais protegidas por dependências | Precisa de testes em Render |
| Modelo PostgreSQL | Matrículas acadêmicas/funcionais distintas, tabelas de viagens, reservas e auditoria | Precisa de migração/testes no Supabase |
| Matrícula e PDF | Cadastro, armazenamento, aprovação e retorno autenticado revisados | Validar E2E no novo APK |
| Reservas | Regras de grade, ponto, 12h, lotação e cancelamentos rastreáveis revisadas | Validar concorrência no PostgreSQL |
| Motorista | Atribuição, lista, partida/conclusão e embarque revisados | Validar em aparelho físico |
| Prefeitura WEB | Telas, serviços, sessões e tipos checados estaticamente | Build Vite ainda pendente |
| Mobile | Telas, componentes, hooks, SecureStore e imports locais checados estaticamente | Build Expo/EAS ainda pendente |
| Migrações | Índice legado de viagens identificado e corrigido | Executar migração corretiva com backup |
| Comentários e documentação | Cabeçalhos, origens dos imports e novo guia de busca por funções | Documentação revista; testar usabilidade |

## Correções feitas na 1.0.0

1. **Índice antigo não removido:** `migracoes_m3_1_3.sql` criava `uq_viagem_rota_dia_turno` com `CREATE UNIQUE INDEX`. A 1.4 tentava removê-lo usando `ALTER TABLE ... DROP CONSTRAINT`, que não elimina um índice independente. Corrigido `migracoes_m3_1_4.sql` e criada a migração complementar idempotente `migracoes_lancamento_1_0.sql` para instalações que executaram a sequência antiga.
2. **Bairro ignorado:** `schemas.CadastroAluno` já aceitava `bairro`, mas `services.students.cadastrar_aluno()` não o preenchia no modelo. Agora é persistido.
3. **Datas do navegador:** telas administrativas e avisos utilizavam o fuso local do dispositivo ou `UTC` ao determinar a data atual. Alinhado a `America/Sao_Paulo` onde identificado.
4. **Identificação da versão:** Expo, API e frontends alinhados para 1.0.0, sem perda funcional das iterações anteriores.
5. **Explicação dos arquivos:** adicionadas notas curtas de origem dos imports em módulos sem esse contexto. Gerado guia de módulos, funções e imports.

## Pontos que continuam exigindo cuidado

- O app guarda o JWT no SecureStore e o backend o invalida quando a versão da sessão muda. É necessário testar o ciclo de troca de senha e reinstalação no Android real.
- O banco de teste é SQLite, não PostgreSQL. Locks `FOR UPDATE`, concorrência de lotação e scripts SQL devem ser validados em PostgreSQL de teste.
- As credenciais de produção não estão no pacote. Configure Render via `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGINS`; configure Vite apenas com URL pública `VITE_API_URL`.
- Falta realizar testes de segurança com ferramentas reais (injeção, XSS, autenticação e permissões) e ensaio de carga controlada. Não executar testes agressivos contra o ambiente compartilhado de produção.
- As regras não substituem processos municipais reais de identidade e proteção de dados; recuperação assistida por agente requer conferência presencial.
- Os 104 testes isolados não substituem as três demonstrações E2E, usabilidade com pelo menos três pessoas e relatórios exigidos pela M3.

## Dependências e limitações desta auditoria

A biblioteca oficial `bcrypt` e dependências npm não estavam disponíveis no ambiente de execução. Os testes isolados de autenticação usaram um simulador externo ao pacote — **não criptografam como bcrypt real**, e não devem ser apresentados como validação criptográfica. A tentativa de obter pacotes pelo npm retornou erro de rede `EAI_AGAIN`; portanto não houve build completo Vite/Expo nem APK gerado nesta revisão.

## Resultado da classificação

**1.0.0 é a primeira versão funcionalmente consolidada e pronta para iniciar homologação**, não prova de estabilidade em produção. Manter deploy e banco atuais intocados até completar a checklist. Não confundir o número da versão com testes de aceitação concluídos.
