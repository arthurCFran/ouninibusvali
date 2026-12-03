# Instalação e homologação segura — OUninibusvali v1.5.0

A versão 1.5 é **candidata à homologação**. As instruções abaixo continuam a sequência de `IMPLANTACAO-1.4.md`.

## 1. Preparação

1. Faça cópia de segurança da pasta `C:\Users\luffy\Projetos\ouninibusvali-M3` e do banco de dados Supabase (estrutura + dados), verificando que consegue restaurar.
2. Trabalhe em uma branch ou pasta de homologação: **não publique diretamente em `main`**.
3. Preserve `app.json` local se tiver `owner` ou `extra.eas.projectId`, e preserve assinatura e `android.package` do EAS.
4. Não coloque `DATABASE_URL`, `JWT_SECRET`, nem senhas no ZIP/GitHub; elas ficam nas variáveis de ambiente.

## 2. Migração (PostgreSQL)

Em **banco de homologação**, aplique as migrações anteriores em ordem, se ainda não estiverem aplicadas:

1. `backend/migracoes_m3.sql`
2. `backend/migracoes_m3_1_3.sql`
3. `backend/migracoes_m3_1_4.sql`
4. **`backend/migracoes_m3_1_5.sql`** (nova)

A migração nova cria apenas `correcoes_presenca` e seus índices; não altera nem apaga os dados históricos.

Verificação SQL depois da migração:

```sql
SELECT table_name FROM information_schema.tables
WHERE table_schema='public' AND table_name='correcoes_presenca';
SELECT column_name FROM information_schema.columns
WHERE table_schema='public' AND table_name='correcoes_presenca'
ORDER BY ordinal_position;
```

Não rode `criar_tabelas.py` esperando que ele atualize tabelas: `create_all()` não é migração.

## 3. Backend

Instale dependências e execute as verificações do arquivo `TESTES-1.5.md` com **bcrypt real**. Inicie FastAPI localmente em ambiente de testes:

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3\backend
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

Teste `/health`, `/health/database`, `/docs`, login, matrícula, pontos, viagens e novas rotas:

- `GET /prefeitura/viagens/{id}/presencas` — agente aprovado
- `PATCH /prefeitura/viagens/{id}/presencas/{reserva_id}` — supervisor, viagem concluída
- `GET /prefeitura/viagens/{id}/correcoes` — supervisor

## 4. Prefeitura WEB

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3\prefeitura-web
npm.cmd install
npm.cmd run build
npm.cmd run dev
```

No dashboard, abra **Presenças**: selecione viagem concluída, escolha passageiro, informe justificativa e retifique. Confira o histórico de correções. Um agente sem perfil supervisor não deve conseguir retificar. Confira ainda o relatório CSV gerado e a integração com o banco de testes.

## 5. Aplicativo

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3
npm.cmd install
npx.cmd expo install --check
npx.cmd tsc --noEmit
npx.cmd expo start --android
```

No histórico de reservas, abra uma viagem **cancelada**, toque **Procurar viagem substituta** e confirme a reserva de uma viagem válida com nova escolha do ponto. A reserva original continua no histórico e a nova reserva respeita o prazo de 12 horas. Confira o fuso horário de coleta.

Depois de concluir os testes, gere novo APK com o perfil `preview` já configurado:

```powershell
npx.cmd eas-cli@latest build --platform android --profile preview
```

## 6. Publicação e rollback

Apenas depois de validar na homologação:

1. Faça commit da versão revisada.
2. Aplique migração 1.5 em produção **com backup**.
3. Publique o backend Render e verifique status/API.
4. Publique a prefeitura Vercel, preserve `VITE_API_URL` e `CORS_ORIGINS=https://ouninibusvali.vercel.app`.
5. Gere e instale o APK novo. Compare fluxo de aluno, motorista e prefeitura.

Se houver regressão, volte o código para o commit anterior e suspenda temporariamente operações; **não exclua a nova tabela em produção** se já existir histórico de correções gravado.
