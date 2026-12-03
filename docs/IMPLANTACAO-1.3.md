# Instalação segura da 1.3.0 (Windows PowerShell)

## 0. Preparação e backup

1. Faça backup completo da pasta `C:\Users\luffy\Projetos\ouninibusvali-M3`.
2. Crie uma branch de trabalho, sem alterar `main` de imediato:
   `git switch -c feat/grade-prefeitura-coleta-progresso`.
3. Faça backup do banco PostgreSQL do Supabase; **não execute a migração em
   produção sem backup confirmado e sem ambiente de teste/homologação**.
4. Extraia os arquivos do ZIP **sobre uma cópia do projeto**. Não substitua
   arquivos `.env`, `.venv`, credenciais, `node_modules` ou artefatos EAS.
5. Preserve as configurações pessoais `owner`, `extra.eas.projectId`, identificador
   Android e credenciais de assinatura do projeto EAS, se existirem no `app.json` local.
6. Pause temporariamente novos cadastros e reservas durante a mudança de versão.

## 1. Banco de dados: ordem obrigatória

O Supabase atual pode estar usando o esquema antigo. Requisitos:

1. Aplique `backend/migracoes_m3.sql` **somente para partes 1.1 e 1.2 ainda não
   executadas**. Confirme presença de `paradas_rota`, `grade_semanal` e `reservas`.
2. No SQL Editor do Supabase, revise e execute `backend/migracoes_m3_1_3.sql`.
3. Verifique que existem os novos campos:
   - `viagens.turno`, `viagens.data_servico`;
   - `grade_semanal.turno`;
   - `reservas.parada_id`, `chegou_ponto_em`, `embarque_sinalizado_em`.
4. Não atualize grades antigas por suposição: linhas sem turno ficam **inativas
   para novas reservas** até um agente defini-las explicitamente.
5. Edite as viagens antigas para atribuir `turno` e `data_servico`; a tela
   administrativa aceita edição somente de viagens agendadas.
6. A prefeitura deve cadastrar os pontos de coleta de cada rota antes dos
   estudantes reservarem vagas. Escolha a ordem e os minutos previstos desde a partida.

SQL de diagnóstico **somente leitura** (sem senhas ou PDFs):

```sql
SELECT COUNT(*) AS grades_sem_turno FROM grade_semanal WHERE turno IS NULL;
SELECT COUNT(*) AS viagens_sem_turno FROM viagens WHERE turno IS NULL;
SELECT COUNT(*) AS reservas_sem_ponto FROM reservas WHERE parada_id IS NULL;
SELECT rota_id, data_servico, turno, COUNT(*) FROM viagens
WHERE data_servico IS NOT NULL AND turno IS NOT NULL
GROUP BY rota_id,data_servico,turno HAVING COUNT(*) > 1;
```

## 2. Backend local (antes de qualquer deploy Render)

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3\backend
.\.venv\Scripts\python.exe -m pip install -r requirements-test.txt
.\.venv\Scripts\python.exe -m compileall -q .
.\.venv\Scripts\python.exe -m pytest -q tests --cov=routes --cov=services --cov-report=term-missing
```

Para iniciar a API, defina `DATABASE_URL` e `JWT_SECRET` em variáveis de ambiente
locais (não no Git) e use:

```powershell
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

Confira `/docs` e as rotas `/prefeitura/alunos/{id}/grade`, `/transportes/viagens`,
`/motorista/viagens/{id}/passageiros` e `/alunos/me/reservas`.

## 3. Mobile

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3
npm.cmd install
npx.cmd expo install --check
npx.cmd tsc --noEmit
npx.cmd expo start --android
```

A versão 1.3 removeu a necessidade de `expo-location`. Se houver uma instalação
anterior, `npm install` ajustará as dependências. Após os testes, gere um **novo**
APK preview com o EAS já vinculado à sua conta:

```powershell
npx.cmd eas-cli@latest build --platform android --profile preview
```

## 4. Painel WEB

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3\prefeitura-web
npm.cmd install
npm.cmd run build
npm.cmd run dev
```

Use a mesma variável `VITE_API_URL=https://ouninibusvali.onrender.com` na Vercel.
Confirme `Root Directory = prefeitura-web` e `Output = dist`.

## 5. Publicação controlada

Com banco migrado e testes locais aprovados, crie commit e envie a branch.
Atualize o Render **antes** da Vercel e do novo APK, porque as novas telas exigem
endpoints 1.3. Verifique que `CORS_ORIGINS` mantém o domínio
`https://ouninibusvali.vercel.app` exatamente (sem barra final).

Não rode `criar_tabelas.py` esperando migrações automáticas: `create_all()` não
altera as tabelas existentes.

## 6. Roteiro de homologação funcional

1. Agente acessa Prefeitura > Estudantes > Aprovados > Definir grade e turnos.
2. Marca um dia no matutino/noturno e salva; aluno consulta o Perfil e não consegue editar.
3. Agente abre Rotas > Gerenciar paradas, cadastra a ordem e horários previstos.
4. Agente cria viagem para aquela rota, com turno e motorista atribuído.
5. Estudante acessa Calendário, escolhe a viagem, seleciona **um ponto** e reserva
   com ao menos 12h de antecedência.
6. Motorista abre a lista por ponto e confere o horário programado.
7. A menos de 3h da partida, o aluno sinaliza que chegou ao ponto.
8. Motorista inicia viagem; aluno sinaliza embarque; motorista confirma.
9. Motorista conclui; aluno atualiza Progresso e vê todas as confirmações.
10. Execute negativos: aluno tenta trocar a própria grade, ponto de outra rota,
   reserva sem ponto, viagem lotada, embarque sinalizado antes da partida.

**Atenção ao ensaio ao vivo:** não é possível criar a reserva e imediatamente
marcar a chegada: as regras reais exigem antecedência de 12h e chegada até 3h
antes da partida. Prepare uma viagem e reserva de teste com antecedência real.
Nos testes automatizados a passagem do tempo é simulada em SQLite isolado.

## Rollback

Se houver falha após o deploy, volte o código Render/Vercel para o commit
anterior e desabilite temporariamente novas operações. A migração é aditiva:
**não remova colunas automaticamente**, pois dados novos poderão já estar nelas.
Avalie o banco antes de qualquer reversão de esquema.
