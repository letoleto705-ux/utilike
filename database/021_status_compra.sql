-- UTI LIKE | 021 | Status da Compra: acompanhamento, remessas e auditoria.
-- Aditiva e transacional. Não cria pedidos, pagamentos ou comissões.
BEGIN;

CREATE SEQUENCE IF NOT EXISTS checkout_uk.status_compra_numero_seq;

CREATE TABLE IF NOT EXISTS checkout_uk.status_compra_pedidos (
  pedido_id UUID PRIMARY KEY REFERENCES checkout_uk.pedidos(id) ON DELETE RESTRICT,
  numero_publico TEXT NOT NULL UNIQUE,
  pagamento_status TEXT NOT NULL DEFAULT 'AGUARDANDO_PAGAMENTO' CHECK (pagamento_status IN ('AGUARDANDO_PAGAMENTO','EM_PROCESSAMENTO','APROVADO','RECUSADO','EXPIRADO','CANCELADO','REEMBOLSO_PARCIAL','REEMBOLSO_INTEGRAL','CONTESTACAO')),
  logistica_status TEXT NOT NULL DEFAULT 'AGUARDANDO_PAGAMENTO' CHECK (logistica_status IN ('AGUARDANDO_PAGAMENTO','PAGAMENTO_CONFIRMADO','AGUARDANDO_FORNECEDOR','ENCAMINHADO_FORNECEDOR','EM_PREPARACAO','EMBALAGEM','AGUARDANDO_POSTAGEM','POSTADO','EM_TRANSPORTE','SAIU_PARA_ENTREGA','ENTREGUE','CONCLUIDO','ATRASADO','OCORRENCIA','ENTREGA_NAO_REALIZADA','CANCELAMENTO_SOLICITADO','CANCELADO','DEVOLUCAO_SOLICITADA','EM_DEVOLUCAO','DEVOLVIDO','REEMBOLSO_PENDENTE','REEMBOLSADO')),
  comprador_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  atribuicao_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  politica_financeira_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  versao BIGINT NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS status_compra_pedidos_logistica_idx ON checkout_uk.status_compra_pedidos(logistica_status, atualizado_em DESC);
CREATE INDEX IF NOT EXISTS status_compra_pedidos_pagamento_idx ON checkout_uk.status_compra_pedidos(pagamento_status, atualizado_em DESC);

CREATE TABLE IF NOT EXISTS checkout_uk.status_compra_eventos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), pedido_id UUID NOT NULL REFERENCES checkout_uk.pedidos(id) ON DELETE RESTRICT,
  estado_anterior TEXT, estado_novo TEXT NOT NULL, origem TEXT NOT NULL, descricao_publica TEXT NOT NULL DEFAULT '',
  identificador_externo TEXT, observacao_interna TEXT NOT NULL DEFAULT '', criado_por TEXT NOT NULL, criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  evento_chave TEXT NOT NULL UNIQUE
);
CREATE INDEX IF NOT EXISTS status_compra_eventos_pedido_idx ON checkout_uk.status_compra_eventos(pedido_id, criado_em);

CREATE TABLE IF NOT EXISTS checkout_uk.status_compra_remessas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), pedido_id UUID NOT NULL REFERENCES checkout_uk.pedidos(id) ON DELETE RESTRICT,
  fornecedor TEXT NOT NULL DEFAULT '', item_ids JSONB NOT NULL DEFAULT '[]'::jsonb, numero_externo TEXT NOT NULL DEFAULT '',
  transportadora TEXT NOT NULL DEFAULT '', rastreamento TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'AGUARDANDO_FORNECEDOR',
  postado_em TIMESTAMPTZ, previsao_entrega TIMESTAMPTZ, entregue_em TIMESTAMPTZ, criado_em TIMESTAMPTZ NOT NULL DEFAULT now(), atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS status_compra_remessas_pedido_idx ON checkout_uk.status_compra_remessas(pedido_id, atualizado_em DESC);
CREATE INDEX IF NOT EXISTS status_compra_remessas_rastreamento_idx ON checkout_uk.status_compra_remessas(rastreamento) WHERE rastreamento <> '';

CREATE TABLE IF NOT EXISTS checkout_uk.status_compra_ocorrencias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), pedido_id UUID NOT NULL REFERENCES checkout_uk.pedidos(id) ON DELETE RESTRICT,
  tipo TEXT NOT NULL CHECK (tipo IN ('OCORRENCIA','CANCELAMENTO','DEVOLUCAO','REEMBOLSO')),
  situacao TEXT NOT NULL DEFAULT 'ABERTA', motivo TEXT NOT NULL, itens JSONB NOT NULL DEFAULT '[]'::jsonb,
  valor_afetado NUMERIC(14,2), evidencia TEXT NOT NULL DEFAULT '', responsavel TEXT NOT NULL, criado_em TIMESTAMPTZ NOT NULL DEFAULT now(), concluido_em TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS status_compra_ocorrencias_pedido_idx ON checkout_uk.status_compra_ocorrencias(pedido_id, criado_em DESC);

CREATE TABLE IF NOT EXISTS checkout_uk.status_compra_auditoria (
  id BIGSERIAL PRIMARY KEY, pedido_id UUID NOT NULL REFERENCES checkout_uk.pedidos(id) ON DELETE RESTRICT,
  acao TEXT NOT NULL, antes JSONB NOT NULL DEFAULT '{}'::jsonb, depois JSONB NOT NULL DEFAULT '{}'::jsonb,
  justificativa TEXT NOT NULL DEFAULT '', responsavel TEXT NOT NULL, criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS status_compra_auditoria_pedido_idx ON checkout_uk.status_compra_auditoria(pedido_id, criado_em DESC);

-- Compatibilidade: pedidos existentes ganham somente o acompanhamento inicial.
-- Nenhum pagamento, comissão ou evento logístico é inferido.
INSERT INTO checkout_uk.status_compra_pedidos(pedido_id, numero_publico, comprador_snapshot)
SELECT p.id,
       format('UK-%s-%s', to_char(p.criado_em AT TIME ZONE 'America/Sao_Paulo', 'YYYYMMDD'), lpad(nextval('checkout_uk.status_compra_numero_seq')::text, 6, '0')),
       jsonb_build_object('identidade', p.usuario, 'nome', p.nome_comprador, 'email', p.email_comprador, 'telefone', p.telefone_comprador, 'endereco', p.endereco_entrega)
FROM checkout_uk.pedidos p
WHERE NOT EXISTS (SELECT 1 FROM checkout_uk.status_compra_pedidos s WHERE s.pedido_id=p.id);
INSERT INTO checkout_uk.status_compra_eventos(pedido_id, estado_novo, origem, descricao_publica, criado_por, evento_chave)
SELECT s.pedido_id, s.logistica_status, 'migration-021', 'Pedido disponível no Status da Compra.', 'migration-021', 'pedido:'||s.pedido_id::text||':status-021'
FROM checkout_uk.status_compra_pedidos s
WHERE NOT EXISTS (SELECT 1 FROM checkout_uk.status_compra_eventos e WHERE e.pedido_id=s.pedido_id);

COMMIT;
