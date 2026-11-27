-- UTI LIKE | 013 | CHECKOUT - eventos de compra simulada local
-- Estrutura isolada: nao representa pedido pago, saldo ou comissao financeira.
-- Executar somente no PostgreSQL local autorizado, apos backup. Nunca executar em Neon/producao.
BEGIN;

CREATE TABLE IF NOT EXISTS public.checkout_simulacoes_homologacao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chave_idempotencia UUID NOT NULL UNIQUE,
  usuario TEXT NOT NULL,
  perfil TEXT NOT NULL DEFAULT 'admin' CHECK (perfil='admin'),
  produto_id TEXT NOT NULL CHECK (produto_id='produto-teste'),
  quantidade INTEGER NOT NULL CHECK (quantidade BETWEEN 1 AND 99),
  valor_unitario NUMERIC(14,2) NOT NULL CHECK (valor_unitario=100.00),
  total NUMERIC(14,2) NOT NULL CHECK (total>=0),
  referencia TEXT NOT NULL DEFAULT 'admin',
  afiliado_usuario TEXT NOT NULL DEFAULT 'admin',
  atribuicao JSONB NOT NULL DEFAULT '{}'::jsonb,
  comissoes_teste JSONB,
  evento TEXT NOT NULL DEFAULT 'pagamento_simulado_aprovado' CHECK (evento='pagamento_simulado_aprovado'),
  cobranca_real BOOLEAN NOT NULL DEFAULT false CHECK (cobranca_real=false),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS checkout_simulacoes_homologacao_usuario_idx
  ON public.checkout_simulacoes_homologacao(usuario, criado_em DESC);

COMMIT;
