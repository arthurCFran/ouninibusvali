# Diagnóstico e rastreabilidade — OUninibusvali M3

**Fontes:** relatório de UX OUninibusvali fornecido no projeto, enunciado da M3 (Testes), repositório GitHub do aplicativo (commit de referência em novembro/2026) e código refatorado das três aplicações.

| Requisito do UX | Implementação entregue | Verificação possível |
|---|---|---|
| Cadastro autônomo do estudante | Formulário Android/iOS, CPF, matrícula acadêmica, bairro e upload PDF | Teste de cadastro/login/PDF |
| Aprovação pelo município | Lista de pendentes, visualização protegida do PDF, aprovação/rejeição | Testes API e sessão WEB |
| Renovação semestral | `comprovante_valido_ate`, reenvio e nova análise | Testes de data e aprovação |
| Cadastro de motorista pela prefeitura | Registro com matrícula funcional e senha | Testes de POST protegido |
| Agentes administrativos e hierarquia | `supervisor` gerencia novos agentes e promoção | Testes de autorização |
| Cadastro de ônibus | Placa única, lotação e edição | Testes de POST/PATCH |
| Gestão de rotas | Origem/destino, cadastro e edição; coordenadas opcionais na API | Testes de CRUD |
| Gestão de viagens | Data/hora, ônibus, motorista, vagas e status | Testes de cadastro de viagem |
| Reserva com antecedência | Bloqueio com menos de 12h e transação com lock | Testes de limite |
| Evitar duplicidade/superlotação | Índice único e contagem com lock de viagem no PostgreSQL | Testes de reserva |
| Agenda/calendário | Próximos 14 dias e abas de reservas | Verificação no APK |
| Grade acadêmica | Grade semanal autodeclarada; não há integração oficial | Teste de API; limitações documentadas |
| Exceção TCC e outras | Solicitação com PDF e decisão do agente | Teste de integração |
| Lista de passageiros do motorista | Consulta por viagem e bairro | Teste de integração |
| Acompanhar percurso | GPS opt-in, atualizado em primeiro plano, link para Google Maps | Teste com celular físico |

## Principais correções arquiteturais

- Visual separado de serviços de API nas partes WEB e mobile.
- Identificação acadêmica e funcional independentes, sem reutilizar um mesmo campo.
- Proteção de operações municipais, perfil de motorista e lista de passageiros.
- Bloqueio de reserva duplicada ou acima da lotação e reservas fora da grade sem exceção.
- Evita consultas N+1 na listagem de viagens usando consultas por lote.
- Comunicação do backend com o banco online permanece por variáveis de ambiente.

## Lacunas reconhecidas

1. Integração com UNIVALI para grade e frequência *não existe*; não simular validação oficial.
2. Integração nativa de mapa completo e ETA dependem de infraestrutura geográfica adicional.
3. Credenciais administrativas iniciais exigem boas práticas de provisionamento; não há recuperação de senha ou MFA.
4. Auditoria e política de retenção de PDFs/CPF exigem tratamento LGPD antes de uso municipal real.
5. A versão fonte entregue deve ser compilada/deployada e testada com dados fictícios após aplicar a migração.

## Testes M3

Executados localmente em ambiente isolado: Pytest, SQLAlchemy/SQLite e FastAPI TestClient. Relatórios XML/HTML disponíveis em `relatorios/`.

Ainda a executar pelo grupo: teste em APK novo, testes E2E gravados, usabilidade com 3 pessoas, varredura de segurança, performance/carga controladas, relatórios de defeitos e entrega final AVA. **Nunca utilizar evidência fabricada.**
