# Roteiro de demonstração e testes ponta a ponta

Todos os cenários devem usar dados fictícios e comprovantes de teste autorizados. Recolha prints com data/hora do dispositivo, vídeo curto, logs da API e links de evidência, sem revelar senha, JWT, CPF de terceiros ou dados médicos.

## Fluxo E2E-01 — Cadastro e aprovação

1. Abrir o novo APK Android e cadastrar estudante fictício com matrícula acadêmica e CPF válido de teste.
2. Enviar comprovante PDF fictício de até 5 MB.
3. Entrar no painel WEB como agente e localizar o cadastro pendente.
4. Abrir o PDF e aprovar o estudante.
5. Entrar com o aluno no APK e atualizar o status. **Esperado:** aprovado e data de validade até o fim do semestre.

## Fluxo E2E-02 — Reserva, lotação e cancelamento

1. No WEB, criar rota, ônibus, motorista e viagem com partida futura >12h.
2. Aluno aprovado marca o dia da semana na grade, abre calendário e reserva.
3. Tentar reservar a mesma vaga novamente. **Esperado:** 409 (reserva duplicada).
4. Verificar ocupação no WEB e no APK.
5. Cancelar reserva. **Esperado:** ocupação diminui e vaga volta a ficar disponível.
6. Criar viagem com capacidade 1 e tentar segunda reserva. **Esperado:** 409 sem vagas.

## Fluxo E2E-03 — Motorista e percurso

1. Registrar motorista na prefeitura, criar e atribuir viagem.
2. Aluno faz reserva na viagem.
3. Motorista entra no APK, abre a lista de passageiros e confirma nome/bairro.
4. Iniciar viagem. Autorizar localização em primeiro plano.
5. Aluno com reserva consulta a última posição e abre o Maps.
6. Motorista conclui a viagem. **Esperado:** não pode reiniciar nem publicar GPS nesta viagem.

## Fluxo E2E-04 — Exceção acadêmica

1. Estudante aprovado escolhe viagem em dia não declarado na grade.
2. Justifica a exceção e seleciona PDF fictício.
3. Prefeitura abre o comprovante e aprova o pedido.
4. Estudante confirma a reserva (se ainda houver capacidade e antecedência de 12h).

## Observações

A automação local Pytest cobre API/serviços. Os roteiros acima são **testes manuais planejados** e não devem ser marcados como executados antes de serem realizados em aparelhos/ambiente público.
