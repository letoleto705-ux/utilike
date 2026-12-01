'use strict';

const PAGAMENTOS = ['AGUARDANDO_PAGAMENTO','EM_PROCESSAMENTO','APROVADO','RECUSADO','EXPIRADO','CANCELADO','REEMBOLSO_PARCIAL','REEMBOLSO_INTEGRAL','CONTESTACAO'];
const LOGISTICA = ['AGUARDANDO_PAGAMENTO','PAGAMENTO_CONFIRMADO','AGUARDANDO_FORNECEDOR','ENCAMINHADO_FORNECEDOR','EM_PREPARACAO','EMBALAGEM','AGUARDANDO_POSTAGEM','POSTADO','EM_TRANSPORTE','SAIU_PARA_ENTREGA','ENTREGUE','CONCLUIDO','ATRASADO','OCORRENCIA','ENTREGA_NAO_REALIZADA','CANCELAMENTO_SOLICITADO','CANCELADO','DEVOLUCAO_SOLICITADA','EM_DEVOLUCAO','DEVOLVIDO','REEMBOLSO_PENDENTE','REEMBOLSADO'];
const CANCELADOS = new Set(['CANCELADO','DEVOLVIDO','REEMBOLSADO']);
const TRANSICOES = new Map([
 ['AGUARDANDO_PAGAMENTO', new Set(['PAGAMENTO_CONFIRMADO','CANCELAMENTO_SOLICITADO','CANCELADO'])],
 ['PAGAMENTO_CONFIRMADO', new Set(['AGUARDANDO_FORNECEDOR','CANCELAMENTO_SOLICITADO','DEVOLUCAO_SOLICITADA'])],
 ['AGUARDANDO_FORNECEDOR', new Set(['ENCAMINHADO_FORNECEDOR','CANCELAMENTO_SOLICITADO'])],
 ['ENCAMINHADO_FORNECEDOR', new Set(['EM_PREPARACAO','ATRASADO','OCORRENCIA','CANCELAMENTO_SOLICITADO'])],
 ['EM_PREPARACAO', new Set(['EMBALAGEM','ATRASADO','OCORRENCIA'])],
 ['EMBALAGEM', new Set(['AGUARDANDO_POSTAGEM','ATRASADO','OCORRENCIA'])],
 ['AGUARDANDO_POSTAGEM', new Set(['POSTADO','ATRASADO','OCORRENCIA'])],
 ['POSTADO', new Set(['EM_TRANSPORTE','ATRASADO','OCORRENCIA','ENTREGA_NAO_REALIZADA'])],
 ['EM_TRANSPORTE', new Set(['SAIU_PARA_ENTREGA','ENTREGUE','ATRASADO','OCORRENCIA','ENTREGA_NAO_REALIZADA'])],
 ['SAIU_PARA_ENTREGA', new Set(['ENTREGUE','ATRASADO','OCORRENCIA','ENTREGA_NAO_REALIZADA'])],
 ['ENTREGUE', new Set(['CONCLUIDO','DEVOLUCAO_SOLICITADA','REEMBOLSO_PENDENTE'])],
 ['CONCLUIDO', new Set(['DEVOLUCAO_SOLICITADA','REEMBOLSO_PENDENTE'])],
 ['ATRASADO', new Set(['EM_TRANSPORTE','SAIU_PARA_ENTREGA','ENTREGUE','OCORRENCIA','ENTREGA_NAO_REALIZADA'])],
 ['OCORRENCIA', new Set(['EM_TRANSPORTE','SAIU_PARA_ENTREGA','ENTREGUE','CANCELAMENTO_SOLICITADO','DEVOLUCAO_SOLICITADA'])],
 ['ENTREGA_NAO_REALIZADA', new Set(['EM_TRANSPORTE','DEVOLUCAO_SOLICITADA','CANCELAMENTO_SOLICITADO'])],
 ['CANCELAMENTO_SOLICITADO', new Set(['CANCELADO','PAGAMENTO_CONFIRMADO'])],
 ['DEVOLUCAO_SOLICITADA', new Set(['EM_DEVOLUCAO','CANCELAMENTO_SOLICITADO'])],
 ['EM_DEVOLUCAO', new Set(['DEVOLVIDO','OCORRENCIA'])],
 ['DEVOLVIDO', new Set(['REEMBOLSO_PENDENTE'])],
 ['REEMBOLSO_PENDENTE', new Set(['REEMBOLSADO'])],
]);
function canTransition(from, to) { return from === to || Boolean(TRANSICOES.get(from)?.has(to)); }
function publicNumber(date = new Date(), sequence = 0) { const d = date instanceof Date ? date : new Date(date); return `UK-${d.toISOString().slice(0,10).replaceAll('-','')}-${String(sequence).padStart(6,'0')}`; }
function filterForStatus(filter) { const f = String(filter || 'todos').toLowerCase(); return { todos: null, pagar: ['AGUARDANDO_PAGAMENTO'], pagos: ['PAGAMENTO_CONFIRMADO','AGUARDANDO_FORNECEDOR','ENCAMINHADO_FORNECEDOR','EM_PREPARACAO','EMBALAGEM','AGUARDANDO_POSTAGEM','POSTADO','EM_TRANSPORTE','SAIU_PARA_ENTREGA','ENTREGUE','CONCLUIDO'], preparando: ['EM_PREPARACAO','EMBALAGEM','AGUARDANDO_POSTAGEM'], caminho: ['POSTADO','EM_TRANSPORTE','SAIU_PARA_ENTREGA'], entregues: ['ENTREGUE'], concluidos: ['CONCLUIDO'], cancelados: ['CANCELADO'], devolucoes: ['DEVOLUCAO_SOLICITADA','EM_DEVOLUCAO','DEVOLVIDO','REEMBOLSO_PENDENTE','REEMBOLSADO'] }[f] || null; }
async function ensureStatusCompraPedido(client, pedidoId, snapshots = {}) {
 const exists = await client.query('SELECT pedido_id,numero_publico FROM checkout_uk.status_compra_pedidos WHERE pedido_id=$1 FOR UPDATE', [pedidoId]);
 if (exists.rowCount) return exists.rows[0];
 const seq = (await client.query("SELECT nextval('checkout_uk.status_compra_numero_seq') AS n")).rows[0].n;
 const numero = publicNumber(new Date(), seq);
 const row = await client.query(`INSERT INTO checkout_uk.status_compra_pedidos(pedido_id,numero_publico,comprador_snapshot,atribuicao_snapshot,politica_financeira_snapshot) VALUES($1,$2,$3::jsonb,$4::jsonb,$5::jsonb) RETURNING pedido_id,numero_publico`, [pedidoId, numero, JSON.stringify(snapshots.comprador || {}), JSON.stringify(snapshots.atribuicao || {}), JSON.stringify(snapshots.politica || {})]);
 await client.query(`INSERT INTO checkout_uk.status_compra_eventos(pedido_id,estado_anterior,estado_novo,origem,descricao_publica,criado_por,evento_chave) VALUES($1,NULL,'AGUARDANDO_PAGAMENTO','checkout','Pedido registrado e aguardando confirmação do pagamento.',$2,$3) ON CONFLICT(evento_chave) DO NOTHING`, [pedidoId, snapshots.criadoPor || 'checkout', `pedido:${pedidoId}:registrado`]);
 return row.rows[0];
}
module.exports = { PAGAMENTOS, LOGISTICA, CANCELADOS, canTransition, publicNumber, filterForStatus, ensureStatusCompraPedido };
