-- OUninibusvali v1.5: trilha de auditoria das correções de presença.
-- Executar após as migrações anteriores, em ambiente de teste e com backup.
-- Não apaga reservas, comprovantes, funcionários ou viagens.
BEGIN;
CREATE TABLE IF NOT EXISTS correcoes_presenca (
    id SERIAL PRIMARY KEY,
    reserva_id INTEGER NOT NULL REFERENCES reservas(id) ON DELETE RESTRICT,
    agente_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    status_anterior VARCHAR(20) NOT NULL,
    status_novo VARCHAR(20) NOT NULL,
    motivo VARCHAR(300) NOT NULL,
    corrigida_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_correcao_status_anterior
        CHECK (status_anterior IN ('embarcou', 'faltou', 'sem_registro')),
    CONSTRAINT ck_correcao_status_novo
        CHECK (status_novo IN ('embarcou', 'faltou'))
);
CREATE INDEX IF NOT EXISTS ix_correcoes_presenca_reserva_id
    ON correcoes_presenca(reserva_id);
CREATE INDEX IF NOT EXISTS ix_correcoes_presenca_agente_id
    ON correcoes_presenca(agente_id);
COMMIT;
