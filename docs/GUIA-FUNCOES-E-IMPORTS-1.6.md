# OUninibusvali — Guia de código e importações v1.6.0

## Convenção de comentários

O início de cada arquivo identifica responsabilidades e importações importantes. Nas regras alteradas, as docstrings descrevem *por que* o bloqueio ou a transação existe, evitando comentários que apenas repetem o código.

### Caminho completo de uma reserva

1. **Interface** `src/mobile/screens/aluno/CalendarSection.tsx` e `ReservaModal.tsx` mostram horários e pontos de coleta; não acessam diretamente o banco.
2. **Hook** `src/mobile/hooks/useAlunoTransporte.ts` mantém o estado das viagens e invoca os serviços.
3. **Serviço HTTP** `src/mobile/services/transporteService.ts` utiliza `src/mobile/services/api.ts` e chama `POST /alunos/me/reservas`.
4. **Rota FastAPI** `backend/routes/transport.py` importa `obter_usuario_atual` de `services.auth` e `reservar_vaga` de `services.transport`.
5. **Regra SQLAlchemy** `backend/services/transport.py:reservar_vaga()` bloqueia a viagem para serializar reservas concorrentes. Valida o estudante, a grade, o ponto, as 12 horas e a lotação.
6. **Entidades** `backend/models.py:Reserva` e `Viagem` definem os dados e o índice único parcial no PostgreSQL.

### Caminho completo do cancelamento voluntário

1. **Interface** `src/mobile/screens/aluno/ReservationsSection.tsx`: pergunta confirmação e passa o ID da reserva.
2. **Hook** `useAlunoTransporte.cancelar()` invoca `transporteService.cancelar()`.
3. **API** `DELETE /alunos/me/reservas/{reserva_id}` em `routes/transport.py` exige JWT.
4. **Regra** `services.transport.cancelar_reserva()` bloqueia a viagem, mantém a linha e preenche `cancelada_em`.
5. **Consultas** `services.transport.ocupacao()`, `apresentar_viagens()` e `reservar_vaga()` desconsideram as reservas canceladas.
6. **Consulta histórica** `services.transport.consultar_reservas()` mantém **todas** as reservas, com `cancelada_em` quando apropriado.
7. **Motorista** `routes.driver.passageiros()` não mostra pessoas que desistiram da viagem; `alterar_status()` não marca falta para elas.
8. **Prefeitura** `routes.operations.relatorio_operacao()` retorna `reservas` (ativas), `cancelamentos_alunos` e `canceladas` (viagens canceladas pela prefeitura) como medidas distintas.
9. **Relatório WEB** `prefeitura-web/src/pages/RelatoriosPage.tsx` e `services/exportarRelatorio.ts` exibem/exportam essas medidas sem CPF.

### Imports relevantes

| Módulo | Importado de | Motivo |
|---|---|---|
| `Session`, `select`, `func` | `sqlalchemy.orm`, `sqlalchemy` | consultas, transações e contagens |
| `HTTPException`, `Depends` | `fastapi` | regras de HTTP e autenticação |
| `Usuario`, `Reserva`, `Viagem`, `ParadaRota` | `backend/models.py` | entidades persistidas no PostgreSQL |
| `engine` | `backend/database.py` | conexão do SQLAlchemy configurada por `DATABASE_URL` |
| `obter_usuario_atual` | `backend/services/auth.py` | identificação do usuário pelo JWT |
| `BotaoAcao`, `Etiqueta` | `src/mobile/components/Interface.tsx` | elementos visuais reutilizáveis |
| `ViagemCard` | `src/mobile/components/ViagemCard.tsx` | apresenta viagem e estado de cancelamento |
| `Reserva`, `Viagem` | `src/mobile/types/transporte.ts` | contratos TypeScript |
| `apiGestao` | `prefeitura-web/src/services/gestaoService.ts` | chamadas HTTP autenticadas no painel |
| `exportarRelatorioCSV` | `prefeitura-web/src/services/exportarRelatorio.ts` | gerar arquivo CSV no navegador |

### Por que o índice parcial é importante?

O banco garante que cada aluno só pode possuir **uma reserva ativa** para uma viagem. Após o cancelamento, a linha antiga permanece, mas deixa de participar da restrição. É possível fazer outra reserva sem apagar a anterior. O arquivo `backend/migracoes_m3_1_6.sql` substitui a antiga unicidade de todas as reservas pelo índice único parcial `uq_reserva_aluno_viagem_ativa`.

### Banco e segurança

Nenhuma senha, chave JWT ou URL de conexão de banco deve estar em arquivos fonte versionados. Execute migrações com backup. Como as alterações afetam capacidade, passageiros e relatórios, valide essas três áreas **depois** do deploy, com dados fictícios.
