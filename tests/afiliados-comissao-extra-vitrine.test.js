'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const vitrine=require('../vitrine-routes');
const {calculateCommissions}=require('../affiliate-pricing');
const {getActiveExtraCampaign}=require('../affiliate-extra');

test('API da vitrine usa a campanha vigente e preserva preço e comissão direta',async t=>{
 const cfg={margem:20,frete:0,comissaoDireta:20,comissaoIndireta1:5,comissaoIndireta2:5,comissaoExtra:2};
 let campaign=null;
 const pool={async query(sql){
  if(sql.includes('SELECT valor FROM config'))return {rows:[{valor:cfg}]};
  if(sql.includes('afiliado_comissao_extra_campanhas'))return {rows:campaign?[campaign]:[]};
  throw Error(sql);
 }};
 const catalog=[
  {id:'cj',nome:'Produto CJ',fornecedor:'CJ',precoPor:120,custoFornecedor:100,margemMarkup:20},
  {id:'local',nome:'Outro fornecedor',precoPor:120,custoFornecedor:100,margemMarkup:20},
  {id:'missing',nome:'Custo ausente',precoPor:100}
 ];
 const auth=(req,_res,next)=>{req.user={perfil:'admin'};next()};
 const app=express().use(vitrine({pool,auth,soAdmin:auth,lerCatalogoPublico:async()=>catalog}));
 const server=app.listen(0,'127.0.0.1');
 await new Promise((resolve,reject)=>{server.once('listening',resolve);server.once('error',reject)});
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const quote=async()=>(await fetch('http://127.0.0.1:'+server.address().port+'/afiliado/vitrine')).json();
 assert.equal((await quote()).produtos[0].comissaoExtraAplicavel,false);
 campaign={percentual_extra:2,termino_em:'2026-12-14T23:59:00-03:00'};
 const {produtos}=await quote();
 for(const p of produtos.slice(0,2)){
  assert.equal(p.precoPor,120);assert.equal(p.comissaoDireta,4);
  assert.equal(p.comissaoExtraPercentual,2);assert.equal(p.comissaoExtra,.4);assert.equal(p.comissaoTotalDireta,4.4);
  assert.equal(p.custoFornecedor,undefined);assert.equal(p.comissaoIndireta1,undefined);
 }
 assert.equal(produtos[2].comissaoDireta,null);
 campaign.percentual_extra=10;
 assert.equal((await quote()).produtos[0].comissaoExtra,2);
 campaign.percentual_extra=0;
 assert.equal((await quote()).produtos[0].comissaoExtraAplicavel,false);
 campaign.percentual_extra=90;
 const excessive=(await quote()).produtos[0];
 assert.equal(excessive.comissaoExtraAplicavel,false);
 assert.equal(excessive.comissaoDireta,4);
});

test('Vigência é inclusiva no início, exclusiva no término e depende de ativação',async()=>{
 const start=Date.parse('2026-12-05T18:32:00-03:00'),end=Date.parse('2026-12-14T23:59:00-03:00');
 let active=true;
 const db={async query(sql,[at]){
  assert.match(sql,/status='ATIVA' AND inicio_em<= \$1::timestamptz AND termino_em > \$1::timestamptz/);
  return {rows:active&&at>=start&&at<end?[{percentual_extra:2}]:[]};
 }};
 assert.equal(await getActiveExtraCampaign(db,start-1),null);
 assert.equal((await getActiveExtraCampaign(db,start)).percentual_extra,2);
 assert.equal(await getActiveExtraCampaign(db,end),null);
 active=false;
 assert.equal(await getActiveExtraCampaign(db,start),null);
});

test('O selo usa valores da API sem nova busca a cada alteração do grid',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public/comissoes.html'),'utf8');
 const begin=html.indexOf('function commissionMarkup(p)');
 const end=html.indexOf('function renderProducts()',begin);
 const render=vm.runInNewContext(html.slice(begin,end)+'\ncommissionMarkup',{money:x=>String(x)});
 const direct={comissaoDireta:4,comissaoExtraAplicavel:true,comissaoExtraPercentual:2,comissaoExtra:.4,comissaoTotalDireta:4.4};
 assert.match(render(direct),/COMISSÃO EXTRA \+2%/);
 assert.match(render(direct),/Comissão Extra: \+ 0\.4/);
 assert.match(render(direct),/Total estimado: 4\.4/);
 assert.doesNotMatch(render({...direct,comissaoExtraAplicavel:false}),/affiliate-extra-badge/);
 assert.doesNotMatch(html,/MutationObserver/);
});

test('Comissão adicional é retirada apenas da parcela residual no motor vigente',()=>{
 const cfg={comissaoDireta:20,comissaoIndireta1:5,comissaoIndireta2:5,comissaoExtra:2};
 const standard=calculateCommissions(20,cfg), extra=calculateCommissions(20,cfg,{extraAplicavel:true});
 for(const key of ['comissaoDireta','comissaoIndireta1','comissaoIndireta2'])assert.equal(extra[key],standard[key]);
 assert.equal(extra.comissaoExtra,.4);
 assert.equal(extra.central,13.6);
 assert.equal(extra.totalDistribuido,20);
});

test('Somente administrador desativa a campanha existente sem alterar percentual',async t=>{
 const governance=require('../affiliate-governance-routes');
 const id='00000000-0000-4000-8000-000000000001';
 let active=true,updates=0;
 const pool={async query(sql,params){
  assert.match(sql,/SET status='DESATIVADA',atualizado_por=\$2/);
  assert.doesNotMatch(sql,/percentual_extra|ledger/);
  assert.deepEqual(params,[id,'auditor']);
  updates++;
  if(!active)return {rowCount:0,rows:[]};
  active=false;return {rowCount:1,rows:[{id,status:'DESATIVADA'}]};
 }};
 const auth=(req,_res,next)=>{req.user={usuario:'auditor',perfil:req.get('x-fixture-role')};next()};
 const soAdmin=(req,res,next)=>req.user.perfil==='admin'?next():res.sendStatus(403);
 const app=express().use(governance({pool,auth,soAdmin}));
 const server=app.listen(0,'127.0.0.1');
 await new Promise((resolve,reject)=>{server.once('listening',resolve);server.once('error',reject)});
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const disable=role=>fetch('http://127.0.0.1:'+server.address().port+'/admin/comissao-extra/'+id+'/desativar',
  {method:'PATCH',headers:{'x-fixture-role':role}});
 assert.equal((await disable('afiliado')).status,403);
 assert.equal(updates,0);
 assert.equal((await disable('admin')).status,200);
 assert.equal((await disable('admin')).status,409);
});
