# Implantação segura e testes de homologação — v1.2.0

## Regra 0: preservar ambiente operacional

Esta versão é um **pacote candidato a homologação**, não está publicada automaticamente. O APK antigo e o painel Vercel continuam funcionando até o deploy das novas versões. Faça backup da pasta do projeto e exporte os dados importantes do Supabase antes de alterar o banco. Utilize branch Git separada para testar a atualização.

## 1. Atualização de arquivos

1. Copie o projeto local para outra pasta, por exemplo `C:\Users\luffy\Projetos\ouninibusvali-M3-homologacao`.
2. Extraia o ZIP nessa pasta, mantendo a configuração local do Expo (`owner` e `extra.eas.projectId` do `app.json`), se existir.
3. Não copie `.env`, `DATABASE_URL`, `JWT_SECRET`, senhas ou dados pessoais para o Git.
4. Garanta que a `.gitignore` continua ignorando ambientes virtuais, `node_modules`, `.expo` e `.env.*`.

## 2. Atualizar Supabase

1. Confirme se a migração da versão 1.1.0 foi aplicada.
2. Execute **somente o bloco `-- M3 1.2`** de `backend/migracoes_m3.sql` caso a v1.1 já esteja ativa. Ele cria a tabela de paradas e acrescenta `reservas.embarcou_em`.
3. Se ainda usa o esquema antigo anterior à 1.1, leia e execute todo o script após backup e revisão.
4. Nunca coloque comandos SQL em produção sem conferir o banco selecionado.

Conferência SQL (somente leitura):

```sql
SELECT column_name FROM information_schema.columns
WHERE table_name = 'reservas' AND column_name = 'embarcou_em';
SELECT to_regclass('public.paradas_rota');
```

## 3. Backend local (Windows PowerShell)

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3-homologacao\backend
.\.venv\Scripts\python.exe -m pip install -r requirements.txt -r requirements-test.txt
.\.venv\Scripts\python.exe -m pytest -q tests --cov=routes --cov=services --cov-report=term-missing --cov-report=html
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

A `.venv` pode precisar ser criada com `python -m venv .venv`. Para testes locais, use `DATABASE_URL` de um banco de homologação ou `DB_PASSWORD` para banco local e `JWT_SECRET` próprio. Testes Pytest criam banco SQLite independente.

## 4. Testes de frontend

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3-homologacao
npm.cmd install
npx.cmd tsc --noEmit
npx.cmd expo install --check
npx.cmd expo start --android

cd prefeitura-web
npm.cmd install
npm.cmd run build
npm.cmd run dev
```

A variável `prefeitura-web/.env.local` deve conter apenas `VITE_API_URL=https://ouninibusvali.onrender.com` (não a senha do banco).

## 5. Teste integrado mínimo (usar dados fictícios)

- [ ] Criar rota com origem e destino.
- [ ] Adicionar três paradas e consultar na tela Percurso.
- [ ] Cadastrar motorista com matrícula funcional.
- [ ] Cadastrar ônibus com capacidade de teste e viagem futura (>12h).
- [ ] Criar aluno com matrícula acadêmica e PDF de testes.
- [ ] Agente abre PDF e aprova cadastro no painel.
- [ ] Aluno declara grade e reserva vaga.
- [ ] Confirmar lotação e tentativa de reserva duplicada (erro esperado).
- [ ] Motorista inicia a viagem e confere passageiros.
- [ ] Motorista marca/desmarca embarque.
- [ ] Aluno vê confirmação de embarque e percurso.
- [ ] Motorista encerra a viagem.
- [ ] Aluno testa solicitação excepcional com PDF para dia fora da grade.
- [ ] Agente analisa solicitação.
- [ ] Aluno renova comprovante, status volta a pendente e exige nova análise.

## 6. Deploy controlado

1. Commit em branch separada. Não faça push na `main` antes dos testes locais.
2. Revise migração e ambiente de produção.
3. Publique backend no Render; confirme `/health` e `/health/database`.
4. Publique o painel na Vercel e confirme `VITE_API_URL` e `CORS_ORIGINS=https://ouninibusvali.vercel.app` no Render.
5. Teste autenticação de agente e um ciclo fictício de aprovação.
6. Gere novo APK com `npx.cmd eas-cli@latest build --platform android --profile preview`, após confirmar `app.json` e `eas.json`.
7. Faça testes em Wi-Fi e internet móvel, inclusive leitura de arquivo do telefone.

## 7. Evidências M3

Guardar log de Pytest, cobertura, imagens com data/hora, print do painel, vídeo curto do fluxo e defeitos/soluções. Não alterar os resultados para parecer que testes não executados foram feitos. A atividade solicita ainda desempenho/carga, segurança e usabilidade, que são **etapas separadas** do desenvolvimento do produto.
