'use strict';

const ZONE='America/Recife';
const DAY=86400000;
const fail=(message,status=400)=>Object.assign(new Error(message),{status});
const isoDate=input=>{
 if(typeof input!=='string'||!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(input))throw fail('Informe uma data válida.');
 const parsed=new Date(input+'T00:00:00Z');
 if(!Number.isFinite(+parsed)||parsed.toISOString().slice(0,10)!==input)throw fail('Informe uma data válida.');
 return input;
};
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function period(query){
 const start=isoDate(query.inicio||today().slice(0,7)+'-01'),end=isoDate(query.fim||today());
 if(end<start||Date.parse(end)-Date.parse(start)>731*DAY)throw fail('Selecione um intervalo de até 732 dias.');
 return {inicio:start,fim:end};
}
const startSql="($2::date::timestamp AT TIME ZONE 'America/Recife')";
const endSql="(($3::date+1)::timestamp AT TIME ZONE 'America/Recife')";
const fromSql=`GREATEST(${startSql},$4::timestamptz)`;
const bucket=Object.freeze({
 dia:"date_trunc('day', pago_em AT TIME ZONE 'America/Recife')",
 semana:"date_trunc('week', pago_em AT TIME ZONE 'America/Recife')",
 mes:"date_trunc('month', pago_em AT TIME ZONE 'America/Recife')",
 trimestre:"date_trunc('quarter', pago_em AT TIME ZONE 'America/Recife')",
 semestre:"date_trunc('year', pago_em AT TIME ZONE 'America/Recife') + (((extract(month from pago_em AT TIME ZONE 'America/Recife')::int-1)/6)*interval '6 months')",
 ano:"date_trunc('year', pago_em AT TIME ZONE 'America/Recife')"
});
const rows=async(db,sql,params=[]) => (await db.query(sql,params)).rows;
const defMoney=value=>value==null?null:Number(value);
const zeroOverview={pedidos:0,pedidosPendentes:0,pedidosCancelados:0,pedidosReembolsados:0,pedidosPagos:0,
 faturamento:0,receitaDosPedidos:0,produtosVendidos:0,compradores:0,ticketMedio:null,despesas:0,
 recebido:null,custoAquisicao:null,custoLogistico:null,taxas:null,tributos:null,lucro:null,contribuicao:null,
 novosClientes:0,novosAfiliados:0,comissoes:0,descontosCupons:0};
const zeroAccess={visualizacoes:0,visualizacoesProduto:0,sessoes:0,visitantes:0,recorrentes:0,checkouts:0,
 adicoesSacola:0,adicoesCarrinho:0,autenticados:0,anonimos:0,conversao:null};

async function sources(db){
 const [available]=await rows(db,`SELECT
  to_regclass('checkout_uk.status_compra_pedidos') IS NOT NULL AND to_regclass('checkout_uk.status_compra_eventos') IS NOT NULL AS pagamentos,
  to_regclass('public.afiliado_comissao_ledger') IS NOT NULL AS ledger,
  to_regclass('public.afiliado_pagamentos_pix') IS NOT NULL AND to_regclass('public.afiliado_pagamento_lancamentos') IS NOT NULL AS pix,
  to_regclass('public.uk_cupom_utilizacoes') IS NOT NULL AND to_regclass('public.uk_cupom_campanhas') IS NOT NULL AS cupons`);
 return available;
}
function paidSql(available){
 if(!available.pagamentos)return `SELECT p.*,NULL::timestamptz pago_em,NULL::text pagamento_status
   FROM checkout_uk.pedidos p WHERE false AND $1::text IS NOT NULL AND ${fromSql}<${endSql}`;
 return `SELECT p.*,e.pago_em,s.pagamento_status
  FROM uk_financeiro.pedido_origens o JOIN checkout_uk.pedidos p ON p.id=o.pedido_id
  JOIN checkout_uk.status_compra_pedidos s ON s.pedido_id=p.id
  JOIN LATERAL (
   SELECT min(ev.criado_em) pago_em FROM checkout_uk.status_compra_eventos ev
   WHERE ev.pedido_id=p.id AND ev.origem='gateway' AND ev.estado_novo='PAGAMENTO_CONFIRMADO'
     AND nullif(btrim(ev.identificador_externo),'') IS NOT NULL
  ) e ON e.pago_em>=${fromSql} AND e.pago_em<${endSql}
  WHERE o.ambiente=$1 AND p.status<>'cancelado' AND p.criado_em>=$4::timestamptz AND p.perfil<>'admin'
    AND s.pagamento_status IN ('APROVADO','REEMBOLSO_PARCIAL')`;
}
const paid=(available)=>'WITH pagos AS ('+paidSql(available)+') ';
const expenses=(db,args)=>rows(db,`SELECT status, count(*)::int quantidade,
 CASE WHEN count(*) FILTER(WHERE brl_centavos IS NULL)>0 THEN NULL
      ELSE sum(brl_centavos)/100.0 END valor
 FROM uk_financeiro.despesas WHERE ambiente=$1 AND competencia BETWEEN greatest($2::date,($4::timestamptz AT TIME ZONE 'America/Recife')::date) AND $3::date
 GROUP BY status ORDER BY status`,args);

async function access(db,args){
 const [summary]=await rows(db,`SELECT count(*) FILTER(WHERE evento='pagina')::int visualizacoes,
  count(*) FILTER(WHERE evento='produto')::int "visualizacoesProduto",
  count(*) FILTER(WHERE evento='sacola')::int "adicoesSacola",
  count(*) FILTER(WHERE evento='carrinho')::int "adicoesCarrinho",
  count(*) FILTER(WHERE evento='checkout')::int checkouts,
  count(DISTINCT sessao_hash) FILTER(WHERE sessao_inicio)::int sessoes,
  count(DISTINCT navegador_hash)::int visitantes,
  count(DISTINCT navegador_hash) FILTER(WHERE autenticado)::int autenticados,
  count(DISTINCT navegador_hash) FILTER(WHERE NOT autenticado)::int anonimos
 FROM uk_financeiro.acessos WHERE ambiente=$1 AND ocorrido_em>=${fromSql} AND ocorrido_em<${endSql}`,args);
 const [recurring]=await rows(db,`SELECT count(*)::int recorrentes FROM
  (SELECT navegador_hash FROM uk_financeiro.acessos WHERE ambiente=$1 AND navegador_hash IS NOT NULL AND ocorrido_em>=${fromSql} AND ocorrido_em<${endSql}
   GROUP BY navegador_hash HAVING count(DISTINCT sessao_hash)>1) visitantes`,args);
 const breakdown=await rows(db,`SELECT origem,dispositivo,evento,count(*)::int total
 FROM uk_financeiro.acessos WHERE ambiente=$1 AND ocorrido_em>=${fromSql} AND ocorrido_em<${endSql}
 GROUP BY origem,dispositivo,evento ORDER BY total DESC`,args);
 const history=await rows(db,`SELECT (ocorrido_em AT TIME ZONE 'America/Recife')::date::text periodo,
 count(*) FILTER(WHERE evento='pagina')::int visualizacoes,
 count(DISTINCT sessao_hash) FILTER(WHERE sessao_inicio)::int sessoes
 FROM uk_financeiro.acessos WHERE ambiente=$1 AND ocorrido_em>=${fromSql} AND ocorrido_em<${endSql}
 GROUP BY 1 ORDER BY 1`,args);
 const hours=await rows(db,`SELECT extract(hour FROM ocorrido_em AT TIME ZONE 'America/Recife')::int hora,count(*)::int visualizacoes
 FROM uk_financeiro.acessos WHERE ambiente=$1 AND evento='pagina' AND ocorrido_em>=${fromSql} AND ocorrido_em<${endSql}
 GROUP BY 1 ORDER BY 1`,args);
 return {resumo:{...zeroAccess,...summary,...recurring},distribuicao:breakdown,historico:history,horarios:hours};
}
async function registrationCounts(db,args){
 const [result]=await rows(db,`SELECT count(*) FILTER(WHERE tipo='cliente')::int "novosClientes",
  count(*) FILTER(WHERE tipo='afiliado')::int "novosAfiliados"
 FROM uk_financeiro.cadastros WHERE ambiente=$1 AND ocorrido_em>=${fromSql} AND ocorrido_em<${endSql}`,args);
 return result;
}
async function report(db, view, args, available, options){
 const paidCte=paid(available);
 if(view==='visao'){
  const [orders]=await rows(db,`SELECT count(*)::int pedidos,
   count(*) FILTER(WHERE p.status='aguardando_pagamento')::int "pedidosPendentes",
   count(*) FILTER(WHERE p.status='cancelado')::int "pedidosCancelados"
   FROM uk_financeiro.pedido_origens o JOIN checkout_uk.pedidos p ON p.id=o.pedido_id
   WHERE o.ambiente=$1 AND p.perfil<>'admin' AND p.criado_em>=${fromSql} AND p.criado_em<${endSql}`,args);
  const [snapshot]=await rows(db,paidCte+`SELECT count(*)::int "pedidosPagos",count(DISTINCT usuario)::int compradores,
   coalesce(sum(subtotal),0) faturamento,round(avg(subtotal),2) "ticketMedio",
   CASE WHEN count(*) FILTER(WHERE total IS NULL OR pagamento_status='REEMBOLSO_PARCIAL')>0 THEN NULL
        ELSE coalesce(sum(total),0) END "receitaDosPedidos",
   (SELECT coalesce(sum(i.quantidade),0)::int FROM checkout_uk.pedido_itens i JOIN pagos p ON p.id=i.pedido_id) "produtosVendidos"
   FROM pagos`,args);
  const expenseRows=await expenses(db,args);
  const applicable=expenseRows.filter(row=>row.status!=='cancelada');
  const gastos=applicable.some(row=>row.valor==null)?null:applicable.reduce((sum,row)=>sum+Math.round(Number(row.valor)*100),0)/100;
  const [ads,registrations]=await Promise.all([access(db,args),registrationCounts(db,args)]);
  const commission=available.ledger ? (await rows(db,paidCte+`SELECT coalesce(sum(l.valor),0) valor
    FROM public.afiliado_comissao_ledger l JOIN pagos p ON l.pedido_id=p.id::text
    WHERE l.estado NOT IN ('AGUARDANDO_PAGAMENTO','CANCELADA','ESTORNADA')`,args))[0].valor:null;
  const discount=available.cupons ? (await rows(db,paidCte+`SELECT coalesce(sum(u.desconto_produto_cents::bigint+u.desconto_frete_cents),0)/100.0 valor
    FROM public.uk_cupom_utilizacoes u JOIN pagos p ON u.pedido_id=p.id WHERE u.status='utilizada'`,args))[0].valor:null;
  return {resumo:{...zeroOverview,...orders,...snapshot,faturamento:Number(snapshot.faturamento),
   ticketMedio:defMoney(snapshot.ticketMedio),receitaDosPedidos:defMoney(snapshot.receitaDosPedidos),pedidosReembolsados:null,
   despesas:gastos,comissoes:defMoney(commission),descontosCupons:defMoney(discount),...ads.resumo,...registrations}};
 }
 if(view==='historico'){
  const key=Object.hasOwn(bucket,options.grupo)?options.grupo:'mes';
  const group=bucket[key];
  const interval={dia:'1 day',semana:'1 week',mes:'1 month',trimestre:'3 months',semestre:'6 months',ano:'1 year'}[key];
  const first=group.replaceAll("pago_em AT TIME ZONE 'America/Recife'","$2::date::timestamp");
  const last=group.replaceAll("pago_em AT TIME ZONE 'America/Recife'","$3::date::timestamp");
  const data=await rows(db,paidCte+`, faixas AS (
    SELECT generate_series(${first},${last},interval '${interval}')::date periodo
   ), resumo AS (
    SELECT ${group}::date periodo,count(*)::int "pedidosPagos",sum(subtotal) faturamento,
     sum((SELECT coalesce(sum(i.quantidade),0) FROM checkout_uk.pedido_itens i WHERE i.pedido_id=pagos.id))::int "produtosVendidos",
     CASE WHEN count(*) FILTER(WHERE total IS NULL OR pagamento_status='REEMBOLSO_PARCIAL')>0 THEN NULL
     ELSE sum(total) END "receitaDosPedidos",round(avg(subtotal),2) "ticketMedio"
    FROM pagos GROUP BY 1
   ) SELECT f.periodo::text,coalesce(r."pedidosPagos",0) "pedidosPagos",coalesce(r.faturamento,0) faturamento,
     coalesce(r."produtosVendidos",0) "produtosVendidos",
     CASE WHEN r.periodo IS NULL THEN 0 ELSE r."receitaDosPedidos" END "receitaDosPedidos",r."ticketMedio"
   FROM faixas f LEFT JOIN resumo r ON r.periodo=f.periodo ORDER BY f.periodo`,args);
  return {linhas:data};
 }
 if(view==='produtos')return {linhas:await rows(db,paidCte+`SELECT i.produto_id,min(i.titulo_snapshot) produto,
   sum(i.quantidade)::int unidades,count(DISTINCT p.id)::int pedidos,sum(i.total_item) faturamento,
   CASE WHEN count(*) FILTER(WHERE h.custo_previsto_unitario IS NULL)>0 THEN NULL
   ELSE sum(h.custo_previsto_unitario*i.quantidade) END "custoPrevisto"
   FROM checkout_uk.pedido_itens i JOIN pagos p ON p.id=i.pedido_id
   LEFT JOIN uk_financeiro.item_snapshots h USING(pedido_id,produto_id,variacao_id)
   GROUP BY i.produto_id ORDER BY faturamento DESC,i.produto_id LIMIT $5 OFFSET $6`,[...args,options.limit,options.offset])};
 if(view==='afiliados'){
  const ranking=await rows(db,paidCte+`SELECT indicador_afiliado afiliado,count(*)::int "pedidosAtribuidos",sum(subtotal) faturamento
    FROM pagos WHERE indicador_afiliado IS NOT NULL AND indicador_afiliado<>'admin'
    GROUP BY 1 ORDER BY faturamento DESC,afiliado LIMIT $5 OFFSET $6`,[...args,options.limit,options.offset]);
  const estados=await rows(db,`SELECT status,count(*)::int afiliados FROM public.afiliados GROUP BY status ORDER BY status`);
  const commissionRows=available.ledger ? await rows(db,paidCte+`SELECT l.afiliado_usuario afiliado,l.estado,sum(l.valor) comissao
   FROM public.afiliado_comissao_ledger l JOIN pagos p ON l.pedido_id=p.id::text
   GROUP BY l.afiliado_usuario,l.estado ORDER BY comissao DESC,afiliado,estado LIMIT $5 OFFSET $6`,[...args,options.limit,options.offset]) : null;
  const [cash]=available.ledger&&available.pix ? await rows(db,`SELECT coalesce(sum(v.valor),0) "comissaoPagaRegistrada"
    FROM public.afiliado_pagamento_lancamentos v JOIN public.afiliado_pagamentos_pix pix ON pix.id=v.pagamento_id
    JOIN public.afiliado_comissao_ledger l ON l.id=v.ledger_id
    JOIN uk_financeiro.pedido_origens o ON l.pedido_id=o.pedido_id::text
    JOIN checkout_uk.pedidos p ON p.id=o.pedido_id
    WHERE o.ambiente=$1 AND p.criado_em>=$4::timestamptz AND p.perfil<>'admin'
      AND pix.estado='CONFIRMADO' AND pix.confirmado_em>=${fromSql} AND pix.confirmado_em<${endSql}`,args) : [{comissaoPagaRegistrada:null}];
  return {linhas:ranking,cadastros:estados,comissoes:commissionRows,resumo:cash};
 }
 if(view==='cupons'){
  if(!available.cupons)return {indisponivel:'Registro de utilizações de cupons indisponível neste ambiente.'};
  return {linhas:await rows(db,paidCte+`SELECT c.nome_campanha campanha,c.tipo_beneficio tipo,u.status,
    count(*)::int utilizacoes,count(DISTINCT p.id)::int pedidos,
    c.orcamento_cents/100.0 "orcamentoAutorizado",
    sum(u.desconto_produto_cents::bigint+u.desconto_frete_cents)/100.0 desconto,
    round(avg(u.desconto_produto_cents::bigint+u.desconto_frete_cents)/100.0,2) "descontoMedio"
    FROM public.uk_cupom_utilizacoes u JOIN pagos p ON p.id=u.pedido_id
    JOIN public.uk_cupom_campanhas c ON c.id=u.campanha_id
    WHERE u.status='utilizada' GROUP BY c.id,c.nome_campanha,c.tipo_beneficio,u.status ORDER BY desconto DESC,c.id LIMIT $5 OFFSET $6`
    ,[...args,options.limit,options.offset])};
 }
 if(view==='acessos'){
  const accessData=await access(db,args);
  const [customers]=await rows(db,`SELECT count(*)::int "clientesCadastrados" FROM public.contas`);
  const [buying]=await rows(db,paidCte+`SELECT count(*)::int compradores,
    count(*) FILTER(WHERE compras=1)::int "compradoresComUmaCompra",
    count(*) FILTER(WHERE compras>=2)::int "compradoresRecorrentes",
    round(sum(faturado)/nullif(count(*),0),2) "ticketPorComprador"
    FROM (SELECT usuario,count(*) compras,sum(subtotal) faturado FROM pagos GROUP BY usuario) por_comprador`,args);
  return {...accessData,resumo:{...accessData.resumo,...customers,...buying,...await registrationCounts(db,args)}};
 }
 if(view==='fluxo'){
  const [cash]=await rows(db,`SELECT
   CASE WHEN count(*) FILTER(WHERE pagamento BETWEEN greatest($2::date,($4::timestamptz AT TIME ZONE 'America/Recife')::date) AND $3::date AND brl_centavos IS NULL)>0 THEN NULL
   ELSE coalesce(sum(brl_centavos) FILTER(WHERE pagamento BETWEEN greatest($2::date,($4::timestamptz AT TIME ZONE 'America/Recife')::date) AND $3::date),0)/100.0 END "despesasPagasRegistradas",
   count(*) FILTER(WHERE status='pendente' AND vencimento BETWEEN greatest($2::date,($4::timestamptz AT TIME ZONE 'America/Recife')::date) AND $3::date)::int "contasAVencerNoIntervalo",
   CASE WHEN count(*) FILTER(WHERE status='pendente' AND vencimento BETWEEN greatest($2::date,($4::timestamptz AT TIME ZONE 'America/Recife')::date) AND $3::date AND brl_centavos IS NULL)>0 THEN NULL
   ELSE coalesce(sum(brl_centavos) FILTER(WHERE status='pendente' AND vencimento BETWEEN greatest($2::date,($4::timestamptz AT TIME ZONE 'America/Recife')::date) AND $3::date),0)/100.0 END "despesasPendentesComVencimento"
   FROM uk_financeiro.despesas WHERE ambiente=$1 AND status<>'cancelada'`,args);
  return {resumo:{...cash,entradasRecebidas:null,contasAReceber:null,saldoBancario:null,saldoProjetado:null}};
 }
 const suppliers=await rows(db,paidCte+`SELECT coalesce(h.fornecedor,'Fornecedor não registrado') fornecedor,
  sum(i.quantidade)::int unidades,count(DISTINCT p.id)::int pedidos,sum(i.total_item) faturamento,
  CASE WHEN count(*) FILTER(WHERE h.custo_previsto_unitario IS NULL)>0 THEN NULL
    ELSE sum(h.custo_previsto_unitario*i.quantidade) END "custoPrevisto"
  FROM checkout_uk.pedido_itens i JOIN pagos p ON p.id=i.pedido_id
  LEFT JOIN uk_financeiro.item_snapshots h USING(pedido_id,produto_id,variacao_id)
  GROUP BY 1 ORDER BY faturamento DESC,fornecedor LIMIT $5 OFFSET $6`,[...args,options.limit,options.offset]);
 return {linhas:suppliers};
}
module.exports={ZONE,fail,period,isoDate,rows,sources,report,zeroOverview,zeroAccess,today,registrationCounts};
