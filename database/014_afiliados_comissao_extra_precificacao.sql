-- UTI LIKE | 014 | Precificação central e Comissão Extra do gatilho AFILIADOS.
-- Migration aditiva, local primeiro. Não executar automaticamente nem em Neon/produção.
BEGIN;

CREATE TABLE IF NOT EXISTS public.precificacao_auditoria (
  id BIGSERIAL PRIMARY KEY,
  administrador_usuario TEXT NOT NULL,
  valor_anterior JSONB NOT NULL DEFAULT '{}'::jsonb,
  valor_novo JSONB NOT NULL DEFAULT '{}'::jsonb,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.afiliado_comissao_extra_campanhas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  identificador TEXT NOT NULL UNIQUE,
  inicio_em TIMESTAMPTZ NOT NULL,
  termino_em TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'DESATIVADA' CHECK (status IN ('ATIVA','DESATIVADA')),
  percentual_extra NUMERIC(7,2) NOT NULL CHECK (percentual_extra >= 0 AND percentual_extra <= 100),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  criado_por TEXT NOT NULL,
  atualizado_por TEXT NOT NULL,
  CHECK (termino_em > inicio_em)
);
CREATE INDEX IF NOT EXISTS afiliado_comissao_extra_vigencia_idx
  ON public.afiliado_comissao_extra_campanhas(status, inicio_em, termino_em);

ALTER TABLE public.afiliado_alocacoes_comissao ADD COLUMN IF NOT EXISTS tipo_comissao TEXT NOT NULL DEFAULT 'normal';
ALTER TABLE public.afiliado_alocacoes_comissao ADD COLUMN IF NOT EXISTS percentual_aplicado NUMERIC(7,2);
ALTER TABLE public.afiliado_alocacoes_comissao ADD COLUMN IF NOT EXISTS campanha_extra_id UUID;

COMMIT;
