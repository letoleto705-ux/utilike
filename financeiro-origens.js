'use strict';

// Apenas origem de eventos confirmados pelo backend; nenhum valor financeiro vem do navegador.
async function marcarCadastroFinanceiro(db, ambiente, tipo) {
 if(!ambiente)return;
 const result=await db.query("SELECT to_regclass('uk_financeiro.cadastros') AS tabela");
 if(!result.rows[0]?.tabela)return;
 await db.query('INSERT INTO uk_financeiro.cadastros(ambiente,tipo) VALUES($1,$2)',[ambiente,tipo]);
}
function snapshotFinanceiro(product, item){
 const variant=Array.isArray(product?.variantes)&&item.variacaoId
   ? product.variantes.find(entry=>String(entry?.id??entry?.vid??'')===item.variacaoId) : null;
 // A ficha base pode descrever outra variante. Só a reutilizamos quando sua origem coincide.
 const baseMatches=!item.variacaoId || String(product?.cjVariantId??'')===item.variacaoId;
 const amount=(value,min=0,max=1e10)=>{
  if(value==null||value==='')return null;
  const number=Number(value);
  return Number.isFinite(number)&&number>=min&&number<max?number:null;
 };
 const label=value=>typeof value==='string'?value.trim().slice(0,160)||null:null;
 return {
  produto_id:item.produtoId,variacao_id:item.variacaoId,
  fornecedor:label(variant?.fornecedor??product?.fornecedor),categoria:label(item.categoria),
  custo_previsto_unitario:amount(variant?.custoFornecedor??(baseMatches?product?.custoFornecedor:null),0.01),
  reserva_logistica_unitaria:amount(variant?.freteEstimado??(baseMatches?product?.freteEstimado:null)),
  cambio_previsto:amount(variant?.cambioAplicado??(baseMatches?product?.cambioAplicado:null),0.000001,1e8)
 };
}
async function marcarPedidoFinanceiro(db,ambiente,id,snapshots){
 if(!ambiente)return;
 const result=await db.query("SELECT to_regclass('uk_financeiro.pedido_origens') AS origem, to_regclass('uk_financeiro.item_snapshots') AS itens");
 if(!result.rows[0]?.origem)return;
 await db.query('INSERT INTO uk_financeiro.pedido_origens(pedido_id,ambiente) VALUES($1,$2)',[id,ambiente]);
 if(result.rows[0].itens&&snapshots.length)await db.query(`INSERT INTO uk_financeiro.item_snapshots
  (pedido_id,produto_id,variacao_id,fornecedor,categoria,custo_previsto_unitario,reserva_logistica_unitaria,cambio_previsto)
  SELECT $1,x.* FROM jsonb_to_recordset($2::jsonb) AS x(produto_id text,variacao_id text,fornecedor text,categoria text,
   custo_previsto_unitario numeric,reserva_logistica_unitaria numeric,cambio_previsto numeric)`,[id,JSON.stringify(snapshots)]);
}
module.exports={marcarCadastroFinanceiro,marcarPedidoFinanceiro,snapshotFinanceiro};
