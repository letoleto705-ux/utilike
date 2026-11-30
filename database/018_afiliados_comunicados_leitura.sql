-- UTI LIKE | 018 | Reconhecimento individual de comunicados por afiliado.
-- Migration preparada para homologação; não executada automaticamente.
BEGIN;

ALTER TABLE public.notificacoes_afiliados
  ADD COLUMN IF NOT EXISTS expira_em TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS notificacoes_afiliados_ativas_expiracao_idx
  ON public.notificacoes_afiliados (ativa, expira_em, data_criacao DESC);

CREATE TABLE IF NOT EXISTS public.afiliado_notificacao_leituras (
  notificacao_id INTEGER NOT NULL REFERENCES public.notificacoes_afiliados(id) ON DELETE CASCADE,
  afiliado_id TEXT NOT NULL REFERENCES public.afiliados(id) ON DELETE CASCADE,
  reconhecido_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (notificacao_id, afiliado_id)
);

CREATE INDEX IF NOT EXISTS afiliado_notificacao_leituras_afiliado_idx
  ON public.afiliado_notificacao_leituras (afiliado_id, reconhecido_em DESC);

COMMIT;
