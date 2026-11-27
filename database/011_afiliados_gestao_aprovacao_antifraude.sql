-- UTI LIKE | 011 | Gatilho AFILIADOS - gestão, aprovação e antifraude.
-- Migração aditiva e incremental. Não cria dados de demonstração, pedidos ou comissões.
-- Executar somente no PostgreSQL autorizado do ambiente local após backup.
BEGIN;

ALTER TABLE public.afiliados ADD COLUMN IF NOT EXISTS status_motivo TEXT NOT NULL DEFAULT '';
ALTER TABLE public.afiliados ADD COLUMN IF NOT EXISTS solicitacao_em TIMESTAMPTZ;
ALTER TABLE public.afiliados ADD COLUMN IF NOT EXISTS aprovado_por TEXT;
ALTER TABLE public.afiliados ADD COLUMN IF NOT EXISTS desativado_em TIMESTAMPTZ;
ALTER TABLE public.afiliados ADD COLUMN IF NOT EXISTS desativado_por TEXT;
ALTER TABLE public.afiliados ADD COLUMN IF NOT EXISTS termos_versao TEXT NOT NULL DEFAULT '';
ALTER TABLE public.afiliados ADD COLUMN IF NOT EXISTS termos_aceitos_em TIMESTAMPTZ;
ALTER TABLE public.afiliados ADD COLUMN IF NOT EXISTS patrocinador_origem TEXT NOT NULL DEFAULT 'central';
ALTER TABLE public.afiliados ADD COLUMN IF NOT EXISTS patrocinador_registrado_em TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS afiliados_status_idx ON public.afiliados(status, criado_em DESC);
CREATE INDEX IF NOT EXISTS afiliados_patrocinador_idx ON public.afiliados(patrocinador_id);

CREATE TABLE IF NOT EXISTS public.afiliado_auditoria (
  id BIGSERIAL PRIMARY KEY,
  afiliado_id TEXT NOT NULL,
  administrador_usuario TEXT NOT NULL,
  acao TEXT NOT NULL,
  status_anterior TEXT,
  status_novo TEXT,
  motivo TEXT NOT NULL DEFAULT '',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS afiliado_auditoria_afiliado_idx ON public.afiliado_auditoria(afiliado_id, criado_em DESC);

CREATE TABLE IF NOT EXISTS public.afiliado_termos_aceites (
  id BIGSERIAL PRIMARY KEY,
  afiliado_id TEXT NOT NULL,
  usuario TEXT NOT NULL,
  versao TEXT NOT NULL,
  aceito_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  evidencia TEXT NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX IF NOT EXISTS afiliado_termos_aceite_unico_idx ON public.afiliado_termos_aceites(afiliado_id, versao);

CREATE TABLE IF NOT EXISTS public.afiliado_comissoes_controle (
  id BIGSERIAL PRIMARY KEY,
  pedido_id TEXT NOT NULL,
  afiliado_usuario TEXT NOT NULL,
  geracao TEXT NOT NULL CHECK (geracao IN ('direta','patrocinador','avo')),
  valor NUMERIC(14,2) NOT NULL CHECK (valor >= 0),
  situacao TEXT NOT NULL DEFAULT 'pendente' CHECK (situacao IN ('pendente','analise','aprovada','rejeitada','estornada','paga')),
  motivos JSONB NOT NULL DEFAULT '[]'::jsonb,
  decidido_por TEXT,
  decidido_em TIMESTAMPTZ,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(pedido_id, afiliado_usuario, geracao)
);
CREATE INDEX IF NOT EXISTS afiliado_comissoes_controle_situacao_idx ON public.afiliado_comissoes_controle(situacao, criado_em DESC);

CREATE TABLE IF NOT EXISTS public.afiliado_risco_pedido (
  id BIGSERIAL PRIMARY KEY,
  pedido_id TEXT NOT NULL UNIQUE,
  motivos JSONB NOT NULL DEFAULT '[]'::jsonb,
  situacao TEXT NOT NULL DEFAULT 'analise' CHECK (situacao IN ('analise','aprovado','rejeitado')),
  decidido_por TEXT,
  decidido_em TIMESTAMPTZ,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.notificacoes_afiliados ADD COLUMN IF NOT EXISTS lida_em TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS notificacoes_afiliados_destinatario_idx ON public.notificacoes_afiliados(destinatario_usuario, data_criacao DESC);

COMMIT;
