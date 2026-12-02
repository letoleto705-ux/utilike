'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const {randomUUID}=require('node:crypto');
const router=require('../financeiro-routes');
const {report,period}=require('../financeiro-consultas');
const {marcarCadastroFinanceiro,snapshotFinanceiro}=require('../financeiro-origens');

function fixture(){
 const origin=new Map(),audit=[],events=new Map(),expenses=new Map(),goals=new Map(),queries=[];
 const db={
  async connect(){return {query:db.query,release(){}};},
  async query(sql,args=[]){
   queries.push(sql);
   if(/^(BEGIN|COMMIT|ROLLBACK|SELECT pg_advisory)/.test(sql))return {rows:[]};
   if(sql.startsWith('SELECT inicio,responsavel'))return {rows:origin.has(args[0])?[origin.get(args[0])]:[]};
   if(sql.includes('INSERT INTO uk_financeiro.operacao')){
    const item={inicio:new Date(args[1]+'-03:00').toISOString(),responsavel:args[2],atualizado_em:new Date()};
    origin.set(args[0],item);
    return {rows:[item]};
   }
   if(sql.includes('INSERT INTO uk_financeiro.auditoria')){audit.push(args);return {rows:[]};}
   if(sql.includes('INSERT INTO uk_financeiro.acessos')){
    const op=origin.get(args[0]);
    if(op&&Date.parse(op.inicio)<=Date.now())for(const e of JSON.parse(args[2])){
     events.set(args[0]+e.id,{...e,ambiente:args[0],autenticado:args[1]});
    }
    return {rows:[]};
   }
   const collection=sql.includes('uk_financeiro.despesas')?expenses:goals;
   if(/^INSERT INTO uk_financeiro\.(despesas|metas)/.test(sql)){
    const keys=sql.match(/\(([^)]+)\) VALUES/)[1].split(',');
    const item={id:randomUUID(),versao:1,...Object.fromEntries(keys.map((k,i)=>[k,args[i]]))};
    collection.set(item.id,item);return {rows:[item]};
   }
   if(sql.includes('FOR UPDATE')){
    const item=collection.get(args[0]);
    return {rows:item&&item.ambiente===args[1]?[{...item,fimLocal:item.fim}]:[]};
   }
   if(/^UPDATE uk_financeiro\.(despesas|metas)/.test(sql)){
    const item=collection.get(args.at(-1));
    const before={...item};
    for(const [i,key] of [...sql.matchAll(/(\w+)=\$(\d+)/g)].map(m=>[Number(m[2])-1,m[1]])){
     if(key!=='id')item[key]=args[i];
    }
    item.versao=before.versao+1;
    return {rows:[item]};
   }
   if(sql.startsWith('SELECT categoria,')&&sql.includes('uk_financeiro.despesas'))return {rows:[]};
   if(sql.startsWith('SELECT *,')&&sql.includes('WHERE ambiente=$1'))return {rows:[...collection.values()].filter(row=>row.ambiente===args[0])};
   throw Error('Consulta inesperada: '+sql);
  }
 };
 return {db,origin,audit,events,expenses,queries};
}

async function serve(t,fixture,ambiente='homologacao',tracking=true){
 const app=express().use(express.json());
 const auth=(req,res,next)=>{
  const role=req.get('x-role');
  if(!role)return res.sendStatus(401);
  req.user={usuario:'teste-administrativo',perfil:role};next();
 };
 const soAdmin=(req,res,next)=>req.user.perfil==='admin'?next():res.sendStatus(403);
 app.use(router({pool:fixture.db,auth,soAdmin,ambiente,tracking,secret:'segredo-de-teste',identify:req=>req.get('x-role')||null}));
 const server=app.listen(0,'127.0.0.1');
 await new Promise((resolve,reject)=>{server.once('listening',resolve);server.once('error',reject);});
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 return (url,{method='GET',body,role='admin',userAgent='Mozilla/5.0',site='same-origin'}={})=>fetch('http://127.0.0.1:'+server.address().port+url,{
  method,headers:{'Content-Type':'application/json','User-Agent':userAgent,'Sec-Fetch-Site':site,...(role?{'X-Role':role}:{})},
  body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(5000)
 });
}

test('Central requer administrador e tem indicadores iniciais vazios sem gravar lançamentos',async t=>{
 const f=fixture(),api=await serve(t,f);
 assert.equal((await api('/consulta/visao',{role:null})).status,401);
 assert.equal((await api('/operacao',{method:'PUT',role:'cliente',body:{inicio:'2027-01-01T00:00'}})).status,403);
 const result=await (await api('/consulta/visao?inicio=2026-12-01&fim=2026-12-31')).json();
 assert.equal(result.resumo.faturamento,0);
 assert.equal(result.resumo.pedidosPagos,0);
 assert.equal(result.resumo.recebido,null);
 assert.equal(result.resumo.lucro,null);
 assert.equal(result.ambiente,'homologacao');
 assert.equal(f.audit.length,0);
});

test('Marco vigente, metas e despesas registram auditoria e rejeitam conflitos',async t=>{
 const f=fixture(),api=await serve(t,f);
 const started='2020-01-01T00:00';
 assert.equal((await api('/operacao',{method:'PUT',body:{inicio:started}})).status,200);
 assert.equal((await api('/operacao',{method:'PUT',body:{inicio:'2027-01-01T00:00'}})).status,409);
 const data={nome:'Meta válida',indicador:'faturamento',valor:'100',inicio:'2099-01-01',fim:'2099-12-31',periodicidade:'anual',status:'ativa'};
 const created=await api('/metas',{method:'POST',body:data});
 assert.equal(created.status,201);
 const goal=await created.json();
 assert.equal((await api('/metas/'+goal.id,{method:'PATCH',body:{...data,acao:'editar',versao:0}})).status,409);
 const updated=await api('/metas/'+goal.id,{method:'PATCH',body:{...data,acao:'editar',versao:1,valor:'200'}});
 assert.equal((await updated.json()).versao,2);
 const expense=await (await api('/despesas',{method:'POST',body:{
  descricao:'=1+1',categoria:'Infraestrutura',valor:'50.25',moeda:'USD',competencia:'2025-01-10',vencimento:'2025-01-15',
  prestador:'privado',referencia:'referencia-privada'
 }})).json();
 assert.equal(expense.valor_centavos,5025);
 assert.equal(expense.brl_centavos,null);
 const baixa=await api('/despesas/'+expense.id,{method:'PATCH',body:{acao:'pagar',versao:1,pagamento:'2025-01-15'}});
 assert.equal(baixa.status,400);
 const csv=await (await api('/relatorios/despesas.csv?inicio=2025-01-01&fim=2025-01-31')).text();
 assert.match(csv,/'=1\+1/);
 assert.doesNotMatch(csv,/referencia-privada|prestador|teste-administrativo/);
 assert.equal(f.audit.length,4);
});

test('Catraca registra páginas sem compra, deduplica e só persiste identificadores com opt-in',async t=>{
 const f=fixture();
 const local=await serve(t,f,'homologacao',true),official=await serve(t,f,'oficial',false);
 f.origin.set('homologacao',{inicio:'2020-01-01T03:00:00Z'});
 const base={id:randomUUID(),evento:'pagina',area:'index',dispositivo:'desktop',origem:'desconhecida',
  navegador:randomUUID(),sessao:randomUUID(),inicio:true,formulario:'conteúdo proibido'};
 const batch={eventos:[base]};
 const send=(api,body,extra={})=>api('/catraca/eventos',{method:'POST',role:null,body,...extra});
 assert.equal((await send(local,batch)).status,204);
 assert.equal((await send(local,batch)).status,204);
 assert.equal(f.events.size,1);
 assert.equal([...f.events.values()][0].navegador,null);
 assert.equal([...f.events.values()][0].formulario,undefined);
 const consent={...base,id:randomUUID(),consentimento:true};
 await send(local,{eventos:[consent]});
 const item=f.events.get('homologacao'+consent.id);
 assert.equal(item.navegador.length,64);
 assert.notEqual(item.navegador,base.navegador);
 await send(local,{eventos:[{...consent,id:randomUUID()}]},{userAgent:'Crawler'});
 await send(local,{eventos:[{...consent,id:randomUUID()}]},{role:'admin'});
 await send(local,{eventos:[{...consent,id:randomUUID()}]},{site:'cross-site'});
 await send(local,{eventos:[{...consent,id:randomUUID(),evento:'pagamento'}]});
 await send(official,{eventos:[{...consent,id:randomUUID()}]});
 assert.equal(f.events.size,2);
 assert.ok([...f.events.values()].every(e=>e.ambiente==='homologacao'));
});

test('Consultas usam valor histórico e confirmação rastreável em vez da precificação atual',async()=>{
 const captured=[];
 const db={async query(sql,args){captured.push({sql,args});return {rows:[]};}};
 const args=['oficial','2026-12-01','2026-12-31','2026-12-15T03:00:00Z'];
 await report(db,'produtos',args,{pagamentos:true},{limit:50,offset:0});
 const [{sql}]=captured;
 assert.match(sql,/i\.total_item/);
 assert.match(sql,/ev\.origem='gateway'/);
 assert.match(sql,/identificador_externo/);
 assert.match(sql,/o\.ambiente=\$1/);
 assert.match(sql,/perfil<>'admin'/);
 assert.doesNotMatch(sql,/precoPor|cj_produtos|vitrine_produtos/);
 assert.throws(()=>period({inicio:'2026-02-30',fim:'2026-03-01'}),/data válida/i);
 assert.throws(()=>period({inicio:'2022-01-01',fim:'2026-01-01'}),/intervalo/);
 await marcarCadastroFinanceiro(db,null,'cliente');
 assert.equal(captured.length,1);
});


test('Snapshot usa somente valores da variante publicada e mantém desconhecidos nulos',()=>{
 const item={produtoId:'camisa',variacaoId:'verde',categoria:'Moda'};
 const product={fornecedor:'CJ Dropshipping',cjVariantId:'azul',custoFornecedor:10,freteEstimado:0,
  variantes:[{id:'azul'},{id:'verde',freteEstimado:0}]};
 const snapshot=snapshotFinanceiro(product,item);
 assert.equal(snapshot.fornecedor,'CJ Dropshipping');
 assert.equal(snapshot.custo_previsto_unitario,null);
 assert.equal(snapshot.reserva_logistica_unitaria,0);
 product.custoFornecedor=999;
 assert.equal(snapshot.custo_previsto_unitario,null);
 assert.equal(snapshotFinanceiro(product,{...item,variacaoId:'azul'}).custo_previsto_unitario,999);
});

test('A visão geral diferencia confirmação registrada, conciliação e custos indisponíveis',async()=>{
 const db={async query(sql){
  if(sql.includes("count(*)::int pedidos,"))return {rows:[{pedidos:1,pedidosPendentes:0,pedidosCancelados:0}]};
  if(sql.includes('round(avg(subtotal)'))return {rows:[{pedidosPagos:1,compradores:1,faturamento:'84.07',
   receitaDosPedidos:'79.07',ticketMedio:'84.07',produtosVendidos:1}]};
  if(sql.includes('GROUP BY status'))return {rows:[]};
  if(sql.includes("tipo='cliente'"))return {rows:[{novosClientes:1,novosAfiliados:0}]};
  return {rows:[{}]};
 }};
 const {resumo}=await report(db,'visao',['oficial','2026-12-01','2026-12-31','2026-12-15T03:00:00Z'],{pagamentos:true},{});
 assert.equal(resumo.pedidosPagos,1);
 assert.equal(resumo.faturamento,84.07);
 assert.equal(resumo.receitaDosPedidos,79.07);
 assert.equal(resumo.recebido,null);
 assert.equal(resumo.lucro,null);
 assert.equal(resumo.novosClientes,1);
});
