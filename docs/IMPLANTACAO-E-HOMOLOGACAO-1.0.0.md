# Roteiro de instalação e homologação — versão 1.0.0

## 1. Preparação e backup

1. Copiar o diretório `C:\Users\luffy\Projetos\ouninibusvali-M3` para uma pasta de backup **sem alterar** a versão em produção.
2. Fazer backup do PostgreSQL no Supabase antes de qualquer SQL. Evitar dados pessoais reais durante ensaios.
3. Extrair este ZIP em uma **nova pasta de homologação**, ou em branch de teste, e comparar `git diff`.
4. Preservar `app.json` e `eas.json` com a associação EAS existente (`extra.eas.projectId`, `owner` e versionCode, quando houver). Não copiar senhas nem `.env` para GitHub.

## 2. Verificar o esquema antes de migrar

As migrações históricas **não são automaticamente repetíveis em qualquer estado intermediário**. Confirme no Supabase quais já foram executadas. A separação inicial de matrícula acadêmica/funcional foi realizada antes destas migrações; confirme a existência das duas colunas. A sequência histórica é:

1. `backend/migracoes_m3.sql`
2. `backend/migracoes_m3_1_3.sql`
3. `backend/migracoes_m3_1_4.sql`
4. `backend/migracoes_m3_1_5.sql`
5. `backend/migracoes_m3_1_6.sql`
6. **Correção final:** `backend/migracoes_lancamento_1_0.sql`

**Não** execute scripts antigos novamente apenas porque aparecem nesta lista. Se já foram aplicados, execute **somente** a correção final, depois de conferir o índice que ainda existe. A correção remove um índice legado, não remove reservas ou viagens. Faça migração com gravações pausadas.

No SQL Editor, antes e depois, pode usar `backend/verificar_esquema_1_0.sql` (somente leitura). Se houver divergência de colunas ou índices, reconcilie o estado antes de executar as migrações.

## 3. Testes locais (PowerShell)

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3
python -m compileall -q backend

cd backend
.\.venv\Scripts\python.exe -m pip install -r requirements-test.txt
.\.venv\Scripts\python.exe -m pytest -q tests
cd ..

npm.cmd install
npx.cmd tsc --noEmit
npx.cmd expo install --check
npx.cmd expo-doctor

cd prefeitura-web
npm.cmd install
npm.cmd run build
cd ..
```

Se `.venv` não estiver em `backend`, use o caminho correto. A suíte de testes foi preparada para SQLite isolado; em sua máquina, deve utilizar **bcrypt real** do `requirements.txt`, não o substituto usado na auditoria.

## 4. Fluxos manuais indispensáveis

- [ ] Login e logout de estudante, motorista e agente; recuperação assistida e troca de senha.
- [ ] Cadastro de estudante com bairro, matrícula acadêmica e comprovante PDF; prefeitura aprova/rejeita.
- [ ] Prefeitura define grade dia/turno e pontos, cadastra ônibus/motorista/rota e programa viagens recorrentes.
- [ ] Estudante reserva pelo ponto, consulta horário, cancela e reserva novamente; ocupação permanece correta.
- [ ] Prefeitura cancela viagem, emite aviso e cadastra viagem substituta no mesmo dia/turno.
- [ ] Motorista vê apenas reservas ativas; inicia, confirma embarque e conclui viagem; faltas são coerentes.
- [ ] Estudante sinaliza chegada/embarque; barra de progresso reflete eventos confirmados.
- [ ] Prefeitura retifica presença com justificativa; auditoria e aviso aparecem.
- [ ] Relatório e CSV separam cancelamentos da prefeitura e cancelamentos voluntários.
- [ ] Teste em celular físico Android, preferencialmente também em conexão móvel.

## 5. Publicação controlada

1. Com o esquema confirmado, publicar backend no Render e verificar `/health`, `/health/database`, `/docs`.
2. Publicar painel na Vercel com Root Directory `prefeitura-web` e `VITE_API_URL=https://ouninibusvali.onrender.com`.
3. Confirmar no Render `CORS_ORIGINS=https://ouninibusvali.vercel.app` (além de outros domínios utilizados, separados por vírgula).
4. Gerar APK no EAS (`npx.cmd eas-cli@latest build --platform android --profile preview`) e validar instalação.
5. Registrar evidências e resultados reais. Não criar comprovantes acadêmicos fictícios com documentos de pessoas reais.

## 6. Entrega M3

A disciplina pede plano de testes, mínimo de 20 casos documentados, testes unitários com cobertura, testes de integração e E2E, performance, carga, segurança, usabilidade, regressão, evidências e relatório final. A apresentação exige o sistema funcionando e a execução de testes automatizados. Consulte o PDF do professor para os detalhes de formato e prazo.
