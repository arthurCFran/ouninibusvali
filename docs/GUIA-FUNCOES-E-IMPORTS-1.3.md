# Guia de funções, imports e responsabilidades · v1.3

**Padrão de comentários do projeto:** no começo de cada arquivo há uma descrição
curta do papel do módulo. Antes de funções-chave, comentários/docstrings indicam
**o que fazem**, **quem as chama** e **de qual módulo vêm os dados**. Não usamos
separadores ornamentais, nem comentários que apenas repetem a sintaxe.

## 1. Fluxo: prefeitura define grade

```text
prefeitura-web/src/pages/EstudantesPage.tsx
  -> components/GradeEditor.tsx
  -> services/gestaoService.ts: apiGestao()
  -> PUT /prefeitura/alunos/{id}/grade
  -> backend/routes/schedules.py: definir_grade_aluno()
  -> backend/models.py: GradeSemanal (PostgreSQL)
```

`GradeEditor` importa `useEffect/useState` de `react`, `Usuario` de
`types/usuario.ts`, `apiGestao` de `services/gestaoService.ts` e `descricaoErro`
de `services/api.ts`. `alternar()` gerencia checkboxes dia/turno (somente estado
local); `salvarGrade()` envia os pares selecionados. A segurança é do backend,
não dos checkboxes. O agente validado vem de `services.permissions.exigir_agente`.

## 2. Fluxo: estudante escolhe ponto e reserva

```text
screens/AlunoDashboard.tsx
  -> screens/aluno/ReservaModal.tsx: carregar(), confirmar()
  -> services/transporteService.ts: consultarParadas(), reservar()
  -> backend/routes/transport.py: criar_reserva()
  -> backend/services/transport.py: reservar_vaga()
  -> backend/models.py: Reserva.parada_id + ParadaRota
```

`ReservaModal` importa `Modal`, `Pressable`, `ScrollView` e `Text` de
`react-native`. `consultarParadas` é importada de `services/transporteService.ts`,
que usa `requisitar()` de `services/api.ts`. O componente **não conhece o
banco**: recebe viagem/token e invoca `onConfirmar(paradaId)` após uma seleção.

`reservar_vaga()` do serviço de transporte valida, em ordem: viagem existente,
perfil/status/validade do aluno, status/turno da viagem, ponto da rota, prazo
mínimo, duplicidade, dia+turno na grade (ou exceção autorizada) e lotação.
`Session` e `select` vêm do SQLAlchemy; `HTTPException` vem do FastAPI;
`GradeSemanal`, `ParadaRota`, `Reserva` e `Viagem` vêm de `models.py`.
A operação utiliza `with_for_update()` na viagem para serializar reservas
concorrentes no PostgreSQL.

## 3. Fluxo: acompanhamento por etapas

```text
screens/aluno/RouteSection.tsx
  -> components/ProgressoViagem.tsx (visual, sem API)
  -> services/transporteService.ts: sinalizarChegada(), sinalizarEmbarque()
  -> backend/routes/transport.py: sinalizar_chegada(), sinalizar_embarque()
  -> backend/services/transport.py: sinalizar_etapa()
  -> Reserva.chegou_ponto_em / Reserva.embarque_sinalizado_em
```

`ProgressoViagem` importa apenas `Text`, `View` de `react-native`, tipos de
`types/transporte.ts` e estilos de `styles/design.ts`. Não mede coordenadas:
a barra representa a fração de **seis confirmações** já registradas.

`RouteSection.atualizar()` usa `consultarReservas()` e `consultarViagens()`
do serviço para obter dados atualizados. A atualização é manual ou periódica a
cada 30s enquanto há viagem ativa. `sinalizar()` envia a etapa; a API valida
propriedade da reserva e situação temporal.

## 4. Motorista: confirmação e encerramento

```text
screens/MotoristaDashboard.tsx: alterarViagem(), registrarPresenca()
  -> services/transporteService.ts: mudarStatusViagem(), registrarEmbarque()
  -> backend/routes/driver.py: alterar_status(), confirmar_embarque()
  -> Viagem.status / Reserva.embarcou_em
```

`MotoristaDashboard` importa React hooks de `react`, UI de `react-native`,
`StatusBar` de `expo-status-bar`, componentes de `components/Interface.tsx`
e `Itinerario.tsx`, funções HTTP de `services/transporteService.ts` e tipos
de `types/transporte.ts`. Não precisa mais de `expo-location` nem de chave de
Google Maps. O motorista vê o ponto/horário escolhido, chegada sinalizada,
sinalização de embarque e botão para **confirmar** o embarque.

## 5. Prefeitura: horário planejado

`prefeitura-web/src/pages/GestaoPage.tsx` define nome/turno/partida e utiliza
`apiGestao()` de `services/gestaoService.ts`. O endpoint
`backend/routes/management.py: criar_viagem()` converte o horário a UTC via
`services.transport.data_utc()` e determina o dia de serviço no fuso
`America/Sao_Paulo` (`services.transport.FUSO`). A unicidade rota/dia/turno
é garantida por índice em PostgreSQL (`backend/migracoes_m3_1_3.sql`).

O horário em cada ponto é `viagem.partida + parada.minutos_apos_partida`,
exibido como *previsto/programado*, não como ETA geográfico.

## 6. Estrutura da segurança

- `services/auth.py`: valida JWT; importado como dependência FastAPI.
- `services/permissions.py`: exige agente/aprovado ou supervisor conforme rota.
- `routes/transport.py`: exige aluno autenticado em ações individuais.
- `routes/driver.py`: confirma motorista atribuído à viagem.
- `routes/schedules.py`: impede alterações de grade pelos estudantes.
- Nunca armazenar `DATABASE_URL`, `JWT_SECRET` ou senhas no código frontend.

## 7. Onde corrigir o layout sem mexer na API

- Mobile: `src/mobile/styles/design.ts`, `components/Interface.tsx`,
  `components/ProgressoViagem.tsx`, `screens/aluno/ReservaModal.tsx`.
- WEB: `prefeitura-web/src/styles/App.css` e
  `prefeitura-web/src/components/GradeEditor.tsx`.

A paleta preta, amarela e cinza segue os protótipos da seção de UX do relatório;
o projeto não dispõe de Figma editável para equivalência pixel a pixel.
