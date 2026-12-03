-- Consulta somente leitura: verificação pré e pós-migração OUninibusvali 1.0.0.
-- Nenhuma linha é alterada. Leia o resultado antes de executar migrações.
SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND ((table_name = 'usuarios' AND column_name IN
      ('matricula_academica', 'matricula_funcional', 'bairro', 'sessao_versao'))
    OR (table_name = 'viagens' AND column_name IN
      ('turno', 'data_servico', 'status', 'cancelada_em'))
    OR (table_name = 'reservas' AND column_name IN
      ('cancelada_em', 'parada_id', 'embarcou_em', 'faltou_em')))
ORDER BY table_name, column_name;

SELECT tablename, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('viagens', 'reservas')
  AND indexname IN (
    'uq_viagem_rota_dia_turno', 'uq_viagem_rota_dia_turno_ativa',
    'uq_reserva_aluno_viagem_ativa'
  )
ORDER BY tablename, indexname;

SELECT to_regclass('public.avisos') AS avisos,
       to_regclass('public.paradas_rota') AS paradas_rota,
       to_regclass('public.correcoes_presenca') AS correcoes_presenca;
