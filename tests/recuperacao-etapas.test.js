'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const bcrypt = require('bcryptjs');
const mount = require('../recovery-routes');

function fixture() {
  const routes = new Map(), records = [], notifications = [], cookies = {}, passwords = new Map();
  const account = { usuario:'teste',perfil:'cliente' };
  let stamp;
  const rows = (...items) => ({rows:items,rowCount:items.length});
  const db = {
    async query(sql, values = []) {
      if (/^(BEGIN|COMMIT|ROLLBACK|SELECT pg_advisory)/.test(sql)) return rows();
      if (sql.includes('FROM (')) return values[0]===account.usuario ? rows(account) : rows();
      if (sql.includes('count(*)')) return rows({total:0});
      if (sql.startsWith('INSERT INTO public.uk_recuperacoes')) {
        const id = '00000000-0000-0000-0000-' + String(records.length+1).padStart(12,'0');
        records.push({id,usuario:values[0],perfil:values[1],referencia_hash:values[2],estado:'aguardando',
          criado_em:new Date(),tentativas:0,historico:JSON.parse(values[3])});
        return rows({id});
      }
      if (/^INSERT INTO public\.(notificacoes_afiliados|uk_notificacoes)/.test(sql)) { notifications.push(values); return rows(); }
      if (sql.includes('WHERE referencia_hash=')) return rows(...records.filter(row=>row.referencia_hash===values[0]));
      if (sql.startsWith('SELECT * FROM public.uk_recuperacoes WHERE id=')) return rows(...records.filter(row=>row.id===values[0]&&row.usuario));
      if (sql.startsWith('SELECT r.id')) return rows(...records.filter(row=>row.usuario));
      if (sql.startsWith('INSERT INTO config')) { stamp=values[0]; return rows(); }
      if (sql.startsWith('UPDATE contas')) { passwords.set(values[0],values[1]); return rows(account); }
      if (sql.startsWith('UPDATE afiliados')) return rows();
      if (sql.includes('WHERE usuario=$1 AND id<>$2')) {
        records.filter(row=>row.usuario===values[0] && row.id!==values[1]).forEach(row=>{row.estado='cancelada';});
        return rows();
      }
      const row = records.find(record=>record.id===values[0]);
      if (sql.includes("estado='autorizada'")) {
        Object.assign(row,{estado:'autorizada',token_hash:values[1],expira_em:new Date(Date.now()+900000),tentativas:0});
      } else if (sql.includes('tentativas=tentativas+1')) {
        row.tentativas++; row.estado=values[1];
      } else if (sql.includes("estado='validada'")) {
        Object.assign(row,{estado:'validada',token_hash:null,autorizacao_hash:values[1],autorizacao_expira_em:new Date(Date.now()+600000)});
      } else if (sql.includes("estado='concluida'")) {
        Object.assign(row,{estado:'concluida',autorizacao_hash:null});
      } else if (sql.includes("estado='rejeitada'")) {
        row.estado='rejeitada';
      } else if (sql.includes("estado='cancelada'")) {
        row.estado='cancelada';
      } else if (!sql.includes('SET historico=')) {
        throw new Error('Consulta não prevista no teste: '+sql);
      }
      row.historico.push(...JSON.parse(values.at(-1)));
      return rows();
    },
    release() {}
  };
  const router = Object.fromEntries(['get','post'].map(method=>[method,(path,...handlers)=>routes.set(method+' '+path,handlers)]));
  const auth = (_req,_res,next) => next();
  const soAdmin = (req,res,next) => req.user?.perfil==='admin' ? next() : res.status(403).json({erro:'Restrito'});
  mount(router,{
    pool:{query:db.query,connect:async()=>db}, auth,soAdmin,limitarTentativas:auth,
    jwtSecret:'chave-exclusiva-fixture',adminUsuario:'admin',ck:req=>req.cookies,
    cookie:(req,_res,name,value)=>{req.cookies[name]=value},
    wrap:handler=>async(req,res)=>{
      try { await handler(req,res); }
      catch(error) { if (!error.status) throw error; res.status(error.status).json({erro:error.message}); }
    },
    text:(value,limit)=>String(value??'').trim().slice(0,limit),nick:value=>value.toLowerCase()
  });
  async function call(route,body={}, options={}) {
    const req={body,cookies:options.cookies||cookies,user:options.admin?{usuario:'admin',perfil:'admin'}:null};
    const res={code:200,set(){},status(value){this.code=value;return this},json(value){this.body=value;return this}};
    const handlers=routes.get(route.replace(' ',' /recuperacao/'));
    let i=0;
    const next=()=>handlers[i++]?.(req,res,next);
    await next();
    return res;
  }
  return {call,records,cookies,notifications,passwords,get stamp(){return stamp}};
}
const admin={admin:true};
const request = (f, cookies) => f.call('post solicitar',{identificador:'teste'},cookies&&{cookies});
async function issue(f,id) {
  await f.call('post decidir',{id,acao:'analisar'},admin);
  const result=await f.call('post decidir',{id,acao:'autorizar',identidadeConfirmada:true},admin);
  assert.equal(result.code,200);
  return result.body.codigo;
}

test('Referência anônima, aviso e decisão administrativa vinculam a solicitação', async()=>{
  const f=fixture(), other={};
  const known=await request(f);
  const unknown=await f.call('post solicitar',{identificador:'desconhecido'},{cookies:other});
  assert.equal(known.code,202);
  assert.deepEqual(known.body,unknown.body);
  assert.equal(f.notifications.length,1);
  assert.equal((await f.call('get solicitacoes')).code,403);
  assert.equal((await f.call('get estado',{}, {cookies:{}})).body.estado,'inicial');
  assert.equal((await f.call('get estado')).body.estado,'aguardando');
  const id=f.records[0].id;
  assert.equal((await f.call('post decidir',{id,acao:'autorizar',identidadeConfirmada:true},admin)).code,409);
  await f.call('post decidir',{id,acao:'rejeitar'},admin);
  assert.equal((await f.call('get solicitacoes',{},admin)).body.solicitacoes[0].estado,'rejeitada');
  assert.deepEqual((await f.call('get estado')).body,(await f.call('get estado',{},{cookies:other})).body);
});

test('Código reemitido invalida o anterior, expira e bloqueia na quinta tentativa', async()=>{
  const f=fixture();
  await request(f);
  const id=f.records[0].id;
  const old=await issue(f,id);
  const current=await issue(f,id);
  assert.notEqual(old,current);
  assert.equal((await f.call('post verificar',{codigo:old})).code,409);
  for(let n=0;n<4;n++)await f.call('post verificar',{codigo:'incorreto'});
  assert.equal((await f.call('get estado')).body.estado,'expirada');
  assert.equal((await f.call('post verificar',{codigo:current})).code,409);
  const fresh=fixture();
  await request(fresh);
  const expiring=await issue(fresh,fresh.records[0].id);
  fresh.records[0].expira_em=new Date(Date.now()-1);
  assert.equal((await fresh.call('post verificar',{codigo:expiring})).code,409);
});

test('Grant temporário, vinculado, descarta código e impede redefinição ou reutilização indevida', async()=>{
  const f=fixture(), another={};
  await request(f);
  await request(f,another);
  const code=await issue(f,f.records[0].id);
  await issue(f,f.records[1].id);
  assert.equal((await f.call('post verificar',{codigo:code},{cookies:another})).code,409);
  const payload={novaSenha:'senha-nova-fixture',confirmacaoSenha:'senha-nova-fixture'};
  assert.equal((await f.call('post trocar',payload)).code,403);
  assert.equal((await f.call('post verificar',{codigo:code})).body.estado,'validada');
  assert.equal(f.records[0].token_hash,null);
  assert.equal((await f.call('post verificar',{codigo:code})).code,409);
  const copied={...f.cookies};
  assert.equal((await f.call('post trocar',{...payload,confirmacaoSenha:'diferente'})).code,400);
  assert.equal((await f.call('post trocar',payload)).body.estado,'concluida');
  assert.equal(f.stamp,'uk_sessoes_redefinidas:teste');
  assert.ok(await bcrypt.compare(payload.novaSenha,f.passwords.get('teste')));
  assert.equal(await bcrypt.compare('senha-anterior-fixture',f.passwords.get('teste')),false);
  assert.equal((await f.call('post trocar',payload,{cookies:copied})).code,403);
  assert.equal((await f.call('get estado',{},{cookies:another})).body.estado,'cancelada');
  assert.equal(f.notifications.at(-1)[0],'teste');
});

test('O HTML inicial oculta e desabilita as etapas protegidas',()=>{
  const html=fs.readFileSync(require('node:path').join(__dirname,'../public/login.html'),'utf8');
  assert.match(html, /<form id="recoveryRequestForm" method="post">/);
  assert.match(html, /<form id="recoveryVerifyForm"[^>]+hidden>\s*<fieldset disabled>/);
  assert.match(html, /<form id="recoveryForm"[^>]+hidden>\s*<fieldset disabled>/);
});

test('A interface retoma pelo cookie e alterna apenas após a resposta do servidor',async()=>{
  const vm=require('node:vm');
  const pending=[];
  const elements=new Map();
  let returned={estado:'aguardando'};
  const calls=[];
  function element(id) {
    if(!elements.has(id)){
      const control={disabled:false,hidden:false};
      elements.set(id,{
        hidden:false,control,value:'',classList:{toggle(){}},
        querySelectorAll:()=>[control],querySelector:()=>control,addEventListener(){},reset(){control.value='';}
      });
    }
    return elements.get(id);
  }
  for(const id of ['recoveryVerifyForm','recoveryForm'])element(id).hidden=true;
  const window={};
  const document={getElementById:element,addEventListener(){},hidden:false};
  vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../public/login-recovery.js'),'utf8'),{
    document,window,
    UK:{async api(url){calls.push(url);return returned}},
    clearTimeout(){},
    setTimeout(fn,delay){assert.equal(delay,15000);pending.push(fn);return pending.length;}
  });
  await window.UtiLikeRecovery.open();
  assert.equal(element('recoveryRequestForm').hidden,true);
  assert.equal(element('recoveryVerifyForm').hidden,true);
  assert.equal(element('recoveryForm').control.disabled,true);
  returned={estado:'autorizada',usuario:'teste'};
  await pending.shift()();
  assert.equal(element('recoveryVerifyForm').hidden,false);
  assert.equal(element('recoveryUser').value,'teste');
  assert.equal(element('recoveryForm').hidden,true);
  returned={estado:'validada'};
  await pending.shift()();
  assert.equal(element('recoveryVerifyForm').control.disabled,true);
  assert.equal(element('recoveryForm').hidden,false);
  returned={estado:'concluida'};
  await pending.shift()();
  assert.equal(element('recoveryForm').control.disabled,true);
  assert.equal(element('recoveryLogin').hidden,false);
  assert.ok(calls.every(path=>path==='/api/uk/recuperacao/estado'));
});

test('A marca de redefinição invalida sessões antigas e conserva sessões novas e administrativas',async()=>{
  const vm=require('node:vm');
  const source=fs.readFileSync(require('node:path').join(__dirname,'../server.js'),'utf8');
  const start=source.indexOf('async function sessaoAnteriorARedefinicao');
  const end=source.indexOf('async function lerConfig',start);
  const marker=1700000000250;
  const check=vm.runInNewContext(source.slice(start,end)+';sessaoAnteriorARedefinicao',{
    async q(_sql,params) {
      assert.equal(params[0],'uk_sessoes_redefinidas:teste');
      return {rows:[{valor:marker}]};
    }
  });
  const user={perfil:'cliente',usuario:'teste'};
  assert.equal(await check({}, {...user,iat:1700000000}),true);
  assert.equal(await check({}, {...user,sessaoEmitidaEm:marker-1}),true);
  assert.equal(await check({}, {...user,sessaoEmitidaEm:marker+1}),false);
  assert.equal(await check({}, {...user,perfil:'admin',iat:1700000000}),false);
});
