# Aderência ao protótipo de UX (M3)

Base visual usada: **OUninibusvali - M3 - Relatorio.pdf**, seção *Prototipação / Protótipo Final*, páginas 7 a 10. Não houve acesso ao arquivo Figma editável; por isso a comparação é feita com as imagens anexadas ao relatório.

| Protótipo do relatório | Implementação v1.2.0 |
|---|---|
| Login do estudante/motorista com fundo preto e CTA amarelo | `LoginScreen` com abas, cartão de marca, campos escuros e botão amarelo |
| Cadastro em etapas de dados e comprovação | `CadastroScreen` em 2 etapas; upload e reenvio de PDF até 5 MB |
| Home do estudante com próxima viagem em amarelo | `HomeSection` com resumo de saída, reservas e viagens disponíveis |
| Calendário escuro e dia selecionado em amarelo | `CalendarioMensal` com 42 células, reservas marcadas e agenda por data |
| Percurso com pontos e painel de andamento | `RouteSection` e `Itinerario`: origem, paradas municipais ordenadas, destino, status e última posição autorizada |
| Perfil com matrícula e atestado semestral | `ProfileSection`: aprovação, matrícula, bairro, renovação de PDF e grade declarada |
| Motorista: iniciar, em rota e concluir | `MotoristaDashboard`: transições de status, GPS autorizado, listas e embarque individual |
| Prefeitura: matrículas pendentes e motoristas | `EstudantesPage` com histórico; `GestaoPage` com motoristas, rotas, ônibus, viagens e exceções |
| Informações destacadas | Paleta `#101012`, amarelo `#ffd000`, verde `#36d48b` e vermelho `#ff6b75` |

## Diferenças explícitas

1. O percurso é representado por **itinerário esquemático** e abertura opcional do Google Maps. Não se apresenta como mapa geográfico nativo, nem como ETA calculado.
2. Os pontos/tempos intermediários dependem do cadastro da prefeitura. Não foram inventados bairros nem horários reais.
3. A validade semestral do atestado é estabelecida no backend por semestre após aprovação da prefeitura, sem integração com o sistema acadêmico da instituição.
4. O layout administrativo é **responsivo para navegador desktop/mobile**, não uma réplica pixel a pixel de uma moldura de celular do Figma.

## Para fidelidade exata no futuro

Obter o link editável Figma, exportação de ícones e dados oficiais de rotas. Essas fontes permitiriam medir espaçamento e tipografia com exatidão, sem modificar a lógica de transporte.
