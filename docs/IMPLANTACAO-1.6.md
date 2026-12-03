# Homologação da v1.6.0 — OUninibusvali

## Antes de começar

Este pacote é uma versão candidata à homologação. Ele **não** foi publicado automaticamente no GitHub, Vercel ou Render. Não altere diretamente o banco de produção sem backup. A versão atual do APK deve continuar funcionando até a atualização planejada.

1. Faça backup de `C:\Users\luffy\Projetos\ouninibusvali-M3` e do PostgreSQL Supabase.
2. Compare este ZIP com o branch que está funcionando, especialmente `app.json`, `eas.json`, `.env` e configurações privadas. Preserve sua vinculação EAS `extra.eas.projectId` caso exista no ambiente real.
3. Execute primeiro as migrações anteriores (`migracoes_m3.sql`, `migracoes_m3_1_3.sql`, `migracoes_m3_1_4.sql`, `migracoes_m3_1_5.sql`) **apenas se ainda não estiverem aplicadas**, respeitando a ordem. Não execute scripts indiscriminadamente; confira o esquema.
4. Execute a **nova** migração `backend/migracoes_m3_1_6.sql`, com o serviço de gravação pausado. Ela adiciona `reservas.cancelada_em`, troca a unicidade antiga por um índice parcial e preserva as linhas existentes.
5. Verifique no SQL Editor do Supabase:

```sql
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'reservas' AND column_name = 'cancelada_em';

SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'reservas' AND indexname = 'uq_reserva_aluno_viagem_ativa';
```

## Testes locais — Windows PowerShell

No diretório do projeto:

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3
python -m compileall -q backend
cd backend
.\.venv\Scripts\python.exe -m pip install -r requirements.txt -r requirements-test.txt
.\.venv\Scripts\python.exe -m pytest -q tests
cd ..
npm.cmd install
npx.cmd tsc --noEmit
npx.cmd expo install --check
cd prefeitura-web
npm.cmd install
npm.cmd run build
cd ..
```

Se a pasta `.venv` estiver em outro lugar, substitua o caminho nos comandos. Nunca copie as variáveis de ambiente, senhas ou token do Render para o frontend.

## Teste funcional obrigatório após migração

1. Prefeitura cria rota, ponto, ônibus, motorista, grade e viagem.
2. Estudante aprovado reserva; ocupação passa de 0 para 1.
3. Estudante cancela: ocupação volta a 0 e o histórico mostra “Cancelada por você”.
4. Estudante reserva novamente: gera outro ID de reserva; o registro anterior continua no histórico.
5. Motorista visualiza **uma** reserva ativa, não duas.
6. Prefeitura gera relatório: 1 reserva ativa e 1 cancelamento do aluno (sem confundir com viagem municipal cancelada).
7. Motorista inicia/conclui: reserva cancelada não vira falta.
8. Teste viagens canceladas pela prefeitura: sem chegada/embarque depois do cancelamento.
9. Valide a troca/recuperação de senha com a biblioteca bcrypt real e com uma conta de teste.
10. Gere novo APK com o perfil `preview` do EAS e verifique login, reservas, cancelamento e histórico em dispositivo físico.

## Publicação

Após os testes locais, publique o backend no Render e o frontend no Vercel; confirme a configuração `CORS_ORIGINS` com o domínio real do painel. Publique somente após a aplicação da migração na mesma base acessada pelo Render. Gere APK Android novo: o APK antigo não atualiza o código nativo automaticamente.

## Atenção a ambientes

Os resultados de testes do pacote foram gerados com SQLite isolado e um substituto de bcrypt **externo ao projeto**. Eles **não** comprovam a correção do algoritmo bcrypt real ou a compatibilidade da migração em PostgreSQL remoto. Esses pontos e o build Expo/Vite precisam ser verificados na máquina de desenvolvimento, sem tocar em dados pessoais reais durante a M3.
