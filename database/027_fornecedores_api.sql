-- Dependência: catálogo public.config da aplicação. Aplicar com psql -1 -v ON_ERROR_STOP=1.
-- Para reverter, desative o módulo e mantenha estas tabelas para preservar o histórico.
-- Uma remoção posterior exige backup e migração dos vínculos ativos com public.config.
CREATE TABLE IF NOT EXISTS public.fornecedor_api_autorizacoes (
  fornecedor text PRIMARY KEY,
  credenciais bytea NOT NULL,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.fornecedor_api_estados (
  hash text PRIMARY KEY,
  fornecedor text NOT NULL,
  administrador text NOT NULL,
  expira_em timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS fornecedor_api_estados_expira_idx ON public.fornecedor_api_estados (expira_em);
CREATE TABLE IF NOT EXISTS public.fornecedor_api_produtos (
  fornecedor text NOT NULL,
  id_externo text NOT NULL,
  produto_id text UNIQUE,
  dados jsonb NOT NULL,
  revisao jsonb,
  versao bigint NOT NULL DEFAULT 1,
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (fornecedor, id_externo)
);
CREATE TABLE IF NOT EXISTS public.fornecedor_api_eventos (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  fornecedor text NOT NULL,
  id_externo text NOT NULL,
  acao text NOT NULL,
  administrador text NOT NULL,
  detalhes jsonb NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (fornecedor,id_externo) REFERENCES public.fornecedor_api_produtos(fornecedor,id_externo)
);
CREATE INDEX IF NOT EXISTS fornecedor_api_eventos_produto_idx ON public.fornecedor_api_eventos (fornecedor,id_externo,id DESC);
