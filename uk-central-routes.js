'use strict';
/* Uti Like — identidade e sacola central no Neon. Nunca usa localStorage para sacola. */
const express=require('express');
const crypto=require('crypto');
const jwt=require('jsonwebtoken');
const bcrypt=require('bcryptjs');
const {marcarCadastroFinanceiro}=require('./financeiro-origens');
const { MAX_AFFILIATE_LEVELS, resolveAffiliateChain } = require('./affiliate-chain');
module.exports=function centralUK({pool,auth,soAdmin,jwtSecret,limitarTentativas,adminUsuario='admin',revogarSessao=()=>{},financeiroAmbiente=null}){
 const r=express.Router(),wrap=f=>(req,res,next)=>Promise.resolve().then(()=>f(req,res,next)).catch(next);
 const text=(x,n=250)=>String(x??'').trim().slice(0,n);
 const nick=x=>text(x,80).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,'-');
 const ck=req=>Object.fromEntries(String(req.headers.cookie||'').split(';').map(s=>{const i=s.indexOf('=');return i<0?['','']:[s.slice(0,i).trim(),s.slice(i+1).trim()]}));
 const secure=req=>req.secure || req.get('x-forwarded-proto')==='https';
 function cookie(req,res,name,value,maxAge,path='/'){res.append('Set-Cookie',`${name}=${encodeURIComponent(value)}; Path=${path}; HttpOnly; SameSite=Lax; Max-Age=${maxAge}; ${secure(req)?'Secure; ':''}Priority=High`)}
 function decode(req,name){try{return jwt.verify(decodeURIComponent(ck(req)[name]||''),jwtSecret)}catch{return null}}
 const identity=req=>req.user ? (req.user.perfil==='admin'?'admin:'+nick(req.user.usuario):'pessoa:'+nick(req.user.usuario)) : null;
 async function validateAffiliateReading(body, db){
  const regulation=(await db.query(`SELECT id,numero_versao,conteudo_sha256 FROM public.afiliado_regulamentos WHERE status='publicada' AND aceite_obrigatorio=true AND (inicio_vigencia IS NULL OR inicio_vigencia<=now()) ORDER BY inicio_vigencia DESC NULLS LAST,publicado_em DESC LIMIT 1`)).rows[0];
  if(!regulation)throw Object.assign(Error('Não existe regulamento oficial publicado para novas afiliações.'),{status:409});
  const token=String(body?.termosLeituraToken||''),[payload,signature]=token.split('.');let valid=false;
  try{const expected=crypto.createHmac('sha256',jwtSecret).update(payload).digest('base64url'),decoded=JSON.parse(Buffer.from(payload,'base64url').toString('utf8'));valid=crypto.timingSafeEqual(Buffer.from(signature||''),Buffer.from(expected))&&decoded.id===regulation.id&&decoded.version===regulation.numero_versao&&decoded.hash===regulation.conteudo_sha256&&Date.now()-Number(decoded.issuedAt)<=1800000}catch{}
  if(!valid||String(body?.termosNumeroVersao||'')!==regulation.numero_versao||String(body?.termosHash||'')!==regulation.conteudo_sha256)throw Object.assign(Error('Confirmação do regulamento oficial ausente ou expirada.'),{status:409});
  return regulation;
 }
 const publicUser=async req=>{
  if(!req.user)return null;
  const {usuario,perfil}=req.user;
  if(perfil==='admin')return {usuario,nome:'Administrador (Central)',perfil};
  const table=perfil==='afiliado'?'afiliados':'contas';
  const x=await pool.query(`SELECT usuario,nome,email,telefone FROM ${table} WHERE usuario=$1`,[usuario]);
  if(!x.rowCount)return null;return {...x.rows[0],perfil};
 };
 async function syncProfile(db,account,body){
  const tables=(await db.query("SELECT to_regclass('public.uk_identidades') AS identidades,to_regclass('public.uk_perfis') AS perfis,to_regclass('public.uk_enderecos') AS enderecos")).rows[0]||{};
  if(!tables.identidades||!tables.perfis)return;
  const id=(await db.query(`INSERT INTO public.uk_identidades(usuario) VALUES($1) ON CONFLICT(usuario) DO UPDATE SET usuario=EXCLUDED.usuario RETURNING id`,[account.usuario])).rows[0].id;
  await db.query(`INSERT INTO public.uk_perfis(identidade_id,nome,email,telefone) VALUES($1,$2,$3,$4) ON CONFLICT(identidade_id) DO UPDATE SET nome=EXCLUDED.nome,email=EXCLUDED.email,telefone=EXCLUDED.telefone,atualizado_em=now()`,[id,account.nome,account.email,account.telefone||'']);
  const e=body.endereco||body;if(tables.enderecos&&/^\d{8}$/.test(String(e.cep||''))&&e.logradouro&&e.numero&&e.bairro&&e.cidade&&/^[A-Za-z]{2}$/.test(String(e.uf||''))) await db.query(`INSERT INTO public.uk_enderecos(identidade_id,destinatario,cep,logradouro,numero,complemento,bairro,cidade,uf) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(identidade_id) DO UPDATE SET destinatario=EXCLUDED.destinatario,cep=EXCLUDED.cep,logradouro=EXCLUDED.logradouro,numero=EXCLUDED.numero,complemento=EXCLUDED.complemento,bairro=EXCLUDED.bairro,cidade=EXCLUDED.cidade,uf=EXCLUDED.uf,atualizado_em=now()`,[id,account.nome,String(e.cep),text(e.logradouro,150),text(e.numero,20),text(e.complemento,120),text(e.bairro,100),text(e.cidade,100),text(e.uf,2).toUpperCase()]);
 }
 function anonymous(req,res){const data=decode(req,'uk_visitante');if(data?.tipo==='visitante' && /^[a-f0-9-]{36}$/i.test(data.id))return 'visitante:'+data.id;
  const id=crypto.randomUUID();cookie(req,res,'uk_visitante',jwt.sign({tipo:'visitante',id},jwtSecret,{expiresIn:'90d'}),90*86400);return 'visitante:'+id;
 }
 function owner(req,res){return identity(req)||anonymous(req,res)}
 const items=async id=>(await pool.query('SELECT produto_id AS "produtoId",variacao_id AS "variacaoId",quantidade FROM checkout_uk.uk_sacola_itens WHERE identidade=$1 ORDER BY atualizado_em,produto_id',[id])).rows;
 function parsed(raw){const a=Array.isArray(raw)?raw:[];if(a.length>4000)throw Object.assign(Error('Excesso de linhas na sacola.'),{status:413});const out=[];for(const x of a){const produtoId=text(x?.produtoId??x?.id,250),variacaoId=text(x?.variacaoId??'',160),quantidade=Number(x?.quantidade??x?.qtd);if(!produtoId||!Number.isSafeInteger(quantidade)||quantidade<1||quantidade>99)throw Object.assign(Error('Item ou quantidade inválida.'),{status:400});out.push({produtoId,variacaoId,quantidade})}return out}
 async function merge(from,to,marker){if(from===to)return;const db=await pool.connect();try{await db.query('BEGIN');const got=await db.query('INSERT INTO checkout_uk.uk_sacola_migracoes(identidade,origem) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING identidade',[to,marker]);if(got.rowCount){await db.query(`INSERT INTO checkout_uk.uk_sacola_itens(identidade,produto_id,variacao_id,quantidade)
 SELECT $1,produto_id,variacao_id,quantidade FROM checkout_uk.uk_sacola_itens WHERE identidade=$2
 ON CONFLICT(identidade,produto_id,variacao_id) DO UPDATE SET quantidade=LEAST(99,checkout_uk.uk_sacola_itens.quantidade+EXCLUDED.quantidade),atualizado_em=now()`,[to,from]);await db.query('DELETE FROM checkout_uk.uk_sacola_itens WHERE identidade=$1',[from])}await db.query('COMMIT')}catch(e){await db.query('ROLLBACK').catch(()=>{});throw e}finally{db.release()}}
 async function reconcile(req,res){const id=owner(req,res);if(req.user){
const visitor=decode(req,'uk_visitante');if(visitor?.tipo==='visitante'&&visitor.id)await merge('visitante:'+visitor.id,id,'visita:'+visitor.id);
  // Conserva a sacola 009 anterior para ambos perfis, se existir, sem copiar repetidamente.
  const exists=await pool.query("SELECT to_regclass('checkout_uk.sacola_itens') AS tabela");if(exists.rows[0]?.tabela){const db=await pool.connect();try{await db.query('BEGIN');const marker='sacola_009:'+req.user.usuario;const got=await db.query('INSERT INTO checkout_uk.uk_sacola_migracoes(identidade,origem) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING identidade',[id,marker]);if(got.rowCount)await db.query(`INSERT INTO checkout_uk.uk_sacola_itens(identidade,produto_id,variacao_id,quantidade)
 SELECT $1,produto_id,variacao_id,quantidade FROM checkout_uk.sacola_itens WHERE usuario=$2
 ON CONFLICT(identidade,produto_id,variacao_id) DO NOTHING`,[id,req.user.usuario]);await db.query('COMMIT')}catch(e){await db.query('ROLLBACK').catch(()=>{});throw e}finally{db.release()}}}
 return id}
 // As rotas públicas só utilizam cookie assinado e um identificador aleatório de visitante.
 r.get('/sacola',wrap(async(req,res)=>{const id=await reconcile(req,res);res.set('Cache-Control','no-store').json({itens:await items(id),autenticado:!!req.user})}));
 r.post('/sacola/itens',wrap(async(req,res)=>{const id=await reconcile(req,res),[x]=parsed([req.body]);await pool.query(`INSERT INTO checkout_uk.uk_sacola_itens(identidade,produto_id,variacao_id,quantidade) VALUES($1,$2,$3,$4)
 ON CONFLICT(identidade,produto_id,variacao_id) DO UPDATE SET quantidade=LEAST(99,checkout_uk.uk_sacola_itens.quantidade+EXCLUDED.quantidade),atualizado_em=now()`,[id,x.produtoId,x.variacaoId,x.quantidade]);res.status(201).json({itens:await items(id)})}));
 r.patch('/sacola/itens',wrap(async(req,res)=>{const id=await reconcile(req,res),[x]=parsed([req.body]);const changed=await pool.query(`UPDATE checkout_uk.uk_sacola_itens SET quantidade=$4,atualizado_em=now() WHERE identidade=$1 AND produto_id=$2 AND variacao_id=$3`,[id,x.produtoId,x.variacaoId,x.quantidade]);if(!changed.rowCount)return res.status(404).json({erro:'Item não encontrado na sacola.'});res.json({itens:await items(id)})}));
 r.delete('/sacola/itens',wrap(async(req,res)=>{const id=await reconcile(req,res),produtoId=text(req.body?.produtoId,250),variacaoId=text(req.body?.variacaoId,160);if(!produtoId)return res.status(400).json({erro:'Informe o produto.'});await pool.query('DELETE FROM checkout_uk.uk_sacola_itens WHERE identidade=$1 AND produto_id=$2 AND variacao_id=$3',[id,produtoId,variacaoId]);res.json({itens:await items(id)})}));
 // Migra UMA VEZ os dados legados de cada navegador, sem armazenar novos dados nele.
 r.post('/sacola/importar',wrap(async(req,res)=>{const id=await reconcile(req,res);const origem=text(req.body?.origem,120);if(!/^legado:[a-z0-9_.:-]{10,110}$/i.test(origem))return res.status(400).json({erro:'Origem inválida.'});const arr=parsed(req.body?.itens),db=await pool.connect();try{await db.query('BEGIN');const mark=await db.query('INSERT INTO checkout_uk.uk_sacola_migracoes(identidade,origem) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING identidade',[id,origem]);if(mark.rowCount){for(const x of arr)await db.query(`INSERT INTO checkout_uk.uk_sacola_itens(identidade,produto_id,variacao_id,quantidade) VALUES($1,$2,$3,$4) ON CONFLICT(identidade,produto_id,variacao_id) DO UPDATE SET quantidade=GREATEST(checkout_uk.uk_sacola_itens.quantidade,EXCLUDED.quantidade)`,[id,x.produtoId,x.variacaoId,x.quantidade])}await db.query('COMMIT')}catch(e){await db.query('ROLLBACK').catch(()=>{});throw e}finally{db.release()}res.json({itens:await items(id)})}));
 r.get('/sessao',wrap(async(req,res)=>{res.set('Cache-Control','no-store').json({autenticado:!!req.user,user:await publicUser(req),identidade:identity(req)})}));
 r.get('/notificacoes',auth,wrap(async(req,res)=>{if(req.user.perfil==='admin'){const rows=await pool.query(`SELECT id,titulo,mensagem AS corpo,data_criacao AS criado_em,NULL::timestamptz AS lida_em,'' AS destino FROM public.notificacoes_afiliados WHERE ativa=true AND (destinatario_usuario IS NULL OR destinatario_usuario=$1) ORDER BY data_criacao DESC LIMIT 200`,[req.user.usuario]);return res.json({itens:rows.rows,naoLidas:rows.rowCount})}const id=identity(req),row=(await pool.query('SELECT id FROM public.uk_identidades WHERE usuario=$1',[req.user.usuario])).rows[0];if(!row)return res.json({itens:[],naoLidas:0});const rows=await pool.query(`SELECT id,tipo,titulo,corpo,destino,lida_em,criado_em FROM public.uk_notificacoes WHERE identidade_id=$1 ORDER BY criado_em DESC LIMIT 200`,[row.id]);res.json({itens:rows.rows,naoLidas:rows.rows.filter(x=>!x.lida_em).length})}));
 r.patch('/notificacoes/:id/ler',auth,wrap(async(req,res)=>{if(req.user.perfil==='admin')return res.json({ok:true});const id=identity(req),changed=await pool.query(`UPDATE public.uk_notificacoes n SET lida_em=COALESCE(lida_em,now()) FROM public.uk_identidades i WHERE n.id=$1 AND i.id=n.identidade_id AND i.usuario=$2 RETURNING n.id`,[req.params.id,req.user.usuario]);if(!changed.rowCount)return res.status(404).json({erro:'Notificação não encontrada.'});res.json({ok:true})}));
 r.get('/afiliar/status',auth,wrap(async(req,res)=>{
  if(req.user.perfil==='admin')return res.status(403).json({erro:'A Central não participa do programa de afiliados.'});
  const usuario=nick(req.user.usuario), conta=(await pool.query('SELECT usuario,nome,email,cpf,telefone FROM public.contas WHERE usuario=$1',[usuario])).rows[0];
  if(!conta)return res.status(404).json({erro:'Cadastro não encontrado.'});
  const afiliado=(await pool.query('SELECT id,usuario,status,pix,patrocinador_id FROM public.afiliados WHERE usuario=$1',[usuario])).rows[0]||null;
  const tables=(await pool.query("SELECT to_regclass('public.uk_identidades') AS identidades,to_regclass('public.uk_enderecos') AS enderecos")).rows[0]||{};
  let endereco=null;if(tables.identidades&&tables.enderecos) endereco=(await pool.query('SELECT e.cep,e.logradouro,e.numero,e.complemento,e.bairro,e.cidade,e.uf FROM public.uk_enderecos e JOIN public.uk_identidades i ON i.id=e.identidade_id WHERE i.usuario=$1',[usuario])).rows[0]||null;
  res.set('Cache-Control','no-store').json({conta,afiliacao:afiliado?{id:afiliado.id,status:afiliado.status,pix:afiliado.pix,patrocinadorId:afiliado.patrocinador_id}:null,endereco});
 }));
 r.post('/sair',wrap(async(req,res)=>{try{const bearer=String(req.headers.authorization||'').startsWith('Bearer ')?String(req.headers.authorization).slice(7):'';revogarSessao(ck(req).uk_sessao||bearer)}catch{}cookie(req,res,'uk_sessao','',0);cookie(req,res,'uk_visitante','',0);res.set('Cache-Control','no-store').json({ok:true})}));
 // Referência comercial não é autenticação. Nunca concede privilégios.
 // O cookie é somente fallback de indicação e expira em 15 dias; uk_sessao continua exclusivo da autenticação.
 const INDICATION_COOKIE='uk_indicacao',INDICATION_MAX_AGE=15*86400;
 r.post('/referencia',wrap(async(req,res)=>{const hasRef=req.body&&Object.prototype.hasOwnProperty.call(req.body,'ref'),hasAffiliate=req.body&&Object.prototype.hasOwnProperty.call(req.body,'afiliado');const ref=nick(req.body?.ref||'');const indicador=nick(hasAffiliate?req.body?.afiliado:(ref&&ref!=='admin'?ref:'admin'));const origem=nick(req.body?.origem||'loja');if(!/^[a-z0-9_.-]{3,30}$/.test(indicador))return res.status(400).json({erro:'Referência inválida.'});if(indicador!=='admin'){const found=await pool.query("SELECT usuario FROM afiliados WHERE usuario=$1 AND upper(status) IN ('APROVADO','ATIVO')",[indicador]);if(!found.rowCount)return res.status(404).json({erro:'Afiliado indicado não encontrado ou não está ativo.'})}
  cookie(req,res,INDICATION_COOKIE,jwt.sign({tipo:'indicacao',ref:ref||'admin',afiliado:indicador,origem},jwtSecret,{expiresIn:'15d'}),INDICATION_MAX_AGE);
  if(req.user && indicador!==req.user.usuario){const id=identity(req);const locked=(await pool.query('SELECT afiliado_usuario FROM checkout_uk.uk_atribuicoes WHERE identidade=$1 AND expira_em>now()',[id])).rows[0];if(!locked)await pool.query(`INSERT INTO checkout_uk.uk_atribuicoes(identidade,afiliado_usuario,origem,expira_em) VALUES($1,$2,$3,now()+interval '15 days') ON CONFLICT(identidade) DO UPDATE SET afiliado_usuario=EXCLUDED.afiliado_usuario,origem=EXCLUDED.origem,registrado_em=now(),expira_em=EXCLUDED.expira_em`,[id,indicador,origem]);}
  res.json({ok:true,ref:ref||'admin',afiliado:indicador,origem})}));
 r.get('/referencia',wrap(async(req,res)=>{const hasRef=Object.prototype.hasOwnProperty.call(req.query||{},'ref'),hasAffiliate=Object.prototype.hasOwnProperty.call(req.query||{},'afiliado');const urlRef=nick(req.query?.ref||''),urlAfiliado=nick(req.query?.afiliado||'');const saved=decode(req,INDICATION_COOKIE),cookieRef=saved?.tipo==='indicacao'?nick(saved.ref):'',cookieAffiliate=saved?.tipo==='indicacao'?nick(saved.afiliado):'';const id=identity(req);const row=!hasRef&&!hasAffiliate&&id?(await pool.query('SELECT afiliado_usuario,origem FROM checkout_uk.uk_atribuicoes WHERE identidade=$1 AND expira_em>now()',[id])).rows[0]:null;const ref=hasRef?urlRef:(hasAffiliate?'admin':cookieRef||'admin');const affiliate=hasAffiliate?urlAfiliado:(hasRef?(urlRef&&urlRef!=='admin'?urlRef:'admin'):cookieAffiliate||row?.afiliado_usuario||'admin');res.json({ref:ref||'admin',afiliado:affiliate||'admin',origem:saved?.origem||row?.origem||'loja'})}));

 // Converte a conta de cliente existente em afiliado; NÃO duplica cadastro da pessoa.
 r.post('/afiliar',auth,wrap(async(req,res)=>{
  if(req.user.perfil==='admin')return res.status(403).json({erro:'A Central já possui gestão própria.'});
  const usuario=nick(req.user.usuario),pix=text(req.body?.pix,100),termosAceitos=req.body?.termosAceitos===true;
  if(!pix||pix.length<3||/[<>\x00-\x1f]/.test(pix))return res.status(400).json({erro:'Informe uma chave Pix válida.'});
  if(!termosAceitos)return res.status(400).json({erro:'Leia e aceite os termos do programa de afiliados.'});
  const referral=decode(req,'uk_convite'),indication=decode(req,'uk_indicacao');
  const indicador=nick((referral?.tipo==='convite'&&referral.exp*1000>Date.now()?referral.usuario:null)||(indication?.tipo==='indicacao'&&indication.exp*1000>Date.now()?indication.afiliado:null)||req.body?.afiliado||((req.body?.ref||'')!=='admin'?req.body?.ref:null)||req.body?.indicador||'admin');
  const db=await pool.connect();try{await db.query('BEGIN');
   const account=(await db.query('SELECT usuario,nome,email,cpf,telefone,senha_hash FROM contas WHERE usuario=$1 FOR UPDATE',[usuario])).rows[0];
   if(!account)throw Object.assign(Error('Conta de cliente não encontrada.'),{status:404});
   let existing=(await db.query('SELECT id,patrocinador_id,status FROM afiliados WHERE usuario=$1 FOR UPDATE',[usuario])).rows[0];
   if(existing && ['APROVADO','ATIVO','SUSPENSO','DESATIVADO','EXCLUIDO'].includes(String(existing.status||'').toUpperCase())){await db.query('ROLLBACK');return res.status(409).json({erro:'Este cadastro já possui uma participação de afiliado.',status:existing.status,patrocinadorId:existing.patrocinador_id});}
   if(existing && String(existing.status||'').toUpperCase()==='EM_ANALISE'){await db.query('ROLLBACK');return res.status(409).json({erro:'Sua solicitação de afiliação já está em análise.',status:'EM_ANALISE',patrocinadorId:existing.patrocinador_id});}
   const persisted=(await db.query('SELECT afiliado_usuario FROM checkout_uk.uk_atribuicoes WHERE identidade=$1 AND expira_em>now()',[identity(req)])).rows[0];
   const chosen=nick(persisted?.afiliado_usuario||indicador);let sponsor='admin',origem='central';if(!existing&&chosen!=='admin'&&chosen!==usuario){const pai=(await db.query("SELECT id,usuario,status FROM afiliados WHERE usuario=$1 AND upper(status) IN ('APROVADO','ATIVO')",[chosen])).rows[0];if(!pai)throw Object.assign(Error('Patrocinador não existe ou não está ativo.'),{status:400});sponsor=pai.id;origem='referencia_validada'}
   const regulation=await validateAffiliateReading(req.body,db);
   await syncProfile(db,account,req.body);
   if(!existing){const id='AF-'+usuario.toUpperCase();await db.query(`INSERT INTO afiliados(id,usuario,nome,email,cpf,pix,telefone,senha_hash,patrocinador_id,status,solicitacao_em,patrocinador_origem,patrocinador_registrado_em,termos_versao,termos_aceitos_em)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'EM_ANALISE',now(),$10,now(),'afiliados-v1',now())`,[id,usuario,account.nome,account.email,account.cpf,pix,account.telefone,account.senha_hash,sponsor,origem]);await db.query(`INSERT INTO afiliado_termos_aceites(afiliado_id,usuario,versao,evidencia) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING`,[id,usuario,'afiliados-v1','aceite registrado na conversão']);await marcarCadastroFinanceiro(db,financeiroAmbiente,'afiliado');existing={id,patrocinador_id:sponsor}}
   else await db.query('UPDATE afiliados SET pix=$2 WHERE usuario=$1',[usuario,pix]);
   await db.query(`INSERT INTO public.afiliado_regulamento_aceites(afiliado_id,regulamento_id,numero_versao,conteudo_sha256,mecanismo,ip,user_agent,checkbox_selecionado) VALUES($1,$2,$3,$4,'cadastro_pre_afiliacao',$5,$6,true) ON CONFLICT(afiliado_id,regulamento_id) DO NOTHING`,[existing.id,regulation.id,regulation.numero_versao,regulation.conteudo_sha256,req.ip||null,text(req.get('user-agent'),1000)]);
   await db.query('COMMIT');
   // Mantém mesmo usuário; somente permissão muda. JWT antigo não transforma um cliente em admin.
   const token=jwt.sign({usuario,perfil:'cliente',trocar:false},jwtSecret,{expiresIn:'7d'});
   cookie(req,res,'uk_sessao',token,7*86400);
   res.json({ok:true,user:{usuario,nome:account.nome,email:account.email,perfil:'cliente',afiliacaoStatus:'em_analise'},id:existing.id,patrocinadorId:existing.patrocinador_id,status:'EM_ANALISE'});
  }catch(e){await db.query('ROLLBACK').catch(()=>{});throw e}finally{db.release()}
 }));
 // Link de convites separado do link comercial de vendas (e seu prazo de atribuição).
 r.post('/convite',wrap(async(req,res)=>{
  const indicador=nick(req.body?.indicador||'admin');if(!/^[a-z0-9_.-]{3,30}$/.test(indicador))return res.status(400).json({erro:'Convite inválido.'});
  if(indicador!=='admin'){const a=await pool.query('SELECT 1 FROM afiliados WHERE usuario=$1',[indicador]);if(!a.rowCount)return res.status(404).json({erro:'Afiliado não encontrado.'})}
  const prev=decode(req,'uk_convite');const ref=prev?.tipo==='convite'&&prev.exp>Date.now()?prev:{tipo:'convite',usuario:indicador,exp:Date.now()+30*86400*1000};
  cookie(req,res,'uk_convite',jwt.sign(ref,jwtSecret,{expiresIn:'30d'}),30*86400);
  res.json({ok:true,patrocinador:ref.usuario});
 }));
 require('./recovery-routes')(r,{pool,auth,soAdmin,jwtSecret,limitarTentativas,adminUsuario,wrap,ck,cookie,text,nick});
 r.use((err,req,res,next)=>{if(res.headersSent)return next(err);if(err.status)return res.status(err.status).json({erro:err.message});console.error('UK central',err);res.status(500).json({erro:'Falha na operação central. Confira a migration 010 e o servidor.'})});
 return r;
};
