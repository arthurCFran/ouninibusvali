-- OUninibusvali 1.3: grade administrada, coleta escolhida e progresso por etapas.
-- Faça backup antes de executar no SQL Editor do Supabase.
-- Migração incremental: exige que migracoes_m3.sql (1.1 e 1.2) tenha sido aplicada.
-- NÃO atribui turno artificialmente a grades ou viagens anteriores.
BEGIN;
ALTER TABLE viagens ADD COLUMN IF NOT EXISTS turno VARCHAR(12);
ALTER TABLE viagens ADD COLUMN IF NOT EXISTS data_servico DATE;
ALTER TABLE viagens DROP CONSTRAINT IF EXISTS ck_viagem_turno;
ALTER TABLE viagens ADD CONSTRAINT ck_viagem_turno CHECK (turno IN ('matutino','noturno') OR turno IS NULL);
CREATE UNIQUE INDEX IF NOT EXISTS uq_viagem_rota_dia_turno
    ON viagens (rota_id, data_servico, turno)
    WHERE data_servico IS NOT NULL AND turno IS NOT NULL;
ALTER TABLE grade_semanal ADD COLUMN IF NOT EXISTS turno VARCHAR(12);
ALTER TABLE grade_semanal DROP CONSTRAINT IF EXISTS uq_grade_aluno_dia;
ALTER TABLE grade_semanal DROP CONSTRAINT IF EXISTS ck_grade_turno;
ALTER TABLE grade_semanal ADD CONSTRAINT ck_grade_turno CHECK (turno IN ('matutino','noturno') OR turno IS NULL);
CREATE UNIQUE INDEX IF NOT EXISTS uq_grade_aluno_dia_turno
    ON grade_semanal (aluno_id, dia_semana, turno) WHERE turno IS NOT NULL;
ALTER TABLE reservas ADD COLUMN IF NOT EXISTS parada_id INTEGER;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='fk_reservas_parada_id') THEN
    ALTER TABLE reservas ADD CONSTRAINT fk_reservas_parada_id
      FOREIGN KEY(parada_id) REFERENCES paradas_rota(id) ON DELETE RESTRICT;
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS ix_reservas_parada_id ON reservas (parada_id);
ALTER TABLE reservas ADD COLUMN IF NOT EXISTS chegou_ponto_em TIMESTAMPTZ;
ALTER TABLE reservas ADD COLUMN IF NOT EXISTS embarque_sinalizado_em TIMESTAMPTZ;
COMMIT;
-- DADOS LEGADOS: linhas sem turno e reservas sem parada continuam preservadas.
-- A prefeitura deve cadastrar dia+turno dos estudantes e ajustar viagens anteriores.
-- Novas reservas exigem ponto de coleta explícito. Nunca atribua pontos fictícios.
