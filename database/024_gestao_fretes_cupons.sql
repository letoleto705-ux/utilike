-- UTI LIKE: GESTAO DE FRETES E CUPONS (migration incremental)
-- Executar somente em utilike_local apos backup, autorizacao administrativa e homologacao.
-- Nao altera Neon ou Render automaticamente.
BEGIN;

CREATE TABLE IF NOT EXISTS public.uk_frete_modalidades (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 modalidade TEXT NOT NULL CHECK(modalidade IN (
  'fornecedor_gratis','incorporado_preco','cobrado_separadamente',
  'calculado_cep','subsidiado_parcial','subsidiado_integral'
 )),
 nome TEXT NOT NULL,
 ativo BOOLEAN NOT NULL DEFAULT TRUE,
 referencia_cents INTEGER NOT NULL DEFAULT 0 CHECK(referencia_cents >= 0),
 subsidio_cents INTEGER NOT NULL DEFAULT 0 CHECK(subsidio_cents >= 0),
 custo_interno_cents INTEGER,
 observacao TEXT NOT NULL DEFAULT '',
 criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
 atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uk_frete_modalidade_uidx
 ON public.uk_frete_modalidades(modalidade);

CREATE TABLE IF NOT EXISTS public.uk_cupom_campanhas (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 nome_campanha TEXT NOT NULL,
 nome_comercial TEXT NOT NULL,
 codigo TEXT NOT NULL,
 descricao TEXT NOT NULL DEFAULT '',
 tipo_beneficio TEXT NOT NULL CHECK(tipo_beneficio IN (
  'frete_integral','frete_percentual','frete_valor','frete_reduzido',
  'produto_percentual','produto_valor','primeira_compra','recompra','retorno','exclusivo'
 )),
 valor_cents INTEGER,
 percentual NUMERIC(7,4),
 compra_minima_cents INTEGER NOT NULL DEFAULT 0 CHECK(compra_minima_cents >= 0),
 desconto_maximo_cents INTEGER,
 quantidade_total INTEGER CHECK(quantidade_total IS NULL OR quantidade_total >= 0),
 limite_por_cliente INTEGER NOT NULL DEFAULT 1 CHECK(limite_por_cliente >= 0),
 limite_utilizacoes_cliente INTEGER NOT NULL DEFAULT 1 CHECK(limite_utilizacoes_cliente >= 0),
 publico_beneficiado TEXT NOT NULL DEFAULT 'todos',
 publicacao_status TEXT NOT NULL DEFAULT 'rascunho'
  CHECK(publicacao_status IN ('rascunho','programado','ativo','desativado','esgotado','expirado','arquivado')),
 distribuicao TEXT NOT NULL DEFAULT 'publica'
  CHECK(distribuicao IN ('publica','automatica','individual','codigo','coletiva')),
 acumula BOOLEAN NOT NULL DEFAULT FALSE,
 orcamento_cents INTEGER CHECK(orcamento_cents IS NULL OR orcamento_cents >= 0),
 inicio_em TIMESTAMPTZ,
 termino_em TIMESTAMPTZ,
 vigencia_indeterminada BOOLEAN NOT NULL DEFAULT FALSE,
 condicoes TEXT NOT NULL DEFAULT '',
 quantidade_compras INTEGER,
 dias_inatividade INTEGER,
 excluido_em TIMESTAMPTZ,
 criado_por TEXT NOT NULL DEFAULT 'admin',
 criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
 atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uk_cupom_codigo_uidx
 ON public.uk_cupom_campanhas(lower(codigo)) WHERE excluido_em IS NULL;
CREATE INDEX IF NOT EXISTS uk_cupom_status_vigencia_idx
 ON public.uk_cupom_campanhas(publicacao_status,inicio_em,termino_em);

CREATE TABLE IF NOT EXISTS public.uk_cupom_produtos (
 campanha_id UUID NOT NULL REFERENCES public.uk_cupom_campanhas(id) ON DELETE CASCADE,
 produto_id TEXT NOT NULL,
 variacao_id TEXT NOT NULL DEFAULT '',
 PRIMARY KEY(campanha_id,produto_id,variacao_id)
);

CREATE TABLE IF NOT EXISTS public.uk_cupom_categorias (
 campanha_id UUID NOT NULL REFERENCES public.uk_cupom_campanhas(id) ON DELETE CASCADE,
 categoria TEXT NOT NULL,
 PRIMARY KEY(campanha_id,categoria)
);

CREATE TABLE IF NOT EXISTS public.uk_cupom_clientes (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 campanha_id UUID NOT NULL REFERENCES public.uk_cupom_campanhas(id) ON DELETE CASCADE,
 perfil TEXT NOT NULL DEFAULT 'cliente',
 usuario TEXT NOT NULL,
 quantidade_disponivel INTEGER NOT NULL DEFAULT 1 CHECK(quantidade_disponivel >= 0),
 quantidade_reservada INTEGER NOT NULL DEFAULT 0 CHECK(quantidade_reservada >= 0),
 quantidade_utilizada INTEGER NOT NULL DEFAULT 0 CHECK(quantidade_utilizada >= 0),
 concedido_em TIMESTAMPTZ NOT NULL DEFAULT now(),
 atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
 validade_individual_em TIMESTAMPTZ,
 UNIQUE(campanha_id,perfil,usuario)
);

CREATE TABLE IF NOT EXISTS public.uk_cupom_reservas (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 campanha_id UUID NOT NULL REFERENCES public.uk_cupom_campanhas(id),
 carteira_id UUID NOT NULL REFERENCES public.uk_cupom_clientes(id),
 pedido_id UUID,
 chave_idempotencia UUID,
 quantidade INTEGER NOT NULL DEFAULT 1 CHECK(quantidade >= 1),
 status TEXT NOT NULL CHECK(status IN ('reservada','utilizada','liberada','expirada','cancelada','reembolsada')),
 reserva_expira_em TIMESTAMPTZ NOT NULL,
 criada_em TIMESTAMPTZ NOT NULL DEFAULT now(),
 atualizada_em TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE(chave_idempotencia,campanha_id)
);

CREATE TABLE IF NOT EXISTS public.uk_cupom_utilizacoes (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 reserva_id UUID REFERENCES public.uk_cupom_reservas(id),
 campanha_id UUID NOT NULL REFERENCES public.uk_cupom_campanhas(id),
 carteira_id UUID NOT NULL REFERENCES public.uk_cupom_clientes(id),
 pedido_id UUID,
 perfil TEXT NOT NULL,
 usuario TEXT NOT NULL,
 produto_subtotal_cents INTEGER NOT NULL DEFAULT 0,
 frete_original_cents INTEGER NOT NULL DEFAULT 0,
 desconto_produto_cents INTEGER NOT NULL DEFAULT 0,
 desconto_frete_cents INTEGER NOT NULL DEFAULT 0,
 frete_final_cents INTEGER NOT NULL DEFAULT 0,
 total_final_cents INTEGER NOT NULL DEFAULT 0,
 status TEXT NOT NULL CHECK(status IN ('reservada','utilizada','liberada','cancelada','reembolsada')),
 criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
 atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS uk_cupom_util_cliente_idx
 ON public.uk_cupom_utilizacoes(perfil,usuario,criado_em DESC);
CREATE INDEX IF NOT EXISTS uk_cupom_util_pedido_idx
 ON public.uk_cupom_utilizacoes(pedido_id);

CREATE TABLE IF NOT EXISTS public.uk_cupom_historico (
 id BIGSERIAL PRIMARY KEY,
 campanha_id UUID,
 carteira_id UUID,
 pedido_id UUID,
 perfil TEXT,
 usuario TEXT,
 acao TEXT NOT NULL,
 detalhes JSONB NOT NULL DEFAULT '{}'::jsonb,
 administrador_usuario TEXT,
 criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMIT;
