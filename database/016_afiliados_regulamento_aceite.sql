-- UTI LIKE | 016 | Regulamento versionado e aceite eletrônico de afiliados.
-- Aditiva. Aplicar somente no PostgreSQL local de homologação, após revisão.
-- Esta migration não insere minuta, não publica versão e não ativa usuários.
BEGIN;

CREATE TABLE IF NOT EXISTS public.afiliado_regulamentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_versao TEXT NOT NULL UNIQUE,
  titulo TEXT NOT NULL,
  conteudo TEXT NOT NULL DEFAULT '',
  conteudo_sha256 CHAR(64) NOT NULL DEFAULT '',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  publicado_em TIMESTAMPTZ,
  inicio_vigencia TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho','publicada','revogada','substituida')),
  aceite_obrigatorio BOOLEAN NOT NULL DEFAULT false,
  criado_por TEXT NOT NULL,
  publicado_por TEXT,
  CONSTRAINT afiliado_regulamento_publicado_consistente CHECK (
    status = 'rascunho' OR (publicado_em IS NOT NULL AND conteudo_sha256 <> '')
  )
);
CREATE UNIQUE INDEX IF NOT EXISTS afiliado_regulamento_vigente_idx
  ON public.afiliado_regulamentos (inicio_vigencia DESC)
  WHERE status = 'publicada' AND aceite_obrigatorio = true;

CREATE TABLE IF NOT EXISTS public.afiliado_regulamento_aceites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  afiliado_id TEXT NOT NULL,
  regulamento_id UUID NOT NULL REFERENCES public.afiliado_regulamentos(id),
  numero_versao TEXT NOT NULL,
  conteudo_sha256 CHAR(64) NOT NULL,
  aceito_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  mecanismo TEXT NOT NULL DEFAULT 'checkbox_declaracao_explicita',
  ip INET,
  user_agent TEXT NOT NULL DEFAULT '',
  checkbox_selecionado BOOLEAN NOT NULL DEFAULT false CHECK (checkbox_selecionado = true),
  situacao TEXT NOT NULL DEFAULT 'aceito' CHECK (situacao IN ('aceito','revogado')),
  UNIQUE (afiliado_id, regulamento_id)
);
CREATE INDEX IF NOT EXISTS afiliado_regulamento_aceites_afiliado_idx
  ON public.afiliado_regulamento_aceites (afiliado_id, aceito_em DESC);

CREATE TABLE IF NOT EXISTS public.afiliado_regulamento_auditoria (
  id BIGSERIAL PRIMARY KEY,
  regulamento_id UUID REFERENCES public.afiliado_regulamentos(id),
  afiliado_id TEXT,
  administrador_usuario TEXT,
  acao TEXT NOT NULL,
  detalhes JSONB NOT NULL DEFAULT '{}'::jsonb,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS afiliado_regulamento_auditoria_data_idx
  ON public.afiliado_regulamento_auditoria (criado_em DESC);

COMMIT;
