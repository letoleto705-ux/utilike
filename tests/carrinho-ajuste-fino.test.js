'use strict';

const assert=require('node:assert/strict');
const { readFileSync }=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const express=require('express');
const vitrine=require('../vitrine-routes');
const checkout=require('../checkout-uk-routes');

const file=name=>readFileSync(path.resolve(__dirname,'..',name),'utf8');
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const shirt={id:'camisa',nome:'Camisa',categoria:'Moda',precoPor:40,imagem:'https://example.test/base.png',variantes:[
 {id:'azul',precoPor:45.5,imagem:'https://example.test/azul.png'},
 {id:'verde',precoPor:55}
]};
const record=(n,usuario,produto_id,variacao_id,quantidade)=>({id:id(n),usuario,produto_id,variacao_id,quantidade});
const result=(...rows)=>({rows,rowCount:rows.length});

async function fixture(t,legacy=false){
 const rows=[
  record(1,'pessoa-a','camisa','azul',2),
  record(2,'pessoa-a','camisa','verde',1),
  record(3,'pessoa-a','fora','',1),
  record(4,'pessoa-b','camisa','verde',5)
 ];
 const pool={
  async connect(){return {query:pool.query,release(){}};},
  async query(sql,params=[]){
   if(sql.includes("to_regclass('public.uk_identidades')"))return result(legacy?{}:{identidades:true,itens:true});
   if(sql==='BEGIN'||sql==='COMMIT')return result();
   if(sql.startsWith('SELECT id FROM checkout_uk.carrinhos_guardados'))return result();
   if(sql.startsWith('INSERT INTO checkout_uk.carrinhos_guardados'))return result({id:params[1],migrado_legado:true});
   if(sql.startsWith('INSERT INTO public.uk_identidades'))return result({id:params[0]});
   if(sql.includes('AND i.id=ANY'))return result(...rows.filter(x=>x.usuario===params[0]&&params.at(-1).includes(x.id)));
   if(sql.startsWith('SELECT id,produto_id,variacao_id,quantidade FROM'))return result(...rows.filter(x=>x.usuario===params[0]));
   if(sql.startsWith('UPDATE public.uk_carrinho_itens')||sql.startsWith('UPDATE checkout_uk.carrinho_itens_guardados')){
    const [owner,quantity]=legacy?[params[1],params[2]]:[params[2],params[1]];
    const item=rows.find(x=>x.id===params[0]&&x.usuario===owner);
    if(!item)return result();
    item.quantidade=quantity;
    return result(item);
   }
   if(sql.startsWith('DELETE FROM public.uk_carrinho_itens')||sql.startsWith('DELETE FROM checkout_uk.carrinho_itens_guardados')){
    const index=rows.findIndex(x=>x.id===params[0]&&x.usuario===params[1]);
    if(index>=0)rows.splice(index,1);
    return result();
   }
   if(sql.includes('FROM checkout_uk.uk_atribuicoes')||sql.includes('FROM config'))return result();
   if(sql.includes("to_regclass('public.uk_cupom_campanhas')"))return result({campanhas:true});
   if(sql.includes('FROM public.uk_cupom_campanhas c'))return result({
    id:'campanha',nome_comercial:'Oferta',tipo_beneficio:'produto_percentual',percentual:10,
    publico_beneficiado:'todos',compra_minima_cents:0,produtos:[{id:'camisa',variant:'azul'}],categorias:[]
   });
   throw new Error('Consulta fora da fixture: '+sql);
  }
 };
 const auth=(req,res,next)=>{
  const usuario=req.get('x-fixture-user');
  if(!usuario)return res.status(401).json({erro:'Sessão expirada'});
  req.user={usuario,perfil:'cliente'};next();
 };
 const app=express().use(express.json());
 const dependencies={pool,auth,soAdmin:auth,lerCatalogoPublico:async()=>[shirt]};
 app.use('/api/vitrine',vitrine(dependencies));
 app.use('/api/checkout-uk',checkout(dependencies));
 const server=app.listen(0,'127.0.0.1');
 await new Promise((resolve,reject)=>{server.once('listening',resolve);server.once('error',reject);});
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 return async (route,{usuario='pessoa-a',method='GET',body}={})=>{
  const headers={'content-type':'application/json',...(usuario?{'x-fixture-user':usuario}:{})};
  const res=await fetch('http://127.0.0.1:'+server.address().port+route,
   {method,headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(5000)});
  return {status:res.status,body:await res.json()};
 };
}

for(const legacy of [false,true]){
 test('Carrinho '+(legacy?'legado':'por identidade')+' e checkout isolam contas e selecionam a variante por linha',async t=>{
  const request=await fixture(t,legacy);
  const cart='/api/vitrine/carrinho';
  const quote='/api/checkout-uk/cotacao';
  const {body}=await request(cart);
  assert.deepEqual(body.itens.map(row=>[row.id,row.disponivel]),[[id(1),true],[id(2),true],[id(3),false]]);
  assert.equal(body.itens[0].produto.imagem,shirt.variantes[0].imagem);
  assert.equal(body.itens[0].produto.preco,45.5);
  const selection={method:'POST',body:{carrinhoIds:[id(1),id(1)],adicionais:[{produtoId:'camisa',variacaoId:'verde',quantidade:15}]}};
  const {body:quoted}=await request(quote,selection);
  assert.deepEqual(quoted.itens.map(row=>[row.carrinhoItemId,row.variacaoId,row.quantidade]),[[id(1),'azul',2]]);
  assert.equal(quoted.subtotal,91);
  assert.equal(quoted.frete,null);
  assert.equal(quoted.total,null);
  assert.equal((await request(quote,{...selection,usuario:'pessoa-b'})).status,409);
  assert.equal((await request(quote,{...selection,usuario:null})).status,401);
  assert.equal((await request(quote,{...selection,body:{...selection.body,carrinhoIds:[]}})).status,400);
  const discounted=await request(quote+'-cupom',{...selection,body:{...selection.body,codigo:'OFERTA'}});
  assert.equal(discounted.body.subtotalComDesconto,81.9);
  assert.equal(discounted.body.frete,null);
  const patch=await request(cart+'/itens/'+id(1),{method:'PATCH',body:{quantidade:3}});
  assert.equal(patch.body.itens[0].quantidade,3);
  assert.equal((await request(quote,selection)).body.subtotal,136.5);
  assert.equal((await request(cart+'/itens/'+id(4),{method:'PATCH',body:{quantidade:1}})).status,404);
  await request(cart+'/itens/'+id(1),{method:'DELETE'});
  assert.deepEqual((await request(cart)).body.itens.map(row=>row.id),[id(2),id(3)]);
  assert.equal((await request(cart,{usuario:'pessoa-b'})).body.itens[0].quantidade,5);
 });
}

class Element {
 constructor(tag,text=''){this.tag=tag;this.textContent=text;this.children=[];this.dataset={};this.classList={add(){}};}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;this.textContent='';}
 setAttribute(name,value){this[name]=value;}
 insertBefore(node,before){
  const index=this.children.indexOf(before);
  if(index===-1)throw new Error("The node before which the new node is to be inserted is not a child of this node");
  this.children.splice(index,0,node);
 }
}
test('UI distingue falha, vazio e indisponibilidade, mantém seleção e espelho ao atualizar',async()=>{
 const elements=new Map(),storage=new Map(),warnings=[];
 const get=key=>{if(!elements.has(key))elements.set(key,new Element('div'));return elements.get(key);};
 const el=(tag,_class,text)=>new Element(tag,text);
 const product={nome:'Camisa',preco:45.5};
 let items=[{id:id(1),produtoId:'camisa',variacaoId:'azul',quantidade:2,disponivel:true,produto:product}];
 let cartError,mirrorError=true,apiCalls=0,auth={user:{usuario:'pessoa-a',perfil:'cliente'}};
 const location={};
 vm.runInNewContext(file('public/carrinho-uk.js'),{
  document:{getElementById:get,body:new Element('body'),querySelectorAll:()=>[]},location,confirm:()=>true,
  sessionStorage:{setItem:(key,value)=>storage.set(key,value)},console:{warn:(...args)=>warnings.push(args)},
  UK:{
   ready:Promise.resolve(),auth:()=>auth,el,bottom(){},image:()=>null,money:n=>n.toFixed(2),
   contextHref:value=>value,card:entry=>el('a','',entry.id),
   async catalogoCompleto(){if(mirrorError)throw Error('fixture de erro visual');return [shirt,{id:'outro'}];},
   async api(url,opts={}){
    apiCalls++;
    if(cartError)throw cartError;
    if(opts.method==='PATCH')items=items.map(item=>item.id===id(1)?{...item,quantidade:JSON.parse(opts.body).quantidade}:item);
    if(opts.method==='DELETE')items=items.filter(item=>item.id!==id(1));
    return {itens:items};
   }
  }
 });
 await new Promise(setImmediate);
 const root=get('cartRows'),mirror=get('cartRecommendations');
 assert.equal(root.children.length,1);
 assert.equal(get('subtotal').textContent,'91.00');
 assert.match(mirror.children[0].textContent,/Não foi possível/);

 mirrorError=false;
 items=[...items,{id:id(2),produtoId:'camisa',variacaoId:'verde',quantidade:1,disponivel:false,produto:product}];
 await get('refresh').onclick();
 await get('refresh').onclick();
 assert.equal(root.children.length,2);
 assert.equal(root.children[1].children[0].disabled,true);
 assert.deepEqual(mirror.children.map(x=>x.textContent),['outro']);
 const check=root.children[0].children[0];
 check.checked=false;check.onchange();
 assert.equal(get('subtotal').textContent,'0.00');
 get('selectAll').onchange({target:{checked:true}});
 assert.equal(get('subtotal').textContent,'91.00');

 await root.children[0].children[3].children[0].children[2].onclick();
 assert.equal(get('subtotal').textContent,'136.50');
 get('goCheckoutBtn').onclick();
 assert.equal(location.href,'checkout.html?origem=carrinho');
 assert.deepEqual(JSON.parse(storage.get('uk_checkout_selecao_itens')).ids,[id(1)]);
 await root.children[0].children[3].children[1].onclick();
 assert.equal(get('goCheckoutBtn').disabled,true);

 cartError=Object.assign(new Error('Erro técnico da fixture'),{status:503});
 await get('refresh').onclick();
 assert.match(root.children[0].textContent,/não puderam ser carregados/);
 assert.doesNotMatch(get('feedback').textContent,/fixture/);
 cartError=null;items=[];
 await get('refresh').onclick();
 assert.match(root.children[0].textContent,/está vazio/);
 assert.equal(root.children[1].href,'index.html');
 cartError=Object.assign(new Error('Sessão'),{status:401});
 await get('refresh').onclick();
 assert.equal(root.children[1].href,'login.html?retorno=carrinho');
 auth=null;
 const calls=apiCalls;
 await get('refresh').onclick();
 assert.equal(apiCalls,calls);
 assert.ok(warnings.length>=3);
});
