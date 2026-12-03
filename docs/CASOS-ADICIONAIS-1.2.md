# Casos complementares da versão 1.2.0 (não são evidências de execução E2E)

Os casos abaixo complementam a relação de 30 cenários da versão 1.1.0. Registre status e evidência **somente depois de executar** os cenários reais. Os testes automáticos cobrem regras equivalentes no backend isolado.

| ID | Tipo | Pré-condição | Passos / dados | Resultado esperado | Evidência a coletar |
|---|---|---|---|---|---|
| CT-031 | Integração | Agente autenticado; rota cadastrada | Criar parada com ordem 1, nome Terminal | Resposta 201, parada listada na rota | Requisição e tela do itinerário |
| CT-032 | Negativo | Parada 1 existente | Criar outra parada com mesma ordem e rota | HTTP 409, sem duplicação | Log + resposta |
| CT-033 | Segurança | Aluno autenticado | POST em `/prefeitura/rotas/{id}/paradas` | HTTP 403 | Log do TestClient/Postman |
| CT-034 | Funcional | Rota com 3 paradas | Abrir a tela Percurso no APK | Origem, paradas ordenadas e destino visíveis | Captura do celular |
| CT-035 | Integração | Motorista designado, viagem em andamento e reserva existente | PATCH embarque com `embarcou=true` | `embarcou_em` preenchido para a reserva | Resposta e tela motorista |
| CT-036 | Negativo | Viagem agendada | Motorista tenta confirmar embarque | Operação bloqueada | Resposta HTTP |
| CT-037 | Segurança | Motorista A autenticado | Tenta registrar embarque da viagem do motorista B | HTTP 403 | Log da API |
| CT-038 | E2E | Aluno aprovado, viagem futura válida | Reserva → motorista inicia → embarca → aluno atualiza reservas | Presença visível no app do estudante | Vídeo com data/hora |
| CT-039 | Funcional | Prefeitura tem cadastros analisados | Alternar Pendentes/Aprovados/Rejeitados | Apenas cadastros do filtro exibidos | Prints por aba |
| CT-040 | Negativo | Viagem com lotação completa | Aluno tenta nova reserva | Erro de capacidade; ocupação não aumenta | Logs + tela |

**Não use** esta tabela para marcar cenários como “Passou” sem executar o fluxo correspondente.
