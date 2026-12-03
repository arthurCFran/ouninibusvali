# Casos de teste — catálogo inicial para M3

**Status dos casos manuais:** Não executado nesta entrega. Casos de API automatizados são rastreáveis nos arquivos `backend/tests/` e relatórios em `relatorios/`. Preencher resultado obtido/status/evidência após execução; não inventar resultados.

| ID | Requisito | Tipo | Pré-condição e entradas | Procedimento resumido | Resultado esperado | Status / evidência |
|---|---|---|---|---|---|---|
| CT-001 | Cadastro | Funcional | Estudante, CPF válido | Enviar cadastro com PDF | Cadastro pendente | Pendente / — |
| CT-002 | Cadastro | Negativo | CPF inválido | Enviar cadastro | Erro 422 | Pendente / — |
| CT-003 | Cadastro | Negativo | E-mail repetido | Repetir registro | Erro 409 | Pendente / — |
| CT-004 | PDF | Limite | Documento acima de 5 MB | Enviar arquivo | Erro 413 | Pendente / — |
| CT-005 | PDF | Negativo | Arquivo não PDF | Enviar arquivo | Erro 422 | Pendente / — |
| CT-006 | Login | Positivo | Usuário cadastrado | Autenticar com senha correta | Token JWT | Pendente / — |
| CT-007 | Login | Negativo | Senha incorreta | Entrar no sistema | Erro 401 | Pendente / — |
| CT-008 | Sessão | Segurança | Token alterado | Consultar /auth/me | Erro 401 | Pendente / — |
| CT-009 | Permissões | Segurança | Aluno autenticado | Abrir /prefeitura/motoristas | Erro 403 | Pendente / — |
| CT-010 | Matrícula | Integração | Aluno pendente com PDF | Agente aprovar | Status aprovado | Pendente / — |
| CT-011 | Matrícula | Segurança | Aluno sem PDF | Tentar aprovar | Erro 409 | Pendente / — |
| CT-012 | Agentes | Segurança | Agente não supervisor | Tentar cadastrar agente | Erro 403 | Pendente / — |
| CT-013 | Motoristas | Funcional | Agente aprovado | Cadastrar motorista com matrícula funcional | Criado/aprovado | Pendente / — |
| CT-014 | Rotas | Integração | Agente aprovado | Cadastrar e listar rota | Rota no catálogo | Pendente / — |
| CT-015 | Ônibus | Limite | Capacidade igual a zero | Cadastrar ônibus | Erro 422 | Pendente / — |
| CT-016 | Viagens | Integração | Rota, ônibus, motorista | Criar viagem futura | Viagem publicada | Pendente / — |
| CT-017 | Viagens | Negativo | Ônibus com menos vagas | Cadastrar viagem acima da capacidade | Erro 422 | Pendente / — |
| CT-018 | Reservas | Funcional | Aluno aprovado e dia de aula | Reservar viagem futura >12h | Reserva confirmada | Pendente / — |
| CT-019 | Reservas | Limite | Faltam 11h59m | Reservar viagem | Erro 409 | Pendente / — |
| CT-020 | Reservas | Negativo | Reserva existente | Reservar novamente | Erro 409 | Pendente / — |
| CT-021 | Reservas | Limite | Ônibus lotado | Reservar vaga | Erro 409 | Pendente / — |
| CT-022 | Reservas | Funcional | Reserva com viagem agendada | Cancelar vaga | Ocupação diminui | Pendente / — |
| CT-023 | Grade | Negativo | Dia fora da grade | Reservar sem exceção | Erro 403 | Pendente / — |
| CT-024 | Exceções | Integração | Solicitação + PDF | Agente autorizar e aluno reservar | Reserva permitida | Pendente / — |
| CT-025 | Motorista | Funcional | Viagem atribuída | Consultar passageiros | Lista por bairro | Pendente / — |
| CT-026 | Motorista | Segurança | Motorista sem viagem atribuída | Consultar passageiros alheios | Erro 403 | Pendente / — |
| CT-027 | Localização | Sistema | Viagem iniciada + permissão GPS | Publicar posição | Aluno reservado visualiza | Pendente / — |
| CT-028 | Localização | Segurança | Aluno sem reserva | Consultar GPS de viagem | Erro 403 | Pendente / — |
| CT-029 | Semestre | Funcional | Matrícula com comprovante vencido | Tentar reservar | Erro 403 | Pendente / — |
| CT-030 | Sistema | E2E | APK, Render, Supabase, Vercel | Executar fluxo de aprovação | Aprovação visível no APK | Pendente / — |

A equipe pode ampliar esse catálogo com dados/horários, URLs de prints e logs de cada execução, registrando resultados reais. O requisito docente mínimo é 20 casos; aqui há 30 casos planejados.
