# Guia de funções e importações — OUninibusvali 1.4.0

Este guia ajuda a localizar rapidamente o código e explicar o fluxo aos
avaliadores da M3. Convenção adotada: comentários curtos no cabeçalho listam
as funções importantes; comentários perto das regras explicam _por quê_.

## Backend — FastAPI e SQLAlchemy

| Arquivo | Funções principais | Origem de imports | Responsabilidade |
|---|---|---|---|
| `backend/main.py` | `verificar_api`, `verificar_banco` | `fastapi`, `routes.*` | Montagem de rotas, CORS, health checks |
| `backend/models.py` | classes `Usuario`, `Viagem`, `Reserva`, `Aviso`, `AvisoLeitura`, `RecuperacaoAcesso` | `sqlalchemy.orm` | Modelo SQL; sem lógica de HTTP |
| `backend/routes/operations.py` | `criar_recorrencia`, `cancelar_viagem`, `relatorio_operacao` | `services.transport`, `routes.management`, `models` | Criação atômica de viagens, preservação de histórico, agregações |
| `backend/routes/accounts.py` | `atualizar_funcionario`, `alterar_senha`, `solicitar_recuperacao`, `recuperar_senha` | `services.auth`, `bcrypt`, `secrets`, `hashlib` | Perfis administrativos e credenciais; token de recuperação só armazenado como hash |
| `backend/routes/notices.py` | `criar_aviso`, `meus_avisos`, `marcar_lido` | `models.Aviso/AvisoLeitura`, `services.auth` | Comunicações e leitura por usuário autenticado |
| `backend/routes/management.py` | `validar_conflitos`, `criar_viagem`, `editar_viagem` | `models`, `services.transport` | Gestão individual; envia avisos quando a programação é alterada |
| `backend/routes/driver.py` | `alterar_status`, `confirmar_embarque`, `passageiros` | `services.auth`, `models.Reserva` | Encerramento marca ausência apenas para reservas não embarcadas |
| `backend/routes/extras.py` | `analisar_extra` | `models.Aviso`, `services.transport` | Decisão comunica aprovação sem afirmar que vaga foi reservada |
| `backend/services/auth.py` | `autenticar_usuario`, `obter_usuario_atual`, `gerar_hash_senha` | `jwt`, `bcrypt`, `database` | JWT de 2h, versão de credenciais e consulta da sessão |

### Exemplos úteis para explicar na apresentação

**Recorrência:** `OperacaoPage.prepararRecorrencia()` (WEB) →
`apiGestao()` (WEB/services) → `POST /prefeitura/viagens/recorrentes` →
`criar_recorrencia()` (backend/routes) → `validar_conflitos()` → SQLAlchemy
`Session` → transação única. `flush()` verifica conflitos de unicidade antes
do `commit()`. Uma falha provoca `rollback` da série.

**Cancelamento:** `OperacaoPage.cancelar()` → rota `cancelar_viagem()` →
`Viagem.status='cancelada'` → criação de `Aviso` individual para cada reserva e
motorista. Reservas **não são apagadas**.

**Histórico/ausência:** `MotoristaDashboard.alterarViagem()` →
`mudarStatusViagem()` (mobile/services) → `/motorista/viagens/{id}/status` →
`driver.alterar_status()` → `Reserva.faltou_em` para quem não embarcou.

**Recuperação:** `ContaPage.gerarCodigo()` (WEB) → `solicitar_recuperacao()` →
`secrets.token_urlsafe` e `hashlib.sha256` → `RecuperacaoAcesso` (hash e prazo).
O aplicativo envia o código por `senhaService.recuperarSenha()` →
`recuperar_senha()` → nova hash `bcrypt`, versão de sessão incrementada e
código inutilizado. Não há envio por e-mail ou SMS.

## Painel WEB — React + Vite

| Arquivo | Funções | De onde importam |
|---|---|---|
| `src/App.tsx` | `App` | páginas, `usePrefeitura` |
| `pages/DashboardPage.tsx` | `DashboardPage` | `apiGestao` e tipos `Pagina` |
| `pages/OperacaoPage.tsx` | `carregar`, `prepararRecorrencia`, `cancelar` | `services/gestaoService.apiGestao` |
| `pages/AvisosPage.tsx` | `carregar`, `publicar` | `services/gestaoService.apiGestao` |
| `pages/RelatoriosPage.tsx` | `consultar` | `services/gestaoService.apiGestao` |
| `pages/ContaPage.tsx` | `trocarSenha`, `gerarCodigo` | `services/gestaoService.apiGestao` |
| `pages/GestaoPage.tsx` | `editar`, `alternarStatus` | `services/gestaoService.apiGestao` |
| `services/gestaoService.ts` | `apiGestao` | `services/api.requisitar` |

As páginas não têm acesso direto ao PostgreSQL. JWT entra apenas no cabeçalho
`Authorization`; segredos de banco nunca aparecem no frontend.

## Mobile — Expo / React Native

| Arquivo | Funções | De onde importam |
|---|---|---|
| `src/mobile/hooks/useAuth.ts` | `restaurar`, `entrar`, `atualizarStatus`, `sair` | `services/authService` e `services/sessaoSegura` |
| `services/sessaoSegura.ts` | `guardarToken`, `recuperarToken`, `apagarToken` | `expo-secure-store` (armazenamento cifrado nativo) |
| `services/avisosService.ts` | `listarAvisos`, `lerAviso` | `services/api` (`expo/fetch`) |
| `services/senhaService.ts` | `alterarSenha`, `recuperarSenha` | `services/api` |
| `components/Avisos.tsx` | `atualizar`, `marcar` | `services/avisosService` |
| `components/SegurancaConta.tsx` | `confirmar` | `services/senhaService` |
| `screens/LoginScreen.tsx` | `finalizarRecuperacao` | `services/senhaService` |
| `screens/aluno/ReservationsSection.tsx` | `apresentarReserva` | `components/ViagemCard`, `components/ProgressoViagem` |
| `screens/MotoristaDashboard.tsx` | `atualizar`, `registrarPresenca`, `alterarViagem` | `services/transporteService` |

Os componentes de interface são visuais (sem SQL). Os serviços fazem as
requisições; os hooks e telas coordenam eventos e estados. Os comentários das
funções devem sempre descrever o papel e as dependências reais, sem comentários
ornamentais ou divisores extensos.
