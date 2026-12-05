ALTER TABLE public.recuperacoes_acesso
    ADD COLUMN IF NOT EXISTS tentativas_invalidas integer NOT NULL DEFAULT 0;
