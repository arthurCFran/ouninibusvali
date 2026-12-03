-- OUninibusvali 1.4.0: migração incremental, executar após migrações 1.2 e 1.3.
-- IMPORTANTE: gerar backup antes; executar uma única vez no SQL Editor do Supabase.
-- Não altera reservas já realizadas, comprovantes nem a programação existente.
BEGIN;

ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS sessao_versao INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS troca_senha_obrigatoria BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS ck_usuario_status;
ALTER TABLE usuarios ADD CONSTRAINT ck_usuario_status
  CHECK (status IN ('pendente', 'aprovado', 'rejeitado', 'inativo'));

ALTER TABLE viagens
  ADD COLUMN IF NOT EXISTS cancelada_em TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS motivo_cancelamento VARCHAR(300);
ALTER TABLE viagens DROP CONSTRAINT IF EXISTS ck_viagem_status;
ALTER TABLE viagens ADD CONSTRAINT ck_viagem_status
  CHECK (status IN ('agendada', 'em_andamento', 'concluida', 'cancelada'));
-- Permite substituição de uma viagem cancelada sem excluir o histórico.
-- A versão 1.3 criou um ÍNDICE único, não uma constraint.
-- Remover o índice antigo permite cadastrar substituta após cancelamento.
DROP INDEX IF EXISTS uq_viagem_rota_dia_turno;
CREATE UNIQUE INDEX IF NOT EXISTS uq_viagem_rota_dia_turno_ativa
  ON viagens(rota_id, data_servico, turno) WHERE status <> 'cancelada';

ALTER TABLE reservas ADD COLUMN IF NOT EXISTS faltou_em TIMESTAMPTZ;
-- Histórico: marca ausência em viagens concluídas sem confirmação de embarque.
UPDATE reservas r SET faltou_em = NOW()
FROM viagens v
WHERE r.viagem_id = v.id AND v.status = 'concluida'
  AND r.embarcou_em IS NULL AND r.faltou_em IS NULL;

CREATE TABLE IF NOT EXISTS avisos (
  id SERIAL PRIMARY KEY,
  titulo VARCHAR(150) NOT NULL,
  mensagem VARCHAR(1000) NOT NULL,
  publico VARCHAR(20) NOT NULL DEFAULT 'todos',
  destinatario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
  viagem_id INTEGER REFERENCES viagens(id) ON DELETE SET NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT ck_aviso_publico CHECK (publico IN ('todos', 'aluno', 'motorista', 'agente'))
);
CREATE INDEX IF NOT EXISTS ix_avisos_destinatario_id ON avisos(destinatario_id);

CREATE TABLE IF NOT EXISTS avisos_leituras (
  id SERIAL PRIMARY KEY,
  aviso_id INTEGER NOT NULL REFERENCES avisos(id) ON DELETE CASCADE,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  lido_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_aviso_usuario UNIQUE (aviso_id, usuario_id)
);
CREATE INDEX IF NOT EXISTS ix_avisos_leituras_aviso_id ON avisos_leituras(aviso_id);
CREATE INDEX IF NOT EXISTS ix_avisos_leituras_usuario_id ON avisos_leituras(usuario_id);

CREATE TABLE IF NOT EXISTS recuperacoes_acesso (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  gerado_por INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  codigo_hash VARCHAR(64) NOT NULL UNIQUE,
  expira_em TIMESTAMPTZ NOT NULL,
  utilizado_em TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS ix_recuperacoes_acesso_usuario_id ON recuperacoes_acesso(usuario_id);

COMMIT;
