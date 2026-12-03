# Guia técnico de funções e importações — OUninibusvali 1.0.0

Este documento foi gerado a partir dos **arquivos reais** desta entrega.
Use o caminho e o nome da função para localizá-la com `Ctrl+Shift+F` no VS Code.
Os comentários nos próprios arquivos identificam responsabilidades e origens; este índice lista **todas as importações diretas** para consulta mais completa.

## Como a aplicação está dividida

- **Aplicativo mobile:** `src/mobile/screens` apresenta telas; `components` desenha controles; `hooks` coordena estados; `services` chama a API; `types` descreve respostas; `styles` concentra o tema visual; `utils` trata datas e validação.
- **Prefeitura WEB:** `prefeitura-web/src/pages` apresenta fluxos; `components` concentra componentes; `services` faz chamadas HTTP; `hooks/usePrefeitura.ts` gerencia login e operações; `styles` contém CSS.
- **FastAPI:** `backend/routes` declara endpoints e permissões; `backend/services` executa regras; `models.py` mapeia as tabelas; `schemas.py` e `schemas_transport.py` validam entradas e saídas; `database.py` cria conexão SQLAlchemy.

## Percursos completos: de onde vêm os dados

1. **Cadastro e PDF:** `src/mobile/screens/CadastroScreen.tsx` → `hooks/useCadastro.ts` → `services/alunoService.ts`, `pdfService.ts` → `POST /alunos`, `PUT /alunos/me/comprovante` → `services/students.py`, `services/documents.py` → PostgreSQL.
2. **Aprovação:** `prefeitura-web/src/pages/EstudantesPage.tsx` → `hooks/usePrefeitura.ts` → `services/estudantesService.ts` → `/prefeitura/alunos/...` → `routes/city.py`, `routes/documents.py` → PostgreSQL.
3. **Reserva:** `src/mobile/screens/aluno/ReservaModal.tsx` → `hooks/useAlunoTransporte.ts` → `services/transporteService.ts` → `routes/transport.py` → `services/transport.py` (grade, ponto, prazo, ocupação) → `Reserva`.
4. **Motorista:** `screens/MotoristaDashboard.tsx` → `services/transporteService.ts` → `routes/driver.py` → atualização de status, lista e presença de passageiros.
5. **Programação municipal:** `prefeitura-web/src/pages/OperacaoPage.tsx` → `services/gestaoService.ts` → `routes/operations.py` e `routes/management.py` → `Viagem`, `Aviso`.
6. **Relatórios:** `prefeitura-web/src/pages/RelatoriosPage.tsx` → `/prefeitura/relatorios/operacao` → `routes/operations.py`; CSV em `services/exportarRelatorio.ts`.

## Arquivos Python — imports e funções
### `backend/autenticacao.py`

Compatibilidade: mantém imports legados de autenticação.

**Importações:** `routes.auth`, `services.auth`.

**Declarações principais:** Sem funções/classes públicas no nível do módulo..

### `backend/criar_agente.py`

criar_agente(): permite cadastrar o agente inicial pelo terminal.

**Importações:** `getpass`, `sqlalchemy`, `sqlalchemy.exc`, `sqlalchemy.orm`, `database`, `models`, `schemas`, `services.auth`.

**Declarações principais:** `criar_agente()` (L16).

### `backend/criar_tabelas.py`

criar_tabelas.py: cria tabelas ausentes; não executa migrações.

**Importações:** `database`, `models`.

**Declarações principais:** Sem funções/classes públicas no nível do módulo..

### `backend/database.py`

DATABASE_URL: conexão PostgreSQL remota ou banco de testes.

**Importações:** `os`, `sqlalchemy`.

**Declarações principais:** `testar_conexao()` (L27).

### `backend/documentos.py`

Compatibilidade: mantém imports legados de documentos.

**Importações:** `routes.documents`, `services.documents`.

**Declarações principais:** Sem funções/classes públicas no nível do módulo..

### `backend/main.py`

app: inicializa FastAPI, CORS e as rotas do projeto.

**Importações:** `os`, `fastapi`, `fastapi.middleware.cors`, `sqlalchemy.exc`, `database`, `routes.auth`, `routes.city`, `routes.documents`, `routes.students`, `routes.transport`, `routes.stops`, `routes.management`, `routes.driver`, `routes.extras`, `routes.schedules`, `routes.operations`, `routes.accounts`, `routes.notices`, `routes.attendance`.

**Declarações principais:** `verificar_api()` (L64), `verificar_banco()` (L68).

**Rotas:** GET `/health`, GET `/health/database`.

### `backend/models.py`

Usuario, Rota, Onibus, Viagem e Reserva: entidades do transporte.

**Importações:** `datetime`, `sqlalchemy`, `sqlalchemy.orm`.

**Declarações principais:** `Base` (classe, L17), `Usuario` (classe, L21), `Rota` (classe, L45), `ParadaRota` (classe, L57), `Onibus` (classe, L75), `Viagem` (classe, L83), `Reserva` (classe, L110), `GradeSemanal` (classe, L138), `SolicitacaoExtra` (classe, L151), `PosicaoViagem` (classe, L166), `Aviso` (classe, L174), `AvisoLeitura` (classe, L189), `RecuperacaoAcesso` (classe, L199), `CorrecaoPresenca` (classe, L210).

### `backend/prefeitura.py`

Compatibilidade: mantém imports legados do painel da prefeitura.

**Importações:** `routes.city`, `services.permissions`.

**Declarações principais:** Sem funções/classes públicas no nível do módulo..

### `backend/routes/accounts.py`

atualizar_funcionario(): prefeitura edita funcionário e controla inativação.

**Importações:** `hashlib`, `secrets`, `datetime`, `bcrypt`, `fastapi`, `pydantic`, `sqlalchemy`, `sqlalchemy.exc`, `sqlalchemy.orm`, `database`, `models`, `schemas`, `services.auth`, `services.permissions`.

**Declarações principais:** `EditarFuncionarioEntrada` (classe, L25), `TrocarSenhaEntrada` (classe, L37), `RecuperarSenhaEntrada` (classe, L41), `senha_valida()` (L46), `consultar_funcionario()` (L51), `atualizar_funcionario()` (L58), `alterar_senha()` (L95), `solicitar_recuperacao()` (L113), `recuperar_senha()` (L136).

**Rotas:** PATCH `/prefeitura/funcionarios/{usuario_id}`, POST `/auth/alterar-senha`, POST `/prefeitura/usuarios/{usuario_id}/codigo-recuperacao`, POST `/auth/recuperar-senha`.

### `backend/routes/attendance.py`

Rotas administrativas de presença após a conclusão de uma viagem.

**Importações:** `datetime`, `typing`, `fastapi`, `pydantic`, `sqlalchemy`, `sqlalchemy.orm`, `database`, `models`, `schemas`, `services.permissions`.

**Declarações principais:** `CorrecaoPresencaEntrada` (classe, L23), `status_reserva()` (L29), `listar_presencas()` (L39), `corrigir_presenca()` (L70), `listar_correcoes()` (L142).

**Rotas:** GET `/viagens/{viagem_id}/presencas`, PATCH `/viagens/{viagem_id}/presencas/{reserva_id}`, GET `/viagens/{viagem_id}/correcoes`.

### `backend/routes/auth.py`

login(): expõe a autenticação JWT na API.

**Importações:** `fastapi`, `pydantic`, `schemas`, `services.auth`.

**Declarações principais:** `LoginEntrada` (classe, L13), `LoginResposta` (classe, L17), `login()` (L23), `consultar_meu_perfil()` (L28).

**Rotas:** POST `/login`, GET `/me`.

### `backend/routes/city.py`

listar_alunos_pendentes(): rota administrativa de consulta.

**Importações:** `typing`, `fastapi`, `sqlalchemy`, `sqlalchemy.orm`, `database`, `models`, `pydantic`, `schemas`, `services.permissions`, `services.review`.

**Declarações principais:** `DecisaoCadastro` (classe, L23), `listar_alunos_pendentes()` (L27), `consultar_cadastros()` (L33), `analisar_cadastro()` (L50).

**Rotas:** GET `/alunos/pendentes`, GET `/alunos`, PATCH `/alunos/{aluno_id}/status`.

### `backend/routes/documents.py`

enviar_comprovante(): recebe PDF multipart pelo Swagger.

**Importações:** `fastapi`, `fastapi.responses`, `starlette.concurrency`, `schemas`, `services.auth`, `services.documents`, `services.permissions`.

**Declarações principais:** `enviar_comprovante()` (L22), `enviar_pdf_direto()` (L34), `consultar_comprovante()` (L51).

**Rotas:** POST `/alunos/me/comprovante`, PUT `/alunos/me/comprovante`, GET `/prefeitura/alunos/{aluno_id}/comprovante`.

### `backend/routes/driver.py`

minhas_viagens(): mostra as viagens atribuídas ao motorista.

**Importações:** `datetime`, `fastapi`, `sqlalchemy`, `sqlalchemy.orm`, `database`, `models`, `schemas`, `schemas_transport`, `services.auth`, `services.transport`.

**Declarações principais:** `conferir_motorista()` (L22), `carregar_viagem()` (L27), `minhas_viagens()` (L37), `passageiros()` (L46), `alterar_status()` (L71), `compartilhar_posicao()` (L97), `confirmar_embarque()` (L119).

**Rotas:** GET `/me/viagens`, GET `/viagens/{viagem_id}/passageiros`, PATCH `/viagens/{viagem_id}/status`, PUT `/viagens/{viagem_id}/posicao`, PATCH `/viagens/{viagem_id}/embarques/{reserva_id}`.

### `backend/routes/extras.py`

solicitar_extra(): envia comprovante para dia fora da grade.

**Importações:** `datetime`, `fastapi`, `fastapi.responses`, `sqlalchemy`, `sqlalchemy.exc`, `sqlalchemy.orm`, `database`, `models`, `schemas`, `schemas_transport`, `services.auth`, `services.documents`, `services.permissions`, `services.transport`.

**Declarações principais:** `mostrar_solicitacao()` (L25), `solicitar_extra()` (L31), `minhas_solicitacoes()` (L77), `listar_solicitacoes()` (L87), `consultar_comprovante_extra()` (L104), `analisar_extra()` (L115).

**Rotas:** POST `/alunos/me/solicitacoes-extras`, GET `/alunos/me/solicitacoes-extras`, GET `/prefeitura/solicitacoes-extras`, GET `/prefeitura/solicitacoes-extras/{pedido_id}/comprovante`, PATCH `/prefeitura/solicitacoes-extras/{pedido_id}/status`.

### `backend/routes/management.py`

cadastrar_funcionario(): registra motoristas e agentes com matrícula funcional.

**Importações:** `datetime`, `fastapi`, `pydantic`, `sqlalchemy`, `sqlalchemy.exc`, `sqlalchemy.orm`, `database`, `models`, `schemas`, `schemas_transport`, `services.auth`, `services.permissions`, `services.transport`.

**Declarações principais:** `dados_funcionario()` (L24), `registrar_funcionario()` (L30), `listar_motoristas()` (L48), `cadastrar_motorista()` (L55), `listar_agentes()` (L61), `cadastrar_agente()` (L68), `mostrar_rota()` (L73), `listar_rotas()` (L81), `criar_rota()` (L87), `editar_rota()` (L97), `mostrar_onibus()` (L109), `listar_onibus()` (L114), `criar_onibus()` (L120), `editar_onibus()` (L134), `validar_atribuicoes()` (L156), `validar_conflitos()` (L170), `listar_viagens_administrativas()` (L187), `criar_viagem()` (L194), `editar_viagem()` (L219), `indicadores()` (L272), `SupervisorEntrada` (classe, L290), `alterar_supervisor()` (L295).

**Rotas:** GET `/motoristas`, POST `/motoristas`, GET `/agentes`, POST `/agentes`, GET `/rotas`, POST `/rotas`, PATCH `/rotas/{rota_id}`, GET `/onibus`, POST `/onibus`, PATCH `/onibus/{onibus_id}`, GET `/viagens`, POST `/viagens`, PATCH `/viagens/{viagem_id}`, GET `/indicadores`, PATCH `/agentes/{agente_id}/supervisor`.

### `backend/routes/notices.py`

criar_aviso(): prefeitura envia comunicação para público ou usuário.

**Importações:** `datetime`, `typing`, `fastapi`, `pydantic`, `sqlalchemy`, `sqlalchemy.exc`, `sqlalchemy.orm`, `database`, `models`, `schemas`, `services.auth`, `services.permissions`.

**Declarações principais:** `AvisoEntrada` (classe, L23), `visivel()` (L30), `criar_aviso()` (L35), `listar_avisos()` (L46), `meus_avisos()` (L53), `marcar_lido()` (L64).

**Rotas:** POST `/prefeitura/avisos`, GET `/prefeitura/avisos`, GET `/auth/me/avisos`, POST `/auth/me/avisos/{aviso_id}/ler`.

### `backend/routes/operations.py`

criar_recorrencia(): gera viagens futuras numa operação atômica.

**Importações:** `datetime`, `typing`, `zoneinfo`, `fastapi`, `pydantic`, `sqlalchemy`, `sqlalchemy.exc`, `sqlalchemy.orm`, `database`, `models`, `schemas`, `services.permissions`, `services.transport`, `routes.management`.

**Declarações principais:** `RecorrenciaEntrada` (classe, L27), `CancelamentoEntrada` (classe, L49), `criar_recorrencia()` (L54), `cancelar_viagem()` (L90), `relatorio_operacao()` (L118).

**Rotas:** POST `/viagens/recorrentes`, POST `/viagens/{viagem_id}/cancelar`, GET `/relatorios/operacao`.

### `backend/routes/schedules.py`

Grade municipal: consulta e define dias/turnos da passagem do estudante.

**Importações:** `fastapi`, `sqlalchemy`, `sqlalchemy.orm`, `database`, `models`, `schemas`, `schemas_transport`, `services.permissions`.

**Declarações principais:** `aluno_existe()` (L18), `grade_dados()` (L26), `consultar_grade_aluno()` (L40), `definir_grade_aluno()` (L49).

**Rotas:** GET `/{aluno_id}/grade`, PUT `/{aluno_id}/grade`.

### `backend/routes/stops.py`

Paradas: rotas de consulta e gestão de pontos intermediários.

**Importações:** `fastapi`, `sqlalchemy`, `sqlalchemy.exc`, `sqlalchemy.orm`, `database`, `models`, `schemas`, `schemas_transport`, `services.auth`, `services.permissions`.

**Declarações principais:** `representar_parada()` (L20), `listar_paradas()` (L32), `criar_parada()` (L47), `editar_parada()` (L67), `remover_parada()` (L88).

**Rotas:** GET `/transportes/rotas/{rota_id}/paradas`, POST `/prefeitura/rotas/{rota_id}/paradas`, PUT `/prefeitura/rotas/{rota_id}/paradas/{parada_id}`, DELETE `/prefeitura/rotas/{rota_id}/paradas/{parada_id}`.

### `backend/routes/students.py`

cadastrar_aluno(): recebe o formulário de registro do estudante.

**Importações:** `fastapi`, `schemas`, `services.students`.

**Declarações principais:** `cadastrar_aluno()` (L12).

**Rotas:** POST ``.

### `backend/routes/transport.py`

listar_rotas/viagens(): catálogo e disponibilidade do transporte.

**Importações:** `datetime`, `fastapi`, `sqlalchemy`, `sqlalchemy.orm`, `database`, `models`, `schemas`, `schemas_transport`, `services.auth`, `services.transport`.

**Declarações principais:** `exigir_estudante()` (L25), `listar_rotas()` (L31), `consultar_viagens()` (L42), `consultar_posicao()` (L50), `consultar_grade()` (L77), `grade_somente_prefeitura()` (L93), `minhas_reservas()` (L101), `criar_reserva()` (L107), `excluir_reserva()` (L113), `sinalizar_chegada()` (L119), `sinalizar_embarque()` (L126).

**Rotas:** GET `/transportes/rotas`, GET `/transportes/viagens`, GET `/transportes/viagens/{viagem_id}/posicao`, GET `/alunos/me/grade`, PUT `/alunos/me/grade`, GET `/alunos/me/reservas`, POST `/alunos/me/reservas`, DELETE `/alunos/me/reservas/{reserva_id}`, POST `/alunos/me/reservas/{reserva_id}/chegada`, POST `/alunos/me/reservas/{reserva_id}/embarque`.

### `backend/schemas.py`

CadastroAluno: dados para matrícula acadêmica.

**Importações:** `datetime`, `pydantic`.

**Declarações principais:** `cpf_valido()` (L17), `CadastroAluno` (classe, L30), `CadastroFuncionario` (classe, L64), `UsuarioResposta` (classe, L97).

### `backend/schemas_transport.py`

RotaEntrada, OnibusEntrada e ViagemEntrada: administração de transporte.

**Importações:** `datetime`, `typing`, `pydantic`.

**Declarações principais:** `RotaEntrada` (classe, L9), `OnibusEntrada` (classe, L19), `ViagemEntrada` (classe, L24), `AtualizarViagem` (classe, L39), `GradeDiaTurno` (classe, L55), `GradeEntrada` (classe, L60), `ReservaEntrada` (classe, L71), `DecisaoExtra` (classe, L76), `AtualizarStatusViagem` (classe, L80), `LocalizacaoEntrada` (classe, L84), `ParadaEntrada` (classe, L89), `EmbarqueEntrada` (classe, L100).

### `backend/services/auth.py`

autenticar_usuario(): valida credenciais e produz o token JWT.

**Importações:** `os`, `datetime`, `bcrypt`, `jwt`, `fastapi`, `fastapi.security`, `sqlalchemy`, `sqlalchemy.orm`, `database`, `models`, `schemas`.

**Declarações principais:** `erro_autenticacao()` (L23), `gerar_hash_senha()` (L30), `autenticar_usuario()` (L35), `obter_usuario_atual()` (L64).

### `backend/services/documents.py`

validar_pdf(): confere tamanho e assinatura de PDF.

**Importações:** `fastapi`, `sqlalchemy`, `sqlalchemy.orm`, `database`, `models`.

**Declarações principais:** `validar_pdf()` (L15), `salvar_comprovante()` (L21), `consultar_comprovante()` (L38).

### `backend/services/permissions.py`

exigir_agente(): restringe operações da prefeitura a agentes aprovados.

**Importações:** `fastapi`, `schemas`, `services.auth`.

**Declarações principais:** `exigir_agente()` (L10), `exigir_aluno()` (L20), `exigir_supervisor()` (L29).

### `backend/services/review.py`

listar_alunos_pendentes(): consulta as solicitações abertas.

**Importações:** `fastapi`, `datetime`, `sqlalchemy`, `sqlalchemy.orm`, `database`, `models`, `schemas`.

**Declarações principais:** `listar_alunos_pendentes()` (L14), `analisar_cadastro()` (L23).

### `backend/services/students.py`

cadastrar_aluno(): cria conta pendente e salva bairro e matrícula acadêmica no PostgreSQL.

**Importações:** `fastapi`, `sqlalchemy.exc`, `sqlalchemy.orm`, `database`, `models`, `schemas`, `services.auth`.

**Declarações principais:** `cadastrar_aluno()` (L13).

### `backend/services/transport.py`

listar_viagens(): apresenta horários e vagas disponíveis.

**Importações:** `datetime`, `zoneinfo`, `fastapi`, `sqlalchemy`, `sqlalchemy.exc`, `sqlalchemy.orm`, `database`, `models`.

**Declarações principais:** `data_utc()` (L23), `validar_prazo()` (L29), `ocupacao()` (L34), `apresentar_viagem()` (L40), `apresentar_viagens()` (L77), `listar_viagens()` (L115), `reservar_vaga()` (L130), `cancelar_reserva()` (L182), `consultar_reservas()` (L208), `sinalizar_etapa()` (L238).

### `backend/tests/conftest.py`

banco_teste: isola cada cenário em SQLite local, sem acessar Supabase.

**Importações:** `os`, `sys`, `pathlib`, `pytest`, `sqlalchemy`, `sqlalchemy.orm`, `sqlalchemy.pool`, `models`, `services.transport`.

**Declarações principais:** `banco()` (L20).

### `backend/tests/test_cancelamentos_1_6.py`

"""Regressão v1.6: cancelamento do estudante, histórico e vagas.

**Importações:** `datetime`, `pytest`, `fastapi`, `sqlalchemy`, `sqlalchemy.orm`, `models`, `services.transport`, `test_regras_transporte`.

**Declarações principais:** `test_cancelamento_persiste_e_libera_lotacao()` (L23), `test_reagendar_apos_cancelamento_mantem_duas_linhas_historicas()` (L36), `test_cancelamento_repetido_e_presenca_na_reserva_cancelada()` (L50), `test_viagem_cancelada_nao_permite_sinalizar_presenca()` (L62), `test_indice_unico_parcial_impede_duas_reservas_ativas()` (L73).

### `backend/tests/test_integracao_api.py`

Integração: exercita rotas reais FastAPI com SQLite isolado.

**Importações:** `datetime`, `pytest`, `fastapi.testclient`, `sqlalchemy.orm`, `main`, `models`, `schemas`, `services.auth`, `routes.driver`, `routes.extras`, `routes.management`, `routes.transport`, `routes.stops`, `routes.schedules`, `routes.city`, `services.documents`, `services.review`, `services.students`, `services.transport`, `routes.operations`.

**Declarações principais:** `api()` (L29), `test_integracao_01_catalogo_rotas()` (L64), `test_integracao_02_consulta_viagens()` (L70), `test_integracao_03_alterar_grade()` (L77), `test_integracao_04_reservar_e_consultar()` (L91), `test_integracao_05_cancelar_reserva()` (L104), `test_integracao_06_cadastro_rota_prefeitura()` (L119), `test_integracao_07_listagem_passageiros_motorista()` (L128), `test_integracao_08_controle_de_acesso()` (L141), `test_integracao_09_excecao_documental()` (L151), `test_integracao_10_supervisor_restrito()` (L164), `test_integracao_11_criar_motorista()` (L172), `test_integracao_12_cadastrar_agente_com_supervisor()` (L184), `test_integracao_13_cadastrar_onibus()` (L195), `test_integracao_14_criar_viagem()` (L203), `test_integracao_15_editar_rota()` (L221), `test_integracao_16_editar_onibus()` (L230), `test_integracao_17_indicadores()` (L239), `test_integracao_18_motorista_iniciar_e_finalizar()` (L247), `test_integracao_19_enviar_e_aprovar_comprovante()` (L261), `test_integracao_20_limite_pdf_invalido()` (L276), `test_integracao_21_supervisor_promocao()` (L283), `test_integracao_22_login_jwt_real()` (L296), `test_integracao_23_senha_errada()` (L307), `test_integracao_24_jwt_invalido()` (L313), `test_integracao_17_listagem_historica_somente_agentes()` (L320), `test_integracao_1_6_cancelamento_preserva_historico_e_reabre_vaga()` (L331).

### `backend/tests/test_jornada_1_3.py`

"""Jornada 1.3: grade municipal, ponto de coleta e etapas de embarque.

**Importações:** `datetime`, `sqlalchemy.orm`, `models`, `services.transport`, `test_integracao_api`, `routes.management`, `pytest`, `sqlalchemy.exc`.

**Declarações principais:** `grade_e_reserva()` (L14), `test_01_aluno_nao_altera_grade()` (L30), `test_02_motorista_nao_altera_grade()` (L37), `test_03_agente_define_dois_turnos_mesmo_dia()` (L46), `test_04_grade_rejeita_duplicidade()` (L58), `test_05_reserva_sem_ponto_recusada()` (L67), `test_06_reserva_sem_grade_bloqueada()` (L73), `test_07_reserva_com_turno_errado_bloqueada()` (L79), `test_08_ponto_outra_rota_rejeitado()` (L91), `test_09_reserva_registra_ponto_para_aluno_e_motorista()` (L109), `test_10_chegada_antecipada_bloqueada()` (L119), `test_11_fluxo_completo_sinalizacao_embarque_e_conclusao()` (L125), `test_12_parada_com_reserva_nao_pode_ser_excluida()` (L162), `test_13_renomear_ponto_mantem_a_reserva()` (L170), `test_14_um_percurso_por_rota_dia_turno()` (L180).

### `backend/tests/test_operacao_1_4.py`

"""Regressão M3 1.4.0: execução em SQLite isolado, sem Render/Supabase.

**Importações:** `datetime`, `zoneinfo`, `pytest`, `fastapi`, `sqlalchemy`, `sqlalchemy.orm`, `models`, `routes`, `routes.accounts`, `routes.notices`, `routes.operations`, `schemas`, `services.auth`, `fastapi.testclient`, `routes.auth`, `routes.management`, `routes.city`, `services.transport`, `services.review`, `main`.

**Declarações principais:** `contexto()` (L28), `recorrencia()` (L55), `obter_primeira()` (L63), `test_recorrencia_cria_apenas_dias_e_turnos_escolhidos()` (L68), `test_recorrencia_nao_cria_metade_quando_ha_conflito()` (L76), `test_recorrencia_rejeita_passado()` (L86), `test_cancelamento_preserva_reserva_e_cria_avisos()` (L95), `test_cancelamento_avisos_so_para_afetados()` (L112), `test_aviso_grupo_e_leitura_individual()` (L120), `test_aviso_privado_e_impedimento_de_leitura()` (L129), `test_funcionario_inativacao_invalida_token()` (L137), `test_motorista_com_viagem_nao_pode_ser_inativado()` (L146), `test_agente_comum_nao_edita_outro_agente()` (L154), `test_supervisor_nao_inativa_a_propria_conta()` (L161), `test_relatorio_agrega_viagem_cancelada()` (L168), `test_recuperacao_codigo_unico_e_renova_credenciais()` (L176), `test_recuperacao_funcionario_exige_supervisor()` (L188), `test_troca_senha_autenticada()` (L194), `test_cancelada_pode_ser_substituida_mantendo_historico()` (L201), `cliente_api()` (L217), `test_http_recorrencia_requer_agente()` (L241), `test_http_avisos_e_relatorios()` (L251), `test_http_troca_senha_e_revogacao_de_token()` (L265).

### `backend/tests/test_presencas_1_5.py`

"""Retificações administrativas: isolamento SQLite, auditoria e autorização.

**Importações:** `datetime`, `pytest`, `fastapi`, `sqlalchemy`, `sqlalchemy.orm`, `models`, `routes`, `routes.attendance`, `schemas`, `services.permissions`, `pydantic`, `fastapi.testclient`, `main`, `services.auth`.

**Declarações principais:** `contexto_presencas()` (L22), `corrigir()` (L49), `test_listagem_mostra_presenca_sem_cpf()` (L55), `test_corrige_falta_preserva_auditoria_e_notifica()` (L62), `test_idempotencia_recusa_duplicata()` (L78), `test_corrige_para_falta_com_historico_bidirecional()` (L88), `test_nao_permite_retificar_viagem_aberta_ou_cancelada()` (L100), `test_nao_permite_reserva_de_outra_viagem()` (L109), `test_apenas_supervisor_tem_permissao()` (L117), `test_justificativa_minima()` (L124), `test_http_presencas_e_correcao_exigem_token_supervisor()` (L130).

### `backend/tests/test_regras_transporte.py`

Testa regras reais de reserva, lotação, horário, perfil e exceções.

**Importações:** `datetime`, `pytest`, `fastapi`, `sqlalchemy.orm`, `models`, `schemas_transport`, `services.transport`, `schemas`.

**Declarações principais:** `semear()` (L16), `erro_codigo()` (L47), `test_prazo_exatamente_12_horas()` (L53), `test_prazo_menor_que_12_horas()` (L58), `test_prazo_com_fuso_igual()` (L63), `test_reserva_bem_sucedida()` (L68), `test_reserva_duplicada_bloqueada()` (L75), `test_aluno_pendente_bloqueado()` (L81), `test_fora_da_grade_bloqueado()` (L86), `test_excecao_aprovada_autoriza()` (L91), `test_excecao_pendente_nao_autoriza()` (L100), `test_lotacao_maxima()` (L109), `test_cancelamento_libera_vaga()` (L115), `test_terceiro_nao_cancela()` (L122), `test_viagem_iniciada_nao_reserva()` (L128), `test_viagem_em_menos_de_12_horas()` (L133), `test_viagem_inexistente()` (L138), `test_motorista_nao_reserva()` (L142), `test_lista_viagens_reflete_ocupacao()` (L147), `test_grade_rejeita_dia_oito()` (L155), `test_grade_rejeita_dia_repetido()` (L160), `test_viagem_rejeita_data_sem_fuso()` (L165), `test_data_utc_converte_deslocamento()` (L171), `test_cpf_rejeita_numeros_repetidos()` (L176), `test_cpf_valido_digitos_verificadores()` (L181).

### `backend/tests/test_release_1_0.py`

"""Regressões da versão 1.0: cancelamento e índices únicos de viagens."""

**Importações:** `datetime`, `pathlib`, `pytest`, `sqlalchemy.exc`, `sqlalchemy.orm`, `models`, `services.students`, `schemas`, `sqlalchemy`, `fastapi`.

**Declarações principais:** `test_release_corrige_indice_legado_de_viagens()` (L13), `test_viagem_cancelada_permite_substituta_sem_duplicidade_ativa()` (L24), `test_cadastro_aluno_grava_matricula_academica_em_banco_isolado()` (L55), `test_cadastro_aluno_impede_email_cpf_e_matricula_repetidos()` (L77).

### `backend/tests/test_rotas_embarque.py`

Testes de integração: paradas e confirmação de embarque usando SQLite.

**Importações:** `datetime`, `sqlalchemy.orm`, `models`, `services.transport`, `test_integracao_api`.

**Declarações principais:** `test_paradas_crud_e_permissoes()` (L11), `test_motorista_confirma_embarque_e_controle_de_acesso()` (L29).

### `backend/usuarios.py`

Compatibilidade: mantém import legado do cadastro de alunos.

**Importações:** `routes.students`.

**Declarações principais:** Sem funções/classes públicas no nível do módulo..

## Arquivos TypeScript/TSX — imports e funções

### `App.tsx`

App: alterna entre login, cadastro e perfil autenticado.

**Importações:** `react`, `react-native`, `./src/mobile/components/SegurancaConta`, `./src/mobile/styles/design`, `./src/mobile/hooks/useAuth`, `./src/mobile/screens/LoginScreen`, `./src/mobile/screens/ProfileScreen`, `./Cadastro`, `./src/mobile/screens/AlunoDashboard`, `./src/mobile/screens/MotoristaDashboard`.

**Funções/classes:** `App`.

### `Cadastro.tsx`

Cadastro: mantém a entrada pública da tela de cadastro.

**Importações:** Nenhuma importação declarada..

**Funções/classes:** Componente declarativo, tipos e/ou constantes..

### `config.ts`

API_URL: endereço público HTTPS do backend no Render.

**Importações:** Nenhuma importação declarada..

**Funções/classes:** Componente declarativo, tipos e/ou constantes..

### `index.ts`

index: registra o componente raiz do aplicativo Expo.

**Importações:** `expo`, `./App`.

**Funções/classes:** Componente declarativo, tipos e/ou constantes..

### `prefeitura-web/src/App.tsx`

App: controla a navegação e conecta as páginas à lógica administrativa.

**Importações:** `./components/Cabecalho`, `./components/ComprovanteModal`, `./hooks/usePrefeitura`, `./pages/LoginPage`, `./pages/DashboardPage`, `./pages/EstudantesPage`, `./pages/GestaoPage`, `./pages/OperacaoPage`, `./pages/AvisosPage`, `./pages/RelatoriosPage`, `./pages/PresencasPage`, `./pages/ContaPage`, `./styles/App.css`.

**Funções/classes:** `App`.

### `prefeitura-web/src/components/AlunoCard.tsx`

AlunoCard: apresenta dados acadêmicos e ações de análise do cadastro.

**Importações:** `../types/usuario`.

**Funções/classes:** `AlunoCard`.

### `prefeitura-web/src/components/Cabecalho.tsx`

Cabecalho: exibe a identidade do projeto e permite encerrar a sessão.

**Importações:** `../types/usuario`.

**Funções/classes:** `Cabecalho`.

### `prefeitura-web/src/components/ComprovanteModal.tsx`

ComprovanteModal: visualiza o PDF temporário sem armazenar o JWT na URL.

**Importações:** `react`, `../types/usuario`.

**Funções/classes:** `ComprovanteModal`.

### `prefeitura-web/src/components/GradeEditor.tsx`

GradeEditor: a Prefeitura configura dias e turnos de transporte de um aluno.

**Importações:** `react`, `../services/gestaoService`, `../services/api`, `../types/usuario`.

**Funções/classes:** `GradeEditor`.

### `prefeitura-web/src/components/ParadasEditor.tsx`

ParadasEditor: cadastro, edição e exclusão de paradas intermediárias por rota.

**Importações:** `react`, `react`, `../services/gestaoService`, `../services/api`.

**Funções/classes:** `ParadasEditor`.

### `prefeitura-web/src/hooks/usePrefeitura.ts`

usePrefeitura(): centraliza autenticação e ações administrativas.

**Importações:** `react`, `../types/usuario`, `../services/authService`, `../services/estudantesService`, `../services/api`.

**Funções/classes:** `usePrefeitura`.

### `prefeitura-web/src/main.tsx`

main: inicializa a aplicação React no elemento root.

**Importações:** `react`, `react-dom/client`, `./App`, `./styles/index.css`.

**Funções/classes:** Componente declarativo, tipos e/ou constantes..

### `prefeitura-web/src/pages/AvisosPage.tsx`

AvisosPage: a prefeitura publica mensagens sem serviço de push.

**Importações:** `react`, `react`, `../services/gestaoService`, `../services/api`.

**Funções/classes:** `AvisosPage`.

### `prefeitura-web/src/pages/ContaPage.tsx`

ContaPage: troca senha de agente e gera códigos de recuperação autorizados.

**Importações:** `react`, `react`, `../services/gestaoService`, `../services/api`.

**Funções/classes:** `ContaPage`.

### `prefeitura-web/src/pages/DashboardPage.tsx`

DashboardPage: oferece acesso às operações municipais do transporte.

**Importações:** `react`, `../types/usuario`, `../services/gestaoService`.

**Funções/classes:** `DashboardPage`.

### `prefeitura-web/src/pages/EstudantesPage.tsx`

EstudantesPage: aprova cadastros e consulta o histórico por status.

**Importações:** `react`, `../hooks/usePrefeitura`, `../types/usuario`, `../components/AlunoCard`, `../components/GradeEditor`, `../services/estudantesService`, `../services/api`.

**Funções/classes:** `EstudantesPage`.

### `prefeitura-web/src/pages/GestaoPage.tsx`

GestaoPage: oferece formulários de motoristas, agentes, rotas, ônibus e viagens.

**Importações:** `react`, `react`, `../services/gestaoService`, `../services/api`, `../components/ParadasEditor`, `../types/usuario`.

**Funções/classes:** `funcionariosPagina`, `DataHora`, `GestaoPage`.

### `prefeitura-web/src/pages/LoginPage.tsx`

LoginPage: formulário visual para autenticação de agentes aprovados.

**Importações:** `react`, `react`, `../services/api`.

**Funções/classes:** `LoginPage`.

### `prefeitura-web/src/pages/OperacaoPage.tsx`

OperacaoPage: programa partidas recorrentes e cancela viagens agendadas.

**Importações:** `react`, `react`, `../services/gestaoService`, `../services/api`.

**Funções/classes:** `hoje`, `OperacaoPage`.

### `prefeitura-web/src/pages/PresencasPage.tsx`

PresencasPage: consulta e retifica presença após o encerramento da viagem.

**Importações:** `react`, `../services/api`, `../services/gestaoService`.

**Funções/classes:** `nomeStatus`, `PresencasPage`.

### `prefeitura-web/src/pages/RelatoriosPage.tsx`

RelatoriosPage: mostra ocupação, faltas e cancelamentos voluntários sem CPFs.

**Importações:** `react`, `../services/gestaoService`, `../services/api`, `../services/exportarRelatorio`.

**Funções/classes:** `hoje`, `RelatoriosPage`.

### `prefeitura-web/src/services/api.ts`

API_URL: endereço HTTPS do backend.

**Importações:** Nenhuma importação declarada..

**Funções/classes:** `requisitar`, `descricaoErro`, `detalheHttp`.

### `prefeitura-web/src/services/authService.ts`

autenticarAgente(): valida credenciais e perfil administrativo.

**Importações:** `../types/usuario`, `./api`.

**Funções/classes:** `autenticarAgente`.

### `prefeitura-web/src/services/estudantesService.ts`

listarPendentes(): consulta estudantes aguardando análise.

**Importações:** `../types/usuario`, `./api`.

**Funções/classes:** `autenticar`, `listarPendentes`, `obterComprovante`, `decidirCadastro`, `listarPorStatus`.

### `prefeitura-web/src/services/exportarRelatorio.ts`

exportarRelatorioCSV(): exporta indicadores inclusive cancelamentos de alunos, sem CPFs.

**Importações:** Nenhuma importação declarada..

**Funções/classes:** `celulaCSV`, `exportarRelatorioCSV`.

### `prefeitura-web/src/services/gestaoService.ts`

apiGestao(): centraliza consultas e alterações administrativas autenticadas.

**Importações:** `./api`.

**Funções/classes:** `apiGestao`, `abrirPdf`.

### `prefeitura-web/src/types/usuario.ts`

Usuario: dados públicos do usuário retornados pela API.

**Importações:** Nenhuma importação declarada..

**Funções/classes:** Componente declarativo, tipos e/ou constantes..

### `prefeitura-web/src/vite-env.d.ts`

/ <reference types="vite/client" />

**Importações:** Nenhuma importação declarada..

**Funções/classes:** Componente declarativo, tipos e/ou constantes..

### `src/mobile/components/Avisos.tsx`

Avisos: lista mensagens internas e permite marcar a leitura.

**Importações:** `react`, `react-native`, `./Interface`, `../services/avisosService`, `../styles/design`.

**Funções/classes:** `Avisos`.

### `src/mobile/components/Botao.tsx`

Botao: ação primária ou secundária reutilizável com estados de toque.

**Importações:** `react-native`, `../styles/estilos`.

**Funções/classes:** `Botao`.

### `src/mobile/components/CalendarioMensal.tsx`

CalendarioMensal: calendário de 42 células inspirado no protótipo Figma.

**Importações:** `react`, `react-native`, `../styles/design`.

**Funções/classes:** `toISO`, `CalendarioMensal`.

### `src/mobile/components/Campo.tsx`

Campo: rótulo e entrada de texto padronizados.

**Importações:** `react-native`, `react-native`, `../styles/estilos`, `../styles/theme`.

**Funções/classes:** `Campo`.

### `src/mobile/components/Interface.tsx`

Interface: componentes visuais reutilizáveis dos perfis aluno e motorista.

**Importações:** `react`, `react-native`, `../styles/design`.

**Funções/classes:** `Cabecalho`, `BotaoAcao`, `Etiqueta`, `Cartao`, `MedidorVagas`, `Vazio`, `NavegacaoAluno`.

### `src/mobile/components/Itinerario.tsx`

Itinerario: linha visual de paradas, semelhante ao wireframe de percurso.

**Importações:** `react-native`, `../styles/design`, `../types/transporte`.

**Funções/classes:** `Itinerario`.

### `src/mobile/components/Marca.tsx`

Marca: exibe a identidade visual do OUninibusvali.

**Importações:** `react-native`, `../styles/estilos`.

**Funções/classes:** `Marca`.

### `src/mobile/components/ProgressoViagem.tsx`

ProgressoViagem: exibe etapas operacionais; não calcula posição GPS nem ETA.

**Importações:** `react-native`, `../types/transporte`, `../styles/design`.

**Funções/classes:** `ProgressoViagem`.

### `src/mobile/components/SegurancaConta.tsx`

SegurancaConta: troca autenticada da senha sem expor JWT em logs.

**Importações:** `react`, `react-native`, `./Interface`, `../services/senhaService`, `../styles/design`.

**Funções/classes:** `SegurancaConta`.

### `src/mobile/components/ViagemCard.tsx`

ViagemCard: exibe ofertas, reservas ativas e cancelamentos no mesmo layout.

**Importações:** `react-native`, `../types/transporte`, `../styles/design`, `./Interface`, `../utils/dataMunicipal`.

**Funções/classes:** `dataViagem`, `ViagemCard`.

### `src/mobile/hooks/useAlunoTransporte.ts`

useAlunoTransporte: administra viagens, reservas, grade e exceções sem UI.

**Importações:** `react`, `react-native`, `../services/transporteService`, `../types/transporte`.

**Funções/classes:** `useAlunoTransporte`.

### `src/mobile/hooks/useAuth.ts`

useAuth(): login, restauração de token e logout seguro.

**Importações:** `react`, `react-native`, `../services/authService`, `../services/sessaoSegura`, `../types/usuario`.

**Funções/classes:** `useAuth`.

### `src/mobile/hooks/useCadastro.ts`

useCadastro: controla formulário, reenvio, seleção e envio de PDF.

**Importações:** `react`, `react-native`, `../services/authService`, `../services/alunoService`, `../services/pdfService`, `../services/pdfService`, `../utils/validacao`.

**Funções/classes:** `useCadastro`.

### `src/mobile/screens/aluno/CalendarSection.tsx`

CalendarSection: agenda mensal do protótipo UX e reservas por data.

**Importações:** `react-native`, `../../components/CalendarioMensal`, `../../components/ViagemCard`, `../../components/Interface`, `../../styles/design`, `../../types/transporte`, `../../utils/dataMunicipal`.

**Funções/classes:** `CalendarSection`.

### `src/mobile/screens/aluno/HomeSection.tsx`

HomeSection: cartão de próxima viagem e resumos da área do aluno.

**Importações:** `react-native`, `../../styles/design`, `../../components/Interface`, `../../components/ViagemCard`, `../../types/transporte`, `../../utils/dataMunicipal`.

**Funções/classes:** `HomeSection`.

### `src/mobile/screens/aluno/ProfileSection.tsx`

ProfileSection: dados do estudante, renovação do PDF e grade municipal somente leitura.

**Importações:** `react`, `react-native`, `../../components/Interface`, `../../services/pdfService`, `../../services/alunoService`, `../../styles/design`, `../../components/SegurancaConta`, `../../types/usuario`, `../../types/transporte`.

**Funções/classes:** `ProfileSection`.

### `src/mobile/screens/aluno/ReservaModal.tsx`

ReservaModal: seleciona um ponto de coleta municipal antes de criar a reserva.

**Importações:** `react`, `react-native`, `../../components/Interface`, `../../services/transporteService`, `../../types/transporte`, `../../styles/design`.

**Funções/classes:** `ReservaModal`.

### `src/mobile/screens/aluno/ReservationsSection.tsx`

ReservationsSection: separa vagas ativas do histórico, incluindo cancelamentos do aluno.

**Importações:** `react-native`, `../../components/Interface`, `../../components/Interface`, `../../components/ProgressoViagem`, `../../components/ViagemCard`, `../../styles/design`, `../../types/transporte`.

**Funções/classes:** `ReservationsSection`.

### `src/mobile/screens/aluno/RouteSection.tsx`

RouteSection: acompanhamento por etapas e ponto de coleta, sem mapa geográfico.

**Importações:** `react`, `react-native`, `../../components/Interface`, `../../components/ProgressoViagem`, `../../components/Itinerario`, `../../services/transporteService`, `../../styles/design`, `../../types/transporte`.

**Funções/classes:** `RouteSection`.

### `src/mobile/screens/AlunoDashboard.tsx`

AlunoDashboard: orquestra as áreas Início, Calendário, Reservas, Percurso e Perfil.

**Importações:** `react`, `react-native`, `expo-status-bar`, `../components/Avisos`, `../components/Interface`, `../components/CalendarioMensal`, `../utils/dataMunicipal`, `../hooks/useAlunoTransporte`, `../services/pdfService`, `../styles/design`, `./aluno/HomeSection`, `./aluno/CalendarSection`, `./aluno/ReservationsSection`, `./aluno/RouteSection`, `./aluno/ProfileSection`, `./aluno/ReservaModal`, `../types/transporte`, `../types/usuario`.

**Funções/classes:** `AlunoDashboard`.

### `src/mobile/screens/CadastroScreen.tsx`

CadastroScreen: jornada em duas etapas do protótipo (dados e comprovação).

**Importações:** `react`, `react-native`, `../components/Botao`, `../components/Campo`, `../hooks/useCadastro`, `../utils/validacao`, `../styles/estilos`, `../styles/design`.

**Funções/classes:** `CadastroScreen`.

### `src/mobile/screens/LoginScreen.tsx`

LoginScreen: autenticação visual de estudante ou motorista no padrão Figma.

**Importações:** `react`, `react-native`, `expo-status-bar`, `../components/Marca`, `../components/Botao`, `../components/Campo`, `../styles/estilos`, `../styles/design`, `../services/senhaService`, `react-native`.

**Funções/classes:** `LoginScreen`.

### `src/mobile/screens/MotoristaDashboard.tsx`

MotoristaDashboard: controle do percurso e lista de embarque por veículo.

**Importações:** `react`, `react-native`, `expo-status-bar`, `../components/Avisos`, `../components/SegurancaConta`, `../components/Interface`, `../components/Itinerario`, `../components/ViagemCard`, `../services/transporteService`, `../types/transporte`, `../types/usuario`, `../styles/design`.

**Funções/classes:** `MotoristaDashboard`.

### `src/mobile/screens/ProfileScreen.tsx`

ProfileScreen: apresenta perfil e situação do cadastro na prefeitura.

**Importações:** `react-native`, `expo-status-bar`, `../components/Marca`, `../components/Botao`, `../styles/estilos`, `../components/SegurancaConta`, `../types/usuario`.

**Funções/classes:** `ProfileScreen`.

### `src/mobile/services/alunoService.ts`

cadastrarAluno: registra estudante com matrícula acadêmica.

**Importações:** `./api`.

**Funções/classes:** `cadastrarAluno`, `enviarComprovante`.

### `src/mobile/services/api.ts`

requisitar: executa chamadas HTTPS com limite de tempo.

**Importações:** `expo/fetch`, `../../../config`.

**Funções/classes:** `requisitar`, `mensagemErro`.

### `src/mobile/services/authService.ts`

autenticar: faz login e valida o formato da resposta.

**Importações:** `./api`, `../types/usuario`.

**Funções/classes:** `autenticar`, `consultarUsuario`.

### `src/mobile/services/avisosService.ts`

listarAvisos(): consulta mensagens privadas e gerais com JWT.

**Importações:** `./api`.

**Funções/classes:** `listarAvisos`, `lerAviso`.

### `src/mobile/services/pdfService.ts`

selecionarArquivoPdf: escolhe, valida e lê o comprovante local.

**Importações:** `expo-file-system`.

**Funções/classes:** `selecionarArquivoPdf`.

### `src/mobile/services/senhaService.ts`

alterarSenha(): atualiza mediante senha atual e invalida as sessões anteriores.

**Importações:** `./api`.

**Funções/classes:** `executar`, `alterarSenha`, `recuperarSenha`.

### `src/mobile/services/sessaoSegura.ts`

guardarToken(): salva o JWT criptografado usando SecureStore da Expo.

**Importações:** `expo-secure-store`.

**Funções/classes:** `guardarToken`, `recuperarToken`, `apagarToken`.

### `src/mobile/services/transporteService.ts`

consultarViagens(): exibe horários e vagas livres.

**Importações:** `./api`, `../types/transporte`.

**Funções/classes:** `json`, `consultarViagens`, `consultarGrade`, `consultarReservas`, `reservar`, `cancelar`, `consultarExcecoes`, `enviarExcecao`, `consultarPosicao`, `minhasViagensMotorista`, `listarPassageiros`, `mudarStatusViagem`, `enviarPosicao`, `consultarParadas`, `registrarEmbarque`, `sinalizarChegada`, `sinalizarEmbarque`.

### `src/mobile/styles/design.ts`

Design: identidade do Figma/relatório UX (preto, amarelo, verde e vermelho).

**Importações:** `react-native`.

**Funções/classes:** Componente declarativo, tipos e/ou constantes..

### `src/mobile/styles/estilos.ts`

estilos: aparência compartilhada das telas mobile.

**Importações:** `react-native`, `./theme`.

**Funções/classes:** Componente declarativo, tipos e/ou constantes..

### `src/mobile/styles/theme.ts`

cores: identidade visual escura e amarela do aplicativo mobile.

**Importações:** Nenhuma importação declarada..

**Funções/classes:** Componente declarativo, tipos e/ou constantes..

### `src/mobile/types/transporte.ts`

Viagem, Reserva e SolicitacaoExtra: contratos da API de transporte.

**Importações:** Nenhuma importação declarada..

**Funções/classes:** Componente declarativo, tipos e/ou constantes..

### `src/mobile/types/usuario.ts`

Usuario: tipo público de usuário retornado pela API.

**Importações:** Nenhuma importação declarada..

**Funções/classes:** `usuarioValido`, `sessaoValida`.

### `src/mobile/utils/dataMunicipal.ts`

dataMunicipal(): converte um instante ISO para a data civil de Santa Catarina.

**Importações:** Nenhuma importação declarada..

**Funções/classes:** `dataMunicipal`, `diaSemanaMunicipal`, `horaMunicipal`.

### `src/mobile/utils/validacao.ts`

validarCadastro: verifica os campos antes de chamar a API.

**Importações:** Nenhuma importação declarada..

**Funções/classes:** `cpfValido`, `validarCadastro`.

## Convenções dos comentários

- No começo do arquivo: **função do módulo**, seguida da **origem dos imports**.
- Acima das operações com regra relevante: `nomeDaFuncao(): efeito e condição principal`.
- Nas rotas FastAPI: o decorador (`@router.post`, `@router.patch` etc.) informa método e URL; a dependência `Depends` indica a política de acesso.
- Nos hooks mobile: ações de UI e estado; nos `services`: comunicação HTTP, nunca acesso direto ao PostgreSQL.
- Dados sensíveis (senhas, JWTs, códigos e PDFs) não devem ser registrados em comentários ou logs.

**Observação:** imports internos são relativos ao diretório do arquivo; imports como `react`, `fastapi`, `sqlalchemy` e `expo-*` são bibliotecas instaladas nas dependências.
