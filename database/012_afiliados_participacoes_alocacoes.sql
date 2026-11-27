-- UTI LIKE | 012 | Gatilho AFILIADOS - participações, reingresso e alocação auditável.
-- Preparada para revisão. NÃO executar automaticamente e NÃO executar em Neon/produção.
BEGIN;

CREATE TABLE IF NOT EXISTS public.uti_like_migrations (
  id TEXT PRIMARY KEY,
  checksum TEXT NOT NULL,
  ambiente TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('aplicada','verificada_existente')),
  executada_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Mantém a pessoa/conta separada de cada participação comercial.
CREATE TABLE IF NOT EXISTS public.afiliado_participacoes (
  id TEXT PRIMARY KEY,
  afiliado_id TEXT NOT NULL,
  cpf_normalizado TEXT NOT NULL,
  usuario TEXT NOT NULL,
  patrocinador_id TEXT NOT NULL DEFAULT 'admin',
  status TEXT NOT NULL DEFAULT 'EM_ANALISE' CHECK (status IN ('EM_ANALISE','ATIVO','SUSPENSO','DESATIVADO','EXCLUIDO','ENCERRADO')),
  motivo_status TEXT NOT NULL DEFAULT '',
  iniciado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  encerrado_em TIMESTAMPTZ,
  elegivel_a_partir_de TIMESTAMPTZ,
  criado_por TEXT NOT NULL DEFAULT 'sistema',
  UNIQUE (id),
  UNIQUE (afiliado_id, id)
);
CREATE INDEX IF NOT EXISTS afiliado_participacoes_cpf_idx ON public.afiliado_participacoes(cpf_normalizado);
CREATE INDEX IF NOT EXISTS afiliado_participacoes_status_idx ON public.afiliado_participacoes(status);
CREATE UNIQUE INDEX IF NOT EXISTS afiliado_participacao_ativa_cpf_idx ON public.afiliado_participacoes(cpf_normalizado) WHERE status IN ('EM_ANALISE','ATIVO','SUSPENSO','DESATIVADO');

-- Backfill determinístico: somente afiliados já existentes, usando o ID e o patrocinador originais.
INSERT INTO public.afiliado_participacoes (id,afiliado_id,cpf_normalizado,usuario,patrocinador_id,status,motivo_status,iniciado_em,elegivel_a_partir_de,criado_por)
SELECT a.id,a.id,regexp_replace(a.cpf,'\\D','','g'),a.usuario,a.patrocinador_id,
  CASE WHEN upper(a.status) IN ('ATIVO','APROVADO') THEN 'ATIVO'
       WHEN upper(a.status) IN ('PENDENTE','EM_ANALISE') THEN 'EM_ANALISE'
       WHEN upper(a.status)='SUSPENSO' THEN 'SUSPENSO'
       WHEN upper(a.status)='EXCLUIDO' THEN 'EXCLUIDO'
       ELSE 'DESATIVADO' END,
  COALESCE(a.status_motivo,''),COALESCE(a.criado_em,now()),
  CASE WHEN upper(a.status) IN ('ATIVO','APROVADO') THEN COALESCE(a.aprovado_em,a.criado_em,now()) ELSE NULL END,
  'migration-012'
FROM public.afiliados a
WHERE NOT EXISTS (SELECT 1 FROM public.afiliado_participacoes p WHERE p.id=a.id);

-- Um registro por pedido, posição e evento; preserva status e beneficiário históricos.
CREATE TABLE IF NOT EXISTS public.afiliado_alocacoes_comissao (
  id BIGSERIAL PRIMARY KEY,
  pedido_id TEXT NOT NULL,
  posicao SMALLINT NOT NULL CHECK (posicao BETWEEN 1 AND 3),
  afiliado_original_id TEXT,
  afiliado_original_usuario TEXT,
  beneficiario_tipo TEXT NOT NULL CHECK (beneficiario_tipo IN ('afiliado','central')),
  beneficiario_id TEXT,
  beneficiario_usuario TEXT,
  valor NUMERIC(14,2) NOT NULL CHECK (valor >= 0),
  regra_versao TEXT NOT NULL DEFAULT 'afiliados-v1',
  status_evento TEXT NOT NULL DEFAULT 'ATIVO',
  motivo_substituicao TEXT NOT NULL DEFAULT '',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (pedido_id, posicao)
);
CREATE INDEX IF NOT EXISTS afiliado_alocacoes_pedido_idx ON public.afiliado_alocacoes_comissao(pedido_id);
CREATE INDEX IF NOT EXISTS afiliado_alocacoes_beneficiario_idx ON public.afiliado_alocacoes_comissao(beneficiario_usuario, criado_em DESC);

COMMIT;
