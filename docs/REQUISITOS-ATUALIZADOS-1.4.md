# Funcionalidades anteriormente pendentes e atendimento na 1.4.0

| Item | Implementação | Onde localizar |
|---|---|---|
| Programação recorrente | Datas/dias/turno; criação atômica, conflitos e motorista | `backend/routes/operations.py` / `prefeitura-web/src/pages/OperacaoPage.tsx` |
| Cancelamento administrativo | Status cancelada, motivo, avisos privados, reservas históricas | `backend/routes/operations.py` / `prefeitura-web/src/pages/OperacaoPage.tsx` |
| Alteração/inativação de funcionários | Dados básicos, bloqueio último supervisor, segurança das viagens do motorista | `backend/routes/accounts.py` / `prefeitura-web/src/pages/GestaoPage.tsx` |
| Segurança | JWT revogável por versão, senha temporária, troca e recuperação assistida com código único | `backend/routes/accounts.py`, `services/auth.py` / `ContaPage`, `LoginScreen`, `SegurancaConta` |
| Avisos internos | Comunicados por público/usuário, leitura, automáticos em cancelamento, mudanças e exceções | `backend/routes/notices.py` / `AvisosPage`, `components/Avisos.tsx` |
| Histórico | Reservas e status inclusive canceladas/concluídas | `services.transport.consultar_reservas` / `ReservationsSection.tsx` |
| Faltas/embarques | Falta apenas após fechamento sem embarque confirmado, sem contar viagem cancelada | `routes/driver.py` / `MotoristaDashboard.tsx` |
| Relatórios | Totais agregados com período e detalhes por viagem | `routes/operations.py` / `RelatoriosPage.tsx` |
| Persistência segura da sessão | Token JWT cifrado no aparelho, perfil revalidado em `/auth/me` | `services/sessaoSegura.ts` / `hooks/useAuth.ts` |

## Restrições conhecidas

- Não há push notification, SMS/e-mail, geolocalização nem mapa nativo.
- A recuperação exige confirmação de identidade pelo agente fora do aplicativo;
  o sistema não comprova documentos automaticamente.
- A marcação de faltas é automatizada ao encerrar a viagem. Não há justificativa
  nem recurso administrativo de retificação nesta versão.
- Uma viagem substituta **não transfere** as reservas da cancelada.
- A versão precisa de migração, testes com bcrypt real, builds, deploy e
  homologação antes de ser considerada concluída em produção.
