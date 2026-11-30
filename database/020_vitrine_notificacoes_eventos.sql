BEGIN;
ALTER TABLE public.vitrine_notificacoes ADD COLUMN IF NOT EXISTS evento_chave TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS vitrine_notificacao_evento_unico_idx ON public.vitrine_notificacoes(cliente_id,evento_chave) WHERE evento_chave IS NOT NULL;
COMMIT;
