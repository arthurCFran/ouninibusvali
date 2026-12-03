# Guia de código — OUninibusvali M3 v1.5.0

Este guia complementa `GUIA-FUNCOES-E-IMPORTS-1.4.md`.

## Backend: correção administrativa de faltas e embarques

**`backend/models.py`**

- `CorrecaoPresenca` (classe SQLAlchemy): guarda reserva, agente responsável, status anterior, status novo, justificativa e horário. É uma trilha de auditoria; registros antigos não são sobrescritos.
- Imports: `DeclarativeBase`, `Mapped`, `mapped_column` vêm de **`sqlalchemy.orm`**; `CheckConstraint`, `ForeignKey` e `DateTime` vêm de **`sqlalchemy`**.

**`backend/routes/attendance.py`**

- `listar_presencas(viagem_id, agente)`: retorna passageiros de uma viagem (nome e matrícula acadêmica) e status `embarcou`, `faltou` ou `sem_registro`. Não retorna CPF.
- `corrigir_presenca(viagem_id, reserva_id, dados, agente)`: confere se a viagem foi concluída, bloqueia status repetido, altera a reserva, grava `CorrecaoPresenca` e envia aviso privado ao estudante, numa mesma transação.
- `listar_correcoes(viagem_id, agente)`: expõe o histórico com responsável e justificativa, apenas a supervisores.
- `status_reserva(reserva)`: converte campos de embarque/falta em um estado textual.
- `CorrecaoPresencaEntrada`: Pydantic valida enum de status e motivo de 10–300 caracteres.
- Imports: `APIRouter`, `Depends`, `HTTPException` vêm de **`fastapi`**; `BaseModel`, `Field` de **`pydantic`**; `Session` e `select` de **SQLAlchemy**; `Aviso`, `Reserva`, `Usuario`, `Viagem`, `CorrecaoPresenca` de **`models`**; `exigir_agente` e `exigir_supervisor` de **`services.permissions`**.
- Regras: `GET /prefeitura/viagens/{id}/presencas` aceita agentes aprovados. `PATCH /prefeitura/viagens/{id}/presencas/{reserva_id}` e `GET /prefeitura/viagens/{id}/correcoes` exigem supervisor. Segurança é validada **no servidor**, não apenas por botões ocultos.

**`backend/main.py`**

- `attendance_router` vem de **`routes.attendance`** e é registrado em `app.include_router(...)`.

**`backend/migracoes_m3_1_5.sql`**

- Cria a tabela `correcoes_presenca`, índices e constraints; não exclui registros existentes. Depende da migração 1.4 já aplicada.

## Painel WEB: interface desacoplada da API

**`prefeitura-web/src/pages/PresencasPage.tsx`**

- `carregarPresencas(id)`: lista reservas e correções da viagem selecionada.
- `corrigir(reserva, status)`: pede confirmação do operador e chama o PATCH autenticado.
- `nomeStatus(status)`: traduz estados técnicos para apresentação.
- Imports: `useEffect`, `useState`, `useCallback` de **React**; `apiGestao` e `Viagem` de **`../services/gestaoService`**; `descricaoErro` de **`../services/api`**.
- A página não escreve SQL. A decisão de permissão continua na API.

**`prefeitura-web/src/services/exportarRelatorio.ts`**

- `exportarRelatorioCSV(linhas, inicio, fim)`: usa os dados agregados já retornados pela API para produzir CSV UTF-8 e iniciar o download local, sem bibliotecas extras.
- `celulaCSV(valor)`: escapa aspas, separadores e prefixa células que poderiam ser interpretadas como fórmulas por editores de planilha.
- `Blob`, `document`, `URL` e `setTimeout` são APIs do navegador, não pacotes do projeto.
- `RelatoriosPage.tsx` importa essa função e fornece o botão **Exportar CSV para Excel**.

**`prefeitura-web/src/App.tsx`**

- Roteia `presencas` para `PresencasPage`, mantendo o esquema de navegação interno.
- `DashboardPage.tsx` apresenta o cartão **Presenças**.

## Mobile: cancelamento e fuso horário

**`src/mobile/screens/aluno/ReservationsSection.tsx`**

- Mostra **Procurar viagem substituta** somente para reservas cuja viagem foi cancelada.
- Recebe `procurarSubstituta` da tela pai. Não transfere reservas automaticamente: a nova viagem requer escolha de ponto e respeita a antecedência mínima de 12h.
- Imports: `BotaoAcao` vem de **`components/Interface`**; tipos `Reserva`/`Viagem` de **`types/transporte`**.

**`src/mobile/screens/AlunoDashboard.tsx`**

- `procurarSubstituta(viagem)`: abre o calendário na data municipal da viagem cancelada.
- `dataMunicipal` vem de **`utils/dataMunicipal`**; `useAlunoTransporte` consulta a API.

**`src/mobile/utils/dataMunicipal.ts`**

- `dataMunicipal(partida)`: extrai YYYY-MM-DD em `America/Sao_Paulo` usando `Intl.DateTimeFormat.formatToParts`.
- `diaSemanaMunicipal(partida)`: calcula segunda=0 ... domingo=6 para comparação com grade municipal.
- `horaMunicipal(partida)`: formata HH:MM de uma viagem no horário oficial de Santa Catarina.
- `Intl` e `Date` são APIs JavaScript nativas; não acessam GPS nem rede.

`HomeSection.tsx`, `CalendarSection.tsx` e `ViagemCard.tsx` importam esses auxiliares. Isso elimina mudanças inesperadas de data/turno conforme o fuso configurado no telefone.

## Onde os testes estão

- `backend/tests/test_presencas_1_5.py`: status, duplicidade, histórico, permissões e testes HTTP em banco isolado.
- `backend/tests/test_operacao_1_4.py`: recorrência, cancelamento, avisos, funcionários e recuperação.
- `backend/tests/test_jornada_1_3.py`: pontos, turnos, reserva, embarque e itinerário.
- `docs/TESTES-1.5.md`: resultados e limitações da execução.

Os comentários dentro do código nomeiam as funções principais, seus motivos e dependências. Não existem senhas, chaves JWT ou endereços particulares de banco no pacote.
