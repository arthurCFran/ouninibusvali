# OUninibusvali — Guia de código e funções (v1.2.0)

Este guia explica **onde cada regra está**, **quem a chama** e **de onde as funções são importadas**. As funções recebem comentários explicativos nos próprios arquivos. As pastas têm responsabilidades separadas para permitir revisão de código durante a M3.

## Arquitetura

```text
Aluno Android/iOS (Expo)                    Prefeitura (React + Vite)
  screens + components                       pages + components
           ↓                                         ↓
     hooks/useAlunoTransporte                 hooks/usePrefeitura
           ↓                                         ↓
     services/transporteService               services/gestaoService
           └───────────── HTTPS + JWT ───────────────┘
                               ↓
                        FastAPI (Render)
                     routes/ (validação HTTP)
                               ↓
                     services/ (regras)
                               ↓
                       models.py/SQLAlchemy
                               ↓
                     PostgreSQL (Supabase)
```

## Backend (diretório `backend`)

| Arquivo | Funções centrais | Chamadas/importações |
|---|---|---|
| `main.py` | `verificar_api()`, `verificar_banco()` | Importa `router` dos módulos em `routes` e `testar_conexao()` de `database.py` |
| `database.py` | `testar_conexao()` | SQLAlchemy `create_engine`, `Session` usa `engine` |
| `models.py` | Entidades `Usuario`, `Rota`, `ParadaRota`, `Onibus`, `Viagem`, `Reserva`, `GradeSemanal`, `SolicitacaoExtra`, `PosicaoViagem` | SQLAlchemy ORM; nenhuma tela deve importar modelos diretamente |
| `schemas.py` | `CadastroAluno`, `CadastroFuncionario`, `UsuarioResposta` | Pydantic valida dados recebidos pelo FastAPI |
| `schemas_transport.py` | `GradeEntrada`, `ReservaEntrada`, `ParadaEntrada`, `EmbarqueEntrada` etc. | Pydantic valida documentos HTTP de transporte |
| `routes/auth.py` | `login()`, `consultar_meu_perfil()` | Importa `autenticar_usuario()` e `obter_usuario_atual()` de `services.auth` |
| `services/auth.py` | `autenticar_usuario()`, `obter_usuario_atual()`, `gerar_hash_senha()` | `bcrypt`, `jwt`, SQLAlchemy `Usuario` e `Session` |
| `routes/students.py` | `cadastrar_aluno()` | Importa `services.students.cadastrar_aluno` |
| `routes/documents.py` | `enviar_comprovante()`, `enviar_pdf_direto()`, `consultar_comprovante()` | Importa `services.documents` e `services.permissions` |
| `services/documents.py` | `validar_pdf()`, `salvar_comprovante()`, `consultar_comprovante()` | Valida tamanho/assinatura e persiste PDF |
| `routes/city.py` | `listar_alunos_pendentes()`, `consultar_cadastros()`, `analisar_cadastro()` | `services.review`, `services.permissions`, SQLAlchemy |
| `services/review.py` | `listar_alunos_pendentes()`, `analisar_cadastro()` | Atualiza status e validade semestral |
| `routes/management.py` | Cadastros de agentes/motoristas, rotas, ônibus e viagens | `services.permissions`, `schemas_transport`, modelos |
| `routes/transport.py` | Rotas, calendário, grade e reservas | `services.transport`, `services.auth` |
| `services/transport.py` | `listar_viagens()`, `reservar_vaga()`, `cancelar_reserva()`, `consultar_reservas()`, `validar_prazo()` | Regras de 12h, lotação, grade, exceções e transação |
| `routes/stops.py` | `listar_paradas()`, `criar_parada()`, `editar_parada()`, `remover_parada()` | `ParadaRota`, permissão de agente e SQLAlchemy |
| `routes/driver.py` | `minhas_viagens()`, `passageiros()`, `alterar_status()`, `compartilhar_posicao()`, `confirmar_embarque()` | JWT, permissões do motorista, `Reserva.embarcou_em` |
| `routes/extras.py` | `solicitar_extra()`, `analisar_extra()` | PDF, grade e aprovação extraordinária |
| `services/permissions.py` | `exigir_aluno()`, `exigir_agente()`, `exigir_supervisor()` | Importa `obter_usuario_atual()` de `services.auth` |

### Regras importantes

**Reservas:** `services/transport.py::reservar_vaga()` bloqueia a linha `Viagem` (`with_for_update`), valida a conta, evita reservas duplicadas, confirma grade ou exceção, verifica o prazo de 12h e só então salva a vaga. O bloqueio de linha é relevante para evitar superlotação no PostgreSQL real.

**Matrículas:** `usuarios.matricula_academica` identifica o aluno na faculdade; `usuarios.matricula_funcional` identifica motoristas/agentes. O corpo do endpoint `POST /alunos` preserva o nome externo `matricula` para compatibilidade com o aplicativo.

**Paradas:** a prefeitura cadastra pontos de rota e tempos estimados. A API devolve a lista ordenada; os tempos **não são geocálculo** e não configuram ETA em tempo real.

**Embarques:** `routes/driver.py::confirmar_embarque()` exige motorista aprovado e viagem em andamento; grava `Reserva.embarcou_em`. O aluno consulta esse campo em `GET /alunos/me/reservas`.

**Localização:** o app envia GPS só com autorização em primeiro plano (`expo-location`); apenas alunos com reserva podem consultar a última coordenada. O sistema não utiliza rastreamento em segundo plano.

## Mobile (diretório `src/mobile`)

| Arquivo | Funções/propriedades | Origem das importações |
|---|---|---|
| `screens/LoginScreen.tsx` | Formulário estudante/motorista | `useAuth()` fica no `App.tsx`; `Marca`,`Campo`,`Botao` vêm de `components/` |
| `screens/CadastroScreen.tsx` | Etapas dados → PDF | `useCadastro()` de `hooks`, `validarCadastro()` de `utils` |
| `screens/AlunoDashboard.tsx` | `navegar()`, `abrirPercurso()`, `pedirExcecao()` | `useAlunoTransporte()` de `hooks` e seções de `screens/aluno` |
| `screens/aluno/HomeSection.tsx` | Próximas viagens e reservas | Recebe dados do dashboard; componentes visuais de `components/` |
| `screens/aluno/CalendarSection.tsx` | Seleção mensal e viagens do dia | `CalendarioMensal` e `ViagemCard` |
| `screens/aluno/ReservationsSection.tsx` | Confirmações, cancelamento, presença | `ViagemCard` e função de cancelar do hook |
| `screens/aluno/RouteSection.tsx` | `atualizar()`, `abrirMapa()` | `consultarParadas()` e `consultarPosicao()` de `services/transporteService` |
| `screens/aluno/ProfileSection.tsx` | `renovar()`, grade declarada, dados do aluno | `selecionarArquivoPdf()` e `enviarComprovante()` de `services` |
| `screens/MotoristaDashboard.tsx` | `atualizar()`, `consultarDetalhes()`, `iniciarCompartilhamento()`, `alterarViagem()`, `registrarPresenca()` | `services/transporteService`, Expo `expo-location`, React hooks |
| `components/Interface.tsx` | `Cabecalho`, `BotaoAcao`, `Etiqueta`, `MedidorVagas`, `NavegacaoAluno` | Só React Native e `styles/design` |
| `components/CalendarioMensal.tsx` | `CalendarioMensal`, `toISO()` | React Native e JS Date local |
| `components/Itinerario.tsx` | Linha de paradas | Tipo `Parada` de `types/transporte` |
| `components/ViagemCard.tsx` | Card de partida e reserva | Recebe operações por callbacks; sem requisições próprias |
| `hooks/useAlunoTransporte.ts` | `atualizar()`, `executar()`, `reservar()`, `cancelar()`, `salvarGrade()` | Serviços HTTP de `services/transporteService` |
| `services/transporteService.ts` | Endpoints de viagens, presença, paradas, grade, reserva | `requisitar()` de `services/api` |
| `services/alunoService.ts` | `cadastrarAluno()`, `enviarComprovante()` | `requisitar()` e `mensagemErro()` de `services/api` |
| `services/pdfService.ts` | `selecionarArquivoPdf()` | `File.pickFileAsync()` do Expo FileSystem |
| `styles/design.ts` | `cores`, `ui` | React Native StyleSheet e tokens do relatório UX |

## Prefeitura WEB (`prefeitura-web/src`)

- `App.tsx`: troca de página, login e sessão (sem consultas diretas).
- `hooks/usePrefeitura.ts`: login, aprovação, PDF e estado da lista.
- `pages/EstudantesPage.tsx`: abas Pendente/Aprovado/Rejeitado, busca local e documentos.
- `pages/GestaoPage.tsx`: operações de motoristas, agentes, ônibus, rotas e viagens.
- `components/ParadasEditor.tsx`: formulário de paradas e tempo estimado; importa `apiGestao`.
- `services/api.ts`: tratamento genérico de requisições autenticadas.
- `services/estudantesService.ts`: pendentes, histórico, PDF e decisões.
- `services/gestaoService.ts`: cadastros e rotas.
- `styles/App.css`: estilo dark/yellow e responsividade.

## Contratos de API novos na v1.2.0

| Método | Caminho | Quem usa |
|---|---|---|
| `GET` | `/transportes/rotas/{id}/paradas` | Motorista, aluno, agente autenticado |
| `POST` | `/prefeitura/rotas/{id}/paradas` | Agente aprovado |
| `PUT` | `/prefeitura/rotas/{id}/paradas/{parada_id}` | Agente aprovado |
| `DELETE` | `/prefeitura/rotas/{id}/paradas/{parada_id}` | Agente aprovado |
| `PATCH` | `/motorista/viagens/{id}/embarques/{reserva_id}` | Motorista designado, em viagem |
| `GET` | `/prefeitura/alunos?status=pendente|aprovado|rejeitado` | Agente aprovado |

## Como localizar uma função rapidamente

**VS Code:** `Ctrl+Shift+F` e pesquise `function nome`, `def nome`, ou `# nome():`. Para saber onde é importada, procure `from services.<módulo> import`, `import { nome } from`, e o símbolo no editor (`Shift+F12` abre referências). Os nomes de arquivos indicam a responsabilidade para evitar pesquisa em `App.tsx` gigante.

## Limitações honestas

- Integração com o banco/grade oficial da UNIVALI não está disponível; dias são declarados pelo estudante e o PDF é analisado pela prefeitura.
- O percurso interno é uma linha de paradas e tempos cadastrais. Um mapa geográfico nativo com ETA requer dados geográficos confiáveis e serviço específico; o botão abre o Google Maps externo.
- Localização GPS exige consentimento e não funciona com o aplicativo fechado.
- Senhas, credenciais JWT, logins de produção e arquivos `.env` não devem ser incluídos no repositório.
