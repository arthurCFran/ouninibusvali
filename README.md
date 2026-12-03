# OUninibusvali — Versão 1.0.0

**Primeira versão com o escopo funcional da M3 implementado. Candidata à homologação, não publicada em produção nesta entrega.**

O projeto é um aplicativo acadêmico de transporte universitário com **Expo/React Native** (Android e base multiplataforma), **painel WEB React/Vite**, **FastAPI** e **PostgreSQL**. O fluxo é administrado pela prefeitura, sem integração com sistemas oficiais da universidade ou prefeitura.

## O que a versão contém

- **Estudante:** cadastro com matrícula acadêmica e PDF, análise documental, renovação, login, consultas de grade municipal e viagens, reserva por ponto de coleta, cancelamento rastreável, histórico, solicitações extraordinárias, avisos e progresso da viagem por etapas.
- **Motorista:** viagens atribuídas, passageiros por ponto, partida/encerramento, confirmação de embarque e registro de faltas.
- **Prefeitura:** aprovação/rejeição, grades por dia e turno, motoristas/agentes, rotas/paradas/ônibus, viagens simples/recorrentes, cancelamentos, avisos, presenças, relatórios e CSV.
- **Contas:** JWT, perfis e permissões, troca/recuperação assistida de senha, armazenamento de JWT via Expo SecureStore.
- **Regras:** antecedência mínima de 12 horas, proteção contra superlotação e reservas duplicadas, validade de comprovantes, histórico de cancelamentos e trilhas de correção de presença.

O **progresso da viagem é baseado em sinalizações**, não em coordenadas GPS. Mapa nativo, localização em segundo plano, previsão de chegada e integração institucional estão fora do escopo combinado.

## Como ler o código

- `App.tsx`: entrada do aplicativo, com telas React Native em `src/mobile/screens`.
- `src/mobile/components`: visuais reutilizáveis; `hooks`: estado e fluxos; `services`: rede/API e documentos; `styles`: design visual; `types` e `utils`: contratos e validações.
- `prefeitura-web/src/pages`: telas administrativas; `components`: componentes; `services`: integração HTTP; `hooks/usePrefeitura.ts`: sessão e estados.
- `backend/routes`: endpoints FastAPI; `backend/services`: regras; `models.py`: banco SQLAlchemy; `schemas*.py`: entrada/saída Pydantic; `database.py`: conexão.

**Guia detalhado e localizável:** `docs/GUIA-FUNCOES-E-IMPORTACOES.md`. Os módulos também têm comentários curtos descrevendo sua função e a origem dos imports.

## Antes de implantar

1. Leia `docs/IMPLANTACAO-E-HOMOLOGACAO-1.0.0.md`.
2. Preserve o banco atual com backup e não aplique migrações antigas novamente sem verificar o esquema.
3. Caso tenham sido aplicadas as migrações 1.3 a 1.6, a correção de índices final é `backend/migracoes_lancamento_1_0.sql`.
4. Execute os testes com dependências **reais**, o build Vite e o build Expo/EAS.
5. Somente depois publique no Render/Vercel e gere o novo APK para homologação.

### Desenvolvimento local (PowerShell)

```powershell
cd C:\Users\luffy\Projetos\ouninibusvali-M3
npm.cmd install
npx.cmd tsc --noEmit
npx.cmd expo install --check
npx.cmd expo start --android

cd .\prefeitura-web
npm.cmd install
npm.cmd run build

cd ..\backend
.\.venv\Scripts\python.exe -m pip install -r requirements-test.txt
.\.venv\Scripts\python.exe -m pytest -q tests
```

## Documentação da entrega

- `CHANGELOG.md` — marco semântico 1.0.0 e mudanças desta auditoria.
- `docs/AUDITORIA-TECNICA-1.0.0.md` — o que foi conferido, corrigido e o que permanece não homologado.
- `docs/GUIA-FUNCOES-E-IMPORTACOES.md` — índice de módulos, funções e origem dos imports.
- `docs/IMPLANTACAO-E-HOMOLOGACAO-1.0.0.md` — ordem de implantação e checklist.
- `docs/TESTES-1.0.0.md` — resultados realmente executados, limites e comandos de reprodução.
- `docs/CASOS-DE-TESTE.md` — casos planejados para a avaliação M3.
- `relatorios/` — resultados de testes isolados anteriores e da auditoria atual.

**Histórico de numeração:** os nomes 1.1–1.6 designavam iterações de desenvolvimento anteriores à primeira versão consolidada. A 1.0.0 não remove funcionalidades da antiga 1.6.0; estabelece o início do versionamento de lançamento. Nenhum código foi publicado automaticamente.
