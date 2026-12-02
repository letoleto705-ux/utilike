BEGIN;
-- Reutiliza public.uk_recuperacoes, uk_identidades e uk_notificacoes da migration 010 de referências UK.
-- Antes de aplicar, confirme a existência dessas relações em utilike_local.
ALTER TABLE public.uk_recuperacoes
  ALTER COLUMN usuario DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS referencia_hash text,
  ADD COLUMN IF NOT EXISTS estado text CHECK (estado IN (
    'aguardando','autorizada','validada','concluida','rejeitada','expirada','cancelada'
  )),
  ADD COLUMN IF NOT EXISTS perfil text,
  ADD COLUMN IF NOT EXISTS tentativas integer NOT NULL DEFAULT 0 CHECK (tentativas BETWEEN 0 AND 5),
  ADD COLUMN IF NOT EXISTS autorizacao_hash text,
  ADD COLUMN IF NOT EXISTS autorizacao_expira_em timestamptz,
  ADD COLUMN IF NOT EXISTS historico jsonb NOT NULL DEFAULT '[]'::jsonb;
CREATE UNIQUE INDEX IF NOT EXISTS uk_recuperacoes_referencia_uidx
  ON public.uk_recuperacoes (referencia_hash) WHERE referencia_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS uk_recuperacoes_fila_idx
  ON public.uk_recuperacoes (criado_em DESC) WHERE estado IS NOT NULL AND usuario IS NOT NULL;
COMMIT;
