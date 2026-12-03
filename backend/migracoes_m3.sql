-- Execute UMA VEZ no SQL Editor do Supabase ANTES de publicar o backend.
-- Não remove nem altera dados existentes e é idempotente.
BEGIN;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS bairro VARCHAR(100);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS supervisor BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS comprovante_valido_ate DATE;
-- Reconhece cadastros já aprovados até o fim do semestre atual.
UPDATE usuarios
SET comprovante_valido_ate = CASE WHEN EXTRACT(MONTH FROM CURRENT_DATE) <= 6
   THEN make_date(EXTRACT(YEAR FROM CURRENT_DATE)::INT, 6, 30)
   ELSE make_date(EXTRACT(YEAR FROM CURRENT_DATE)::INT, 12, 31) END
WHERE perfil = 'aluno' AND status = 'aprovado'
  AND comprovante_pdf IS NOT NULL AND comprovante_valido_ate IS NULL;
ALTER TABLE rotas ADD COLUMN IF NOT EXISTS latitude_origem DOUBLE PRECISION;
ALTER TABLE rotas ADD COLUMN IF NOT EXISTS longitude_origem DOUBLE PRECISION;
ALTER TABLE rotas ADD COLUMN IF NOT EXISTS latitude_destino DOUBLE PRECISION;
ALTER TABLE rotas ADD COLUMN IF NOT EXISTS longitude_destino DOUBLE PRECISION;
ALTER TABLE viagens ADD COLUMN IF NOT EXISTS motorista_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS ix_viagens_motorista_id ON viagens (motorista_id);
CREATE TABLE IF NOT EXISTS grade_semanal (
  id SERIAL PRIMARY KEY,
  aluno_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  dia_semana INTEGER NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),
  CONSTRAINT uq_grade_aluno_dia UNIQUE (aluno_id, dia_semana)
);
CREATE INDEX IF NOT EXISTS ix_grade_semanal_aluno_id ON grade_semanal(aluno_id);
CREATE TABLE IF NOT EXISTS solicitacoes_extras (
  id SERIAL PRIMARY KEY,
  aluno_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  viagem_id INTEGER NOT NULL REFERENCES viagens(id) ON DELETE RESTRICT,
  motivo VARCHAR(500) NOT NULL,
  comprovante_pdf BYTEA NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pendente'
    CHECK (status IN ('pendente', 'aprovado', 'rejeitado')),
  criada_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_extra_aluno_viagem UNIQUE (aluno_id, viagem_id)
);
CREATE INDEX IF NOT EXISTS ix_solicitacoes_extras_aluno_id ON solicitacoes_extras(aluno_id);
CREATE INDEX IF NOT EXISTS ix_solicitacoes_extras_viagem_id ON solicitacoes_extras(viagem_id);
CREATE TABLE IF NOT EXISTS posicoes_viagem (
  viagem_id INTEGER PRIMARY KEY REFERENCES viagens(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  atualizada_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- Promova EXPLICITAMENTE o agente responsável após revisar sua conta.
-- UPDATE usuarios SET supervisor = TRUE WHERE id = <ID_DO_AGENTE> AND perfil = 'agente';
COMMIT;


-- M3 1.2: paradas intermediárias e presença no embarque.
-- Pode ser reexecutada; não remove dados das tabelas existentes.
BEGIN;
CREATE TABLE IF NOT EXISTS paradas_rota (
    id SERIAL PRIMARY KEY,
    rota_id INTEGER NOT NULL REFERENCES rotas(id) ON DELETE CASCADE,
    ordem INTEGER NOT NULL CHECK (ordem > 0),
    nome VARCHAR(150) NOT NULL,
    bairro VARCHAR(100),
    minutos_apos_partida INTEGER NOT NULL DEFAULT 0 CHECK (minutos_apos_partida >= 0),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    CONSTRAINT uq_parada_rota_ordem UNIQUE (rota_id, ordem)
);
CREATE INDEX IF NOT EXISTS ix_paradas_rota_rota_id ON paradas_rota(rota_id);
ALTER TABLE reservas ADD COLUMN IF NOT EXISTS embarcou_em TIMESTAMPTZ;
COMMIT;
