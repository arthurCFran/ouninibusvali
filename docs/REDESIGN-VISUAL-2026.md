# Revisão visual do OUninibusvali (web + aplicativo)

Esta alteração padroniza o design do aplicativo React Native e do painel Vite, preservando as regras de negócio, os endpoints e o esquema PostgreSQL.

## Sistema de design

- Fundo preto-azulado escuro; superfícies sobrepostas em azul-grafite; amarelo para ações e seleção; azul para informação; verde para confirmação e vermelho para falha.
- Hierarquia tipográfica com títulos de página, títulos de cartão, legendas e mensagens auxiliares consistentes.
- Cards com contorno suave, raios arredondados e elevação discreta; campos e botões com alvos de toque confortáveis.
- Painel com responsividade, estados de foco visíveis, indicação de erro/sucesso, tabelas legíveis e respeito a preferência por movimento reduzido.

## Calendário mobile

- Células de 59 pontos com números centralizados e sem padding extra de fonte Android.
- Dias fora do mês atual em cinza menos contrastante; o dia selecionado em fundo amarelo.
- Pontos azuis para viagens programadas e verdes para reservas, com legenda.
- Tamanho de calendário ajustado à quantidade real de semanas do mês.
- Navegação inferior com padding adicional para não sobrepor botões do sistema Android.

## Escopo e validação

As alterações são apenas de apresentação. Nenhum dado foi criado, migrado ou apagado.

O workflow da branch `design/visual-polish` executa dependências, typecheck mobile, build Vite, Expo Prebuild, build Gradle e publica um APK de testes. O build não equivale a homologação funcional ou teste visual em aparelho físico. O APK gerado pela CI é assinado para testes e pode não ser compatível com a assinatura de instalações anteriores.

## Roteiro manual de validação

1. Calendário: conferir meses com 4, 5 e 6 semanas; dias fora do mês, datas selecionadas e marcadores de viagem/reserva.
2. Navegação inferior: verificar em Android com botões de sistema e com gestos; verificar aumento de fonte.
3. App: login, cadastro/PDF, estudante (cinco abas), motorista, troca de senha e mensagens de erro.
4. Web: login, dashboard, estudantes, motoristas, rotas, ônibus, viagens, programação, avisos, presença, relatórios e segurança; verificar em desktop e em 375 px.
5. Confirmar contraste, estados disabled/loading, erros e persistência após atualizar a página.
