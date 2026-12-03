# Testes 1.3 — transparência de execução

## Resultados locais desta preparação

- **64/64 testes** de regras/integração aprovados em SQLite isolado.
- **79%** de cobertura combinada medida em `routes` e `services` (879 instruções,
  182 não exercitadas). O percentual não é cobertura de todo o aplicativo.
- **51 arquivos TypeScript/TSX** passaram na verificação de sintaxe do parser
  TypeScript; os imports relativos apontam para arquivos existentes.
- Python `compileall` verificou o backend e os testes.
- Não houve testes ao vivo em aparelho físico nem migração no Supabase.
- Não houve `npm install`/compilação nativa completos neste ambiente, pois
  dependências React/Expo/Vite não estavam disponíveis localmente.

### Limitação importante da suíte

O ambiente de criação não possuía `bcrypt`, então **os testes rodaram com um
shim temporário de testes, externo ao projeto e ao ZIP**, que substituiu
exclusivamente as chamadas de hash durante a execução. Essa suíte mede as
regras de negócio e os contratos HTTP em SQLite, **não comprova a segurança
real da autenticação bcrypt**. Para entregar evidências de avaliação, execute
os testes novamente no seu Windows, com o `bcrypt` real de
`requirements-test.txt`, e guarde os logs gerados lá.

Relatórios XML gerados nesta preparação estão na pasta `relatorios/` com aviso
de ambiente. Não confunda os relatórios anteriores 1.2 com os da versão 1.3.

## Testes novos do fluxo municipal

- Aluno não altera grade; motorista não altera grade; agente consegue.
- Dois turnos num mesmo dia são aceitos; pares repetidos rejeitados.
- Reserva sem ponto bloqueada; ponto de outra rota rejeitado.
- Dia correto mas turno incorreto bloqueado.
- Horário e ponto da reserva disponíveis ao aluno e motorista.
- Chegada antecipada demais bloqueada (só nas 3h anteriores à partida).
- Embarque antes de motorista iniciar bloqueado.
- Chegada/embarque autodeclarados e embarque confirmado separadamente.
- Encerramento impede novas sinalizações.
- Ponto com reservas não pode ser excluído.
- Renomear o ponto atualiza rótulo sem perder a reserva.

## Comandos de execução real no Windows

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3\backend
.\.venv\Scripts\python.exe -m pip install -r requirements-test.txt
.\.venv\Scripts\python.exe -m pytest -q tests --cov=routes --cov=services --cov-report=term-missing --cov-report=html
```

Teste também `npm.cmd run build` na prefeitura WEB, `npx.cmd tsc --noEmit`
na raiz, um novo APK EAS e o ciclo real no banco migrado.

Para avaliação M3, ainda são necessários evidências reais de E2E, carga,
performance, segurança, usabilidade e registros de defeitos. Não declare
como executado nada que não tenha sido testado.
