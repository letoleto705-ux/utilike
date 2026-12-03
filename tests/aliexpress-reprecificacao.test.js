'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const {mountRepricing,supplierCost,nextRun}=require('../aliexpress-reprecificacao');

const sku=price=>({ae_item_sku_info_dtos:[{sku_id:'variant-a',sku_price:price,currency_code:'BRL',sku_available_stock:5,
  offer_sale_price:0.01}],ae_multimedia_info_dto:{image_urls:'https://example.invalid/new.jpg'}});
test('custo exige SKU exato, moeda e valor base, e estoque zero é indisponibilidade',()=>{
  assert.equal(supplierCost(sku(40),{sku:'variant-a'}).custo,40);
  assert.throws(()=>supplierCost(sku(40),{sku:'variant-b'}),/SKU publicado/);
  const data=sku(40);data.ae_item_sku_info_dtos[0].sku_available_stock=0;
  assert.equal(supplierCost(data,{sku:'variant-a'}).indisponivel,true);
  assert.equal(nextRun({ativo:true,periodo:'diaria',horario:'05:00'},Date.parse('2026-12-02T09:00:00Z')),'2026-12-03T08:00:00.000Z');
});

test('rotas locais, agendas independentes, consulta manual, publicação explícita e atualização agendada em memória',async t=>{
  const ali={id:'internal-a',nome:'Estante',categoria:'Casa',fornecedor:'aliexpress',fornecedorIdExterno:'1234',sku:'variant-a',
    precoPor:100,margemMarkup:50,custoFornecedor:60,custoOriginalFornecedor:60,moedaFornecedor:'BRL',freteEstimado:5,copyUtiLike:'Texto aprovado'};
  const cj={id:'cj-2',fornecedor:'CJ Dropshipping',precoPor:210};
  const settings='aliexpress_reprecificacao_agendas_v1';
  const runs='aliexpress_reprecificacao_execucoes_v1';
  const store=new Map([['produtos',[]]]);
  let source={destino:'BR',data:{ae_item_base_info_dto:{subject:'Nome estável'}}};
  const events=[];
  const queries=[];
  let clock=Date.parse('2026-12-02T12:00:00Z');
  let upstream=40, externalCalls=0;
  const db={release(){},async query(sql,args=[]){
    queries.push(sql);
    if(sql.includes('pg_try_advisory_lock'))return {rows:[{locked:true}]};
    if(sql.includes('pg_advisory_unlock')||['BEGIN','COMMIT','ROLLBACK'].includes(sql))return {rows:[]};
    if(sql.includes('afiliado_comissao_extra_campanhas'))return {rows:[]};
    if(sql.startsWith('SELECT valor FROM public.config WHERE chave=$1'))return {rows:store.has(args[0])?[{valor:store.get(args[0])}]:[]};
    if(sql.includes('FROM config WHERE chave=$1'))return {rows:[]};
    if(sql.includes('FROM public.fornecedor_api_produtos')&&sql.includes('ANY'))return {rows:args[1].includes(ali.id)?[{id_externo:'1234',produto_id:ali.id,dados:source}]:[]};
    if(sql.startsWith('SELECT dados FROM'))return {rows:[{dados:source}]};
    if(sql.startsWith('UPDATE public.fornecedor_api_produtos')){source=args[2];return {rowCount:1};}
    if(sql.startsWith('INSERT INTO public.config')&&sql.includes('jsonb_build_object')){
      store.set(args[0],{...store.get(args[0]),[args[1]]:JSON.parse(args[2])});return {rowCount:1};
    }
    if(sql.includes('jsonb_set')){
      store.get(args[0])[args[1]].proximaEm=args[2];return {rowCount:1};
    }
    if(sql.includes("SELECT valor FROM public.config WHERE chave='produtos'"))return {rows:[{valor:store.get('produtos')}]};
    if(sql.startsWith("UPDATE public.config SET valor=$1")){store.set('produtos',JSON.parse(args[0]));return {rowCount:1};}
    if(sql.startsWith('INSERT INTO public.fornecedor_api_eventos')){
      const event={id:String(events.length+1),id_externo:args[1],acao:args[2],detalhes:args[4],criado_em:new Date(clock).toISOString()};
      events.unshift(event);return {rows:[event],rowCount:1};
    }
    if(sql.includes('SELECT DISTINCT ON'))return {rows:events.filter(e=>args[1].includes(e.id_externo)&&args[2].includes(e.acao)).slice(0,1)};
    if(sql.includes('FROM public.fornecedor_api_eventos'))return {rows:events.filter(e=>args[1].includes(e.acao))};
    throw Error('SQL não previsto no mock: '+sql);
  }};
  const pool={query:db.query,connect:async()=>db};
  const client={enabled:true,assertEnabled(){}};
  const router=express.Router();
  const route=fn=>async(req,res)=>{try{await fn(req,res);}catch(e){res.status(e.status||500).json({erro:e.message});}};
  const scheduler=mountRepricing(router,{pool,route,client,now:()=>clock,tick:false,async detail(id,destination){
    assert.equal(id,'1234');assert.equal(destination,'BR');++externalCalls;
    if(upstream===null)throw Object.assign(Error('Cota atingida'),{status:429});
    return {destino:'BR',data:sku(upstream)};
  }});
  const app=express();
  app.use(express.json(),(req,res,next)=>{
    if(req.get('X-Test-Admin')!=='sim')return res.sendStatus(401);
    req.user={usuario:'teste'};next();
  },router);
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>server.close());
  const root='http://127.0.0.1:'+server.address().port+'/reprecificacao';
  async function request(path,method='GET',data){
    const response=await fetch(root+path,{method,headers:{'X-Test-Admin':'sim','Content-Type':'application/json'},
      body:data===undefined?undefined:JSON.stringify(data)});
    const body=await response.json();
    assert.ok(response.ok,JSON.stringify(body));return body;
  }
  async function wait(mode){
    for(let i=0;i<50;i++){
      const value=store.get(runs)?.[mode];
      if(value?.fim)return value;
      await new Promise(resolve=>setTimeout(resolve,15));
    }
    throw Error('Lote não concluiu');
  }
  assert.equal((await fetch(root+'/produtos')).status,401);
  assert.deepEqual((await request('/produtos')).itens,[]);
  store.set('produtos',[ali,cj]);
  assert.equal((await request('/produtos?busca=variant-a')).total,1);
  assert.equal(externalCalls,0);
  assert.equal((await request('/status')).agendas.custos.ativo,false);
  await request('/lotes/custos','POST',{quantidade:1});
  assert.equal((await wait('custos')).processados,1);
  assert.equal(store.get('produtos')[0].precoPor,100);
  const list=await request('/produtos?modo=lote');
  assert.equal(list.itens[0].evento.detalhes.financeiro.precoVitrine,67.5);
  const edit={evento:list.itens[0].evento.id,margem:40};
  const preview=await request('/produtos/1234/previsao','POST',edit);
  assert.equal(preview.financeiro.precoVitrine,63);
  await request('/produtos/1234/aprovar','POST',{...edit,confirmado:true,precoPrevisto:63});
  assert.equal(store.get('produtos')[0].margemMarkup,40);
  assert.equal(store.get('produtos')[0].id,ali.id);
  const active={ativo:true,periodo:'intervalo',horas:1,horario:'03:00',republicar:true};
  await request('/agenda/custos','PUT',active);
  await request('/agenda/catalogo','PUT',{...active,republicar:false});
  assert.equal((await request('/status')).agendas.catalogo.republicar,false);
  upstream=35;clock+=3600000;
  await scheduler.runDue();
  assert.equal(store.get('produtos')[0].precoPor,56);
  assert.equal(store.get('produtos')[0].margemMarkup,40);
  assert.equal(store.get('produtos')[0].copyUtiLike,'Texto aprovado');
  assert.equal(store.get('produtos')[1].precoPor,210);
  assert.equal(source.data.ae_item_base_info_dto.subject,'Nome estável');
  assert.ok(events.some(e=>e.acao==='atualizacao_catalogo'));
  const writes=queries.filter(sql=>sql.startsWith("UPDATE public.config SET valor=$1")).length;
  clock+=3600000;await scheduler.runDue();
  assert.equal(queries.filter(sql=>sql.startsWith("UPDATE public.config SET valor=$1")).length,writes);
  upstream=null;clock+=3600000;await scheduler.runDue();
  assert.equal(store.get('produtos')[0].precoPor,56);
  assert.ok(events.some(e=>e.acao==='falha_custo'));
});
