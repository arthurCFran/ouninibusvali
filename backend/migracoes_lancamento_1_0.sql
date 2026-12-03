-- Correção incremental para instalações que já aplicaram 1.3–1.6.
-- Execute somente DEPOIS das migrações anteriores, com backup e escrita pausada.
-- Não remove registros: descarta apenas o índice antigo que bloqueia substituições.
BEGIN;
DROP INDEX IF EXISTS uq_viagem_rota_dia_turno;
CREATE UNIQUE INDEX IF NOT EXISTS uq_viagem_rota_dia_turno_ativa
    ON viagens (rota_id, data_servico, turno)
    WHERE status <> 'cancelada';
COMMIT;
