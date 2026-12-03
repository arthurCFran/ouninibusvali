# Casos adicionais da v1.5 para executar na homologação

A documentação abaixo contém **casos planejados, ainda não executados**. Inclua ID, data, evidência real e resultado obtido na planilha M3.

| ID | Funcionalidade | Pré-condição | Ação / dados de entrada | Resultado esperado | Status inicial |
|---|---|---|---|---|---|
| CT-51 | Presença | Viagem concluída com passageiro faltoso; supervisor autenticado | Abrir painel Presenças, selecionar viagem | Lista inclui aluno com status Faltou | Não executado |
| CT-52 | Retificação | Situação do CT-51 | Motivo com 20 caracteres; corrigir para embarcou | Reserva sem falta, com embarque e histórico auditável | Não executado |
| CT-53 | Autorização | Agente sem supervisor | Tentar PATCH de presença via API | HTTP 403; registro inalterado | Não executado |
| CT-54 | Estado inválido | Viagem agendada/cancelada | Solicitar correção de presença | HTTP 409; sem alteração | Não executado |
| CT-55 | Duplicidade | Reserva já registrada como embarcou | Corrigir novamente para embarcou | HTTP 409; não cria nova correção | Não executado |
| CT-56 | Aviso privado | Correção de presença concluída | Abrir avisos do estudante afetado e de outro aluno | Apenas estudante afetado vê aviso | Não executado |
| CT-57 | Relatório | Viagens de teste presentes no período | Exportar CSV | Arquivo UTF-8 contém linhas corretas e totais sem CPF | Não executado |
| CT-58 | Cancelamento | Aluno com reserva cancelada; existe viagem substituta na mesma data | Tocar Procurar viagem substituta e escolher ponto | Calendário abre na data; nova reserva independente; antiga permanece no histórico | Não executado |
| CT-59 | Prazo | Viagem substituta com partida em menos de 12h | Tentar reservar | API impede reserva; mensagem coerente | Não executado |
| CT-60 | Fuso | Viagem próxima à meia-noite UTC | Abrir calendário no Android | Data/dia corretos em `America/Sao_Paulo` | Não executado |

A apresentação M3 também exige casos negativos, valores-limite, testes de integração, performance, carga, segurança, usabilidade e evidências datadas. Consulte o PDF do professor e `docs/CASOS-DE-TESTE.md`.
