-- OUninibusvali v1.6.0: cancelamentos voluntários auditáveis.
-- Executar APÓS as migrações anteriores, com backup e sem transações concorrentes.
-- Mantém todas as linhas existentes na tabela reservas.
BEGIN;
ALTER TABLE reservas ADD COLUMN IF NOT EXISTS cancelada_em TIMESTAMPTZ NULL;
ALTER TABLE reservas DROP CONSTRAINT IF EXISTS uq_reserva_aluno_viagem;
CREATE UNIQUE INDEX IF NOT EXISTS uq_reserva_aluno_viagem_ativa
    ON reservas (aluno_id, viagem_id) WHERE cancelada_em IS NULL;
CREATE INDEX IF NOT EXISTS ix_reservas_cancelada_em ON reservas(cancelada_em);
COMMIT;
