-- Central Financeira e Catraca. Sem seeds. Compatível com PostgreSQL local e Neon.
-- Aplicar depois das migrations existentes de pedidos/status, comissões e cupons disponíveis.
-- Reversão: reverter o código antes de desativar o schema. Preservar/exportar dados e auditoria.
BEGIN;
CREATE SCHEMA IF NOT EXISTS uk_financeiro;
CREATE TABLE uk_financeiro.operacao (
 ambiente text PRIMARY KEY CHECK (ambiente IN ('oficial','homologacao')),
 inicio timestamptz NOT NULL, responsavel text NOT NULL, atualizado_em timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE uk_financeiro.auditoria (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 ambiente text NOT NULL CHECK (ambiente IN ('oficial','homologacao')),
 entidade text NOT NULL, referencia text NOT NULL, acao text NOT NULL,
 antes jsonb, depois jsonb NOT NULL, responsavel text NOT NULL, criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE uk_financeiro.metas (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), ambiente text NOT NULL CHECK (ambiente IN ('oficial','homologacao')),
 nome text NOT NULL, indicador text NOT NULL CHECK (indicador IN ('faturamento','lucro','pedidosPagos','produtosVendidos','novosClientes','novosAfiliados','conversao')),
 valor numeric(16,4) NOT NULL CHECK (valor > 0), inicio date NOT NULL, fim date NOT NULL CHECK (fim >= inicio),
 periodicidade text NOT NULL CHECK (periodicidade IN ('diaria','semanal','mensal','trimestral','anual','personalizada')),
 status text NOT NULL CHECK (status IN ('ativa','cancelada')), observacao text NOT NULL DEFAULT '',
 versao integer NOT NULL DEFAULT 1 CHECK (versao > 0), responsavel text NOT NULL, atualizado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX uk_financeiro_metas_periodo_idx ON uk_financeiro.metas(ambiente,inicio,fim);
CREATE TABLE uk_financeiro.despesas (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), ambiente text NOT NULL CHECK (ambiente IN ('oficial','homologacao')),
 descricao text NOT NULL, categoria text NOT NULL, moeda char(3) NOT NULL,
 valor_centavos bigint NOT NULL CHECK (valor_centavos > 0),
 brl_centavos bigint CHECK (brl_centavos > 0), competencia date NOT NULL, vencimento date NOT NULL,
 pagamento date, status text NOT NULL CHECK (status IN ('pendente','paga','cancelada')),
 forma text NOT NULL DEFAULT '', prestador text NOT NULL DEFAULT '', referencia text NOT NULL DEFAULT '',
 observacao text NOT NULL DEFAULT '', recorrencia text NOT NULL DEFAULT 'nenhuma' CHECK (recorrencia IN ('nenhuma','mensal')),
 origem_id uuid REFERENCES uk_financeiro.despesas(id),
 versao integer NOT NULL DEFAULT 1 CHECK (versao > 0), responsavel text NOT NULL, atualizado_em timestamptz NOT NULL DEFAULT now(),
 CHECK ((status='paga')=(pagamento IS NOT NULL)), UNIQUE (origem_id,competencia)
);
CREATE INDEX uk_financeiro_despesas_periodo_idx ON uk_financeiro.despesas(ambiente,competencia);
CREATE INDEX uk_financeiro_despesas_pagamento_idx ON uk_financeiro.despesas(ambiente,pagamento);
-- Marcador de procedência do pedido registrado pelo servidor. Sem backfill por suposição.
CREATE TABLE uk_financeiro.pedido_origens (
 pedido_id uuid PRIMARY KEY REFERENCES checkout_uk.pedidos(id) ON DELETE RESTRICT,
 ambiente text NOT NULL CHECK (ambiente IN ('oficial','homologacao'))
);
CREATE INDEX uk_financeiro_pedido_origens_ambiente_idx ON uk_financeiro.pedido_origens(ambiente,pedido_id);
CREATE TABLE uk_financeiro.item_snapshots (
 pedido_id uuid NOT NULL REFERENCES uk_financeiro.pedido_origens(pedido_id) ON DELETE RESTRICT,
 produto_id text NOT NULL, variacao_id text NOT NULL,
 fornecedor text, categoria text, custo_previsto_unitario numeric(14,2),
 reserva_logistica_unitaria numeric(14,2), cambio_previsto numeric(14,6),
 PRIMARY KEY(pedido_id,produto_id,variacao_id),
 FOREIGN KEY(pedido_id,produto_id,variacao_id) REFERENCES checkout_uk.pedido_itens(pedido_id,produto_id,variacao_id),
 CHECK (custo_previsto_unitario >= 0), CHECK (reserva_logistica_unitaria >= 0), CHECK(cambio_previsto > 0)
);
CREATE TABLE uk_financeiro.cadastros (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 ambiente text NOT NULL CHECK (ambiente IN ('oficial','homologacao')),
 tipo text NOT NULL CHECK (tipo IN ('cliente','afiliado')),
 ocorrido_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX uk_financeiro_cadastros_periodo_idx ON uk_financeiro.cadastros(ambiente,ocorrido_em);
CREATE TABLE uk_financeiro.acessos (
 ambiente text NOT NULL CHECK (ambiente IN ('oficial','homologacao')),
 evento_id uuid NOT NULL, ocorrido_em timestamptz NOT NULL DEFAULT now(),
 evento text NOT NULL CHECK (evento IN ('pagina','produto','pesquisa','sacola','carrinho','cadastro','checkout','cupom')),
 area text NOT NULL, origem text NOT NULL, dispositivo text NOT NULL, autenticado boolean NOT NULL,
 navegador_hash text, sessao_hash text, sessao_inicio boolean NOT NULL DEFAULT false,
 CHECK ((navegador_hash IS NULL)=(sessao_hash IS NULL)),
 CHECK (sessao_hash IS NOT NULL OR NOT sessao_inicio),
 PRIMARY KEY(ambiente,evento_id)
);
CREATE INDEX uk_financeiro_acessos_periodo_idx ON uk_financeiro.acessos(ambiente,ocorrido_em);
COMMIT;
