# Instalação e homologação da versão 1.4.0

## 0. Segurança e preservação

1. Crie cópia de trabalho e uma branch, **não aplique direto em `main`**.
2. Faça backup verificável do Supabase (estrutura e dados) e do repositório local.
3. Não perca `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGINS` (Render),
   `VITE_API_URL` (Vercel), nem configurações EAS de assinatura/identidade.
4. Não faça carga/estresse na API Render de produção; use ambiente isolado.
5. Cadastros e reservas novos devem ser temporariamente pausados durante
   a migração para evitar versões de código incompatíveis.
6. Remova e rotacione eventuais credenciais previamente expostas no GitHub;
   apagar um arquivo não basta para retirá-las do histórico público.

## 1. Banco de dados (antes de publicar backend)

No SQL Editor do Supabase, **depois de aplicar as migrações 1.2 e 1.3**,
execute o arquivo `backend/migracoes_m3_1_4.sql` em ambiente de teste.
Ele altera constraints para admitir `inativo` e `cancelada`, adiciona dados de
cancelamento e ausência, e cria tabelas de avisos e códigos de recuperação.
A versão 1.4 substitui a unicidade absoluta de rota/dia/turno por índice único
**parcial para viagens não canceladas**, permitindo substituição sem excluir
histórico.

Verificação somente leitura (sem CPFs/senhas):

```sql
SELECT column_name FROM information_schema.columns
WHERE table_name='viagens' AND column_name IN ('cancelada_em','motivo_cancelamento');
SELECT column_name FROM information_schema.columns
WHERE table_name='usuarios' AND column_name IN ('sessao_versao','troca_senha_obrigatoria');
SELECT COUNT(*) FROM information_schema.tables WHERE table_name IN
('avisos','avisos_leituras','recuperacoes_acesso');
SELECT indexname FROM pg_indexes WHERE tablename='viagens'
AND indexname='uq_viagem_rota_dia_turno_ativa';
```

Nunca use `criar_tabelas.py` como substituto de migração: `create_all` não muda
colunas ou constraints existentes.

## 2. Testes do backend local

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3\backend
.\.venv\Scripts\python.exe -m pip install -r requirements-test.txt
.\.venv\Scripts\python.exe -m compileall -q .
.\.venv\Scripts\python.exe -m pytest -q tests --cov=routes --cov=services --cov-report=term-missing
```

As variáveis `DATABASE_URL` e `JWT_SECRET` precisam ser definidas somente no
ambiente local (ou na configuração segura do Render). Não as escreva no código
ou compartilhe capturas que as exibam. Inicialize `uvicorn main:app --reload`
para conferir `/docs`, os contratos e o banco **de homologação**.

## 3. Painel WEB

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3\prefeitura-web
npm.cmd install
npm.cmd run build
npm.cmd run dev
```

Teste login, aprovação de alunos, matrícula funcional, grade, paradas, viagem
recorrente, cancelamento, funcionários, avisos, relatório, troca de senha e
recuperação assistida. A interface de Vercel deve usar root `prefeitura-web` e
variável `VITE_API_URL=https://ouninibusvali.onrender.com`.

## 4. Mobile e novo APK

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3
npm.cmd install
npx.cmd expo install expo-secure-store
npx.cmd expo install --check
npx.cmd tsc --noEmit
npx.cmd expo start --android
```

**`expo-secure-store` é dependência nativa nova**, portanto o APK 1.3 anterior
não pode receber apenas os arquivos JS; gere um novo build EAS de teste:

```powershell
npx.cmd eas-cli@latest build --platform android --profile preview
```

Na primeira inicialização, verifique login, persistência ao fechar/reabrir,
encerramento de sessão ao trocar senha e novos avisos. O painel WEB também deve
ser atualizado depois do backend, nunca antes.

## 5. Testes operacionais reais (exigem calendário)

1. Prefeitura aprova aluno com comprovante PDF e configura dias/turnos.
2. Prefeitura cria rota, pontos e ônibus; cadastra motorista com senha
   temporária. O motorista precisa trocar a senha antes de operar.
3. Prefeitura gera série recorrente para dias futuros, confirma quantidade,
   e testa conflito atômico gerando mesma série.
4. Aluno seleciona viagem e ponto de coleta; reserva com mais de 12h.
5. Admin cancela uma viagem, preserva histórico e gera avisos para passageiro
   e motorista; reserva daquela viagem não pode ser usada em outra.
6. Admin cria viagem substituta na mesma rota/dia/turno após cancelar.
7. Motorista inicia, confirma embarques e conclui viagem; estudantes que não
   embarcaram tornam-se faltas no histórico e relatório.
8. Aluno consulta histórico e avisos; marca mensagens como lidas.
9. Agente tenta desativar motorista atribuído a viagens: operação é bloqueada.
10. Agente emite código de recuperação após conferir identidade; aluno
    redefine a senha e o código deixa de ser válido.

Para o ensaio, prepare viagens com antecedência: a reserva exige pelo menos
12h e o aluno só sinaliza chegada nas 3h anteriores à partida. Não burle as
regras em produção para executar a demonstração.

## 6. Publicação e rollback

1. Suba uma branch e revise `git diff --check`, API docs e testes.
2. Aplique a migração no banco de produção **somente com backup**.
3. Atualize Render, confirme `/health` e `/health/database`.
4. Atualize Vercel e valide CORS de `https://ouninibusvali.vercel.app`.
5. Distribua o APK novo. Registre prints/logs dos testes, com IDs.

Em caso de falha, reverta o código ao commit anterior e suspenda novas ações
administrativas. **Não reverta automaticamente a migração**, pois poderá já
conter avisos, reservas e registros históricos novos.
