-- UTI LIKE | 022 | Compatibilidade incremental do catálogo CJ.
-- Somente acrescenta colunas exigidas pelo contrato atual do tradutor/publicador.
-- Não cria produtos, não importa dados e não altera Neon/Render.
BEGIN;

ALTER TABLE public.cj_produtos ADD COLUMN IF NOT EXISTS nome_ptbr TEXT;
ALTER TABLE public.cj_produtos ADD COLUMN IF NOT EXISTS descricao_ptbr TEXT;
ALTER TABLE public.cj_produtos ADD COLUMN IF NOT EXISTS idioma_origem TEXT NOT NULL DEFAULT 'en';
ALTER TABLE public.cj_produtos ADD COLUMN IF NOT EXISTS status_traducao TEXT;
ALTER TABLE public.cj_produtos ADD COLUMN IF NOT EXISTS traduzido_em TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS cj_produtos_traducao_idx
  ON public.cj_produtos(status_traducao, traduzido_em)
  WHERE status_traducao IS NOT NULL;

COMMIT;
