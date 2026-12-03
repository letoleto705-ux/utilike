'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {createHmac} = require('node:crypto');
const express = require('express');
const {createClient, productId, parseResponse} = require('../aliexpress-client');
const createRoutes = require('../aliexpress-routes');

const flags = {ALIEXPRESS_ENABLED: 'true', ALIEXPRESS_APP_KEY: 'test-app', ALIEXPRESS_APP_SECRET: 'test-secret'};

test('IDs longos e links diretos são tratados sem fetch ou arredondamento', () => {
  const id = '12345678901234567891';
  assert.equal(productId('https://pt.aliexpress.com/item/' + id + '.html?ref=1'), id);
  assert.equal(parseResponse('{"produto":' + id + ',"nome":"SKU ' + id + '"}').produto, id);
  for (const url of ['https://pt.aliexpress.com.example/item/123.html', 'https://a.aliexpress.com/_short',
    'https://www.aliexpress.com:8443/item/123.html', 'https://admin@aliexpress.com/item/123.html']) {
    assert.throws(() => productId(url));
  }
});

test('assinatura IOP distingue operação de sistema do método comercial', async () => {
  const requests = [];
  const client = createClient(flags, async (url, request) => {
    const parameters = Object.fromEntries(request.body);
    const signature = parameters.sign;
    delete parameters.sign;
    const prefix = url.includes('/rest/') ? '/auth/token/create' : '';
    const expected = createHmac('sha256', flags.ALIEXPRESS_APP_SECRET).update(prefix +
      Object.keys(parameters).sort().map(key => key + parameters[key]).join('')).digest('hex').toUpperCase();
    assert.equal(signature, expected);
    assert.equal(parameters.app_secret, undefined);
    assert.equal(request.redirect, 'error');
    requests.push({url, parameters});
    return new Response('{"code":"0","result":{"ok":true}}');
  });
  assert.deepEqual(await client.call('/auth/token/create', {code: 'test-code'}), {ok: true});
  await client.call('aliexpress.ds.product.get', {product_id: '1234'}, 'test-token');
  assert.equal(requests[0].url, 'https://api-sg.aliexpress.com/rest/auth/token/create');
  assert.equal(requests[1].url, 'https://api-sg.aliexpress.com/sync');
  assert.equal(requests[1].parameters.session, 'test-token');
});

test('configuração desativada não envia requisições', async () => {
  let called = false;
  const client = createClient({...flags, ALIEXPRESS_ENABLED: 'false'}, async () => { called = true; });
  await assert.rejects(client.call('aliexpress.ds.product.get'), {status: 423});
  assert.equal(called, false);
});

test('modo local seguro mantém status AliExpress e não monta o agendador', async t => {
  const originalSetInterval = global.setInterval;
  let intervals = 0;
  global.setInterval = () => { intervals++; return {unref(){}}; };
  const calls = [];
  const client = {enabled:true,keyConfigured:true,secretConfigured:true,assertEnabled(){},
    async call(...args){calls.push(args);return {};}};
  const pool = {async query(){return {rows:[]};}};
  let router;
  try {
    router = createRoutes(pool, {...flags, UTI_LIKE_LOCAL_SAFE_MODE:'true',
      ALIEXPRESS_ACCESS_TOKEN:'mock-token'}, client);
  } finally {
    global.setInterval = originalSetInterval;
  }
  assert.equal(intervals, 0);

  const app = express();
  app.use(router);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => server.once('listening', resolve).once('error', reject));
  t.after(() => server.close());
  const response = await fetch('http://127.0.0.1:' + server.address().port + '/status');
  assert.equal(response.status, 200);
  assert.equal((await response.json()).ativo, true);
  assert.deepEqual(calls, []);
});

test('fora do modo local seguro o agendador AliExpress continua montado', () => {
  const originalSetInterval = global.setInterval;
  let intervals = 0;
  global.setInterval = () => { intervals++; return {unref(){}}; };
  try {
    createRoutes({async query(){return {rows:[]};}}, {...flags, ALIEXPRESS_ACCESS_TOKEN:'mock-token'},
      {enabled:true,keyConfigured:true,secretConfigured:true,assertEnabled(){},async call(){return {};}});
  } finally {
    global.setInterval = originalSetInterval;
  }
  assert.equal(intervals, 1);
});

test('rotas recusam divergência de identidade e escrita a partir de outro site', async t => {
  const calls = [];
  const client = {assertEnabled() {}, async call(method, data) {
    calls.push({method,data});
    return {ae_item_base_info_dto: {product_id: '222'}};
  }};
  const pool = {async query() { return {rows: []}; }};
  const app = express();
  app.use(express.json(), createRoutes(pool, {ALIEXPRESS_ACCESS_TOKEN: 'mock-token'}, client));
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => server.once('listening', resolve).once('error', reject));
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  assert.equal((await fetch(base + '/produto?id=111')).status, 409);
  assert.equal((await fetch(base + '/produto?id=222')).status, 200);
  assert.equal(calls[0].data.product_id, '111');
  assert.equal((await fetch(base + '/importados', {method:'POST', headers: {'Sec-Fetch-Site': 'cross-site'}})).status, 403);
  assert.equal(calls.length, 2);
});


test('curadoria calcula prévia sem gravar e exige aprovação autenticada para importar', async t => {
  const queries = [];
  const sample = {
    ae_item_base_info_dto: {product_id:'341'},
    ae_item_sku_info_dtos:[{sku_id:'sku-1',sku_available_stock:8}],
    ae_multimedia_info_dto:{image_urls:'https://example.invalid/item.jpg'}
  };
  const db = {release(){}, async query(sql,args) {
    queries.push(sql);
    if (sql.includes('INSERT INTO public.fornecedor_api_produtos')) {
      return {rows:[{id_externo:args[1],dados:args[2],revisao:args[3],versao:'1'}]};
    }
    return {rows:[]};
  }};
  const pool = {query:db.query,connect:async()=>db};
  const client = {assertEnabled(){},async call(){return sample;}};
  const app=express();
  app.use(express.json(), (req,res,next)=>{req.user={usuario:req.get('X-Test-User')||'administrador'};next();},
    createRoutes(pool,{ALIEXPRESS_ACCESS_TOKEN:'mock-token'},client));
  const server=app.listen(0,'127.0.0.1');
  await new Promise((resolve,reject)=>server.once('listening',resolve).once('error',reject));
  t.after(()=>server.close());
  const base='http://127.0.0.1:'+server.address().port;
  const data=await (await fetch(base+'/produto?id=341&curadoria=true')).json();
  assert.equal(typeof data.ticket,'string');
  const body={ticket:data.ticket,custo:30,moeda:'BRL',margem:40,frete:20,estoque:8,
    nome:'Produto',categoria:'Casa',evidencia:'Conferido no teste',sku:'sku-1',confirmado:true,traducaoPendente:'on'};
  const post=(path,user,contents=body)=>fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json','X-Test-User':user},body:JSON.stringify(contents)});
  const wrong=await post('/curadoria/341/previsao','outro-administrador');
  assert.equal(wrong.status,409);
  const preview=await post('/curadoria/341/previsao','administrador');
  assert.equal(preview.status,200);
  assert.equal((await preview.json()).price.precoVitrine,70);
  assert.ok(queries.every(sql=>!/\b(INSERT|UPDATE|DELETE)\b/.test(sql)));
  const approved=await post('/curadoria/341/aprovar','administrador');
  assert.equal(approved.status,200);
  assert.equal((await approved.json()).revisao.traducaoPendente,true);
  assert.ok(queries.some(sql=>sql.includes('WHERE fornecedor_api_produtos.produto_id IS NULL')));
  assert.ok(queries.some(sql=>sql.includes('fornecedor_api_eventos')));
  assert.ok(queries.every(sql=>!sql.includes('UPDATE public.config')));
});



test('categorias são reutilizadas e resultados sem categoria aguardam detalhes', async t => {
  const calls=[];
  const pool={query:async()=>({rows:[]})};
  const client={assertEnabled(){},async call(method,business){
    calls.push({method,business});
    if(method==='aliexpress.ds.category.get') return [{category_id:'7',category_name:'Casa'}];
    return {pageSize:2,totalCount:2,products:[{itemId:'401',categoryId:'8'},{itemId:'402',title:'Sem categoria'}]};
  }};
  const app=express();
  app.use(createRoutes(pool,{ALIEXPRESS_ACCESS_TOKEN:'mock'},client));
  const server=app.listen(0,'127.0.0.1');
  await new Promise((resolve,reject)=>server.once('listening',resolve).once('error',reject));
  t.after(()=>server.close());
  const base='http://127.0.0.1:'+server.address().port;
  for (const query of ['','','?atualizar=true']) assert.equal((await fetch(base+'/categorias'+query)).status,200);
  assert.equal(calls.length,2);
  assert.equal((await fetch(base+'/pesquisa?categorias=7')).status,400);
  const response=await fetch(base+'/pesquisa?termo=casa&categorias=7&quantidade=100');
  assert.equal(response.status,200);
  assert.deepEqual((await response.json()).itens.map(item=>item.id),['402']);
  assert.equal(calls.at(-1).business.page_size,100);
});

