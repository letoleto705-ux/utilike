'use strict';

const express=require('express');
const {createHmac}=require('node:crypto');
const {ZONE,fail,period,isoDate,rows,sources,report,zeroOverview,zeroAccess,today}=require('./financeiro-consultas');
const SECTIONS=new Set(['visao','metas','historico','fluxo','despesas','afiliados','acessos','cupons','produtos','fornecedores']);
const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const COMMERCIAL={index:['pagina','pesquisa','sacola','carrinho'],produto:['pagina','produto','sacola','carrinho'],
 sacola:['pagina','checkout'],carrinho:['pagina','checkout'],login:['pagina','cadastro'],cupons:['pagina'],
 checkout:['pagina','cupom','sacola','carrinho'],promocao:['pagina','sacola','carrinho'],status:['pagina']};
const AREAS=new Set(['direto','desconhecida','organico','google_ads','youtube','social','whatsapp','afiliado','campanha']);
const DEVICES=new Set(['celular','tablet','desktop','desconhecido']);
const text=(value,max=200)=>typeof value==='string'?value.trim().slice(0,max):'';
const statusOf=(error)=>['42P01','3F000','42703'].includes(error.code)?503:error.status;
function money(value,optional=false){
 if(optional&&(value==null||value===''))return null;
 if(typeof value!=='string'||!/^\d{1,12}(?:\.\d{1,2})?$/.test(value))throw fail('Informe um valor monetário positivo com até duas casas decimais.');
 const [whole,cents='']=value.split('.');
 const amount=Number(whole)*100+Number(cents.padEnd(2,'0'));
 if(!amount)throw fail('Informe um valor maior que zero.');
 return amount;
}
function goal(input,user,env){
 const {inicio,fim}=period(input);
 if(!input.inicio||!input.fim)throw fail('Informe as datas da meta.');
 const nome=text(input.nome,140),valor=input.valor;
 if(!nome||typeof valor!=='string'||!/^\d{1,12}(?:\.\d{1,4})?$/.test(valor)||Number(valor)<=0)throw fail('Informe nome e valor positivo.');
 if(!['faturamento','lucro','pedidosPagos','produtosVendidos','novosClientes','novosAfiliados','conversao'].includes(input.indicador))throw fail('Indicador inválido.');
 if(['pedidosPagos','produtosVendidos','novosClientes','novosAfiliados'].includes(input.indicador)&&!Number.isInteger(Number(valor)))throw fail('Este indicador exige uma quantidade inteira.');
 if(input.indicador==='conversao'&&Number(valor)>100)throw fail('A conversão deve estar entre zero e cem por cento.');
 if(!['diaria','semanal','mensal','trimestral','anual','personalizada'].includes(input.periodicidade))throw fail('Periodicidade inválida.');
 if(!['ativa','cancelada'].includes(input.status))throw fail('Situação da meta inválida.');
 return {ambiente:env,nome,indicador:input.indicador,valor,inicio,fim,periodicidade:input.periodicidade,status:input.status,
  observacao:text(input.observacao,1000),responsavel:user};
}
function expense(input,user,env){
 const descricao=text(input.descricao),categoria=text(input.categoria,80),moeda=text(input.moeda,3).toUpperCase();
 if(!descricao||!categoria||!/^([A-Z]{3})$/.test(moeda))throw fail('Informe descrição, categoria e moeda de três letras.');
 const original=money(input.valor),brl=moeda==='BRL'?original:money(input.valorBrl,true);
 return {ambiente:env,descricao,categoria,moeda,valor_centavos:original,brl_centavos:brl,
  competencia:isoDate(input.competencia),vencimento:isoDate(input.vencimento),forma:text(input.forma,80),
  prestador:text(input.prestador,120),referencia:text(input.referencia,160),observacao:text(input.observacao,1000),
  recorrencia:input.recorrencia==='mensal'?'mensal':'nenhuma',status:'pendente',responsavel:user};
}
function csvCell(value){
 if(value==null)return '""';
 let str=String(value);
 if(typeof value!=='number'&&/^[\s\uFEFF]*[=+\-@]/.test(str)&&! /^-?\d+(?:\.\d+)?$/.test(str))str="'"+str;
 return '"'+str.replaceAll('"','""')+'"';
}
const EXPORT_COLUMNS={
 metas:['nome','indicador','valor','inicio','fim','periodicidade','status','realizado','atingimento','restante','excedente'],
 despesas:['descricao','categoria','valor_centavos','moeda','brl_centavos','competencia','vencimento','pagamento','status','recorrencia']
};
function csv(data,view){
 const values=data.linhas || (data.resumo?[data.resumo]:[]);
 const header=[
  ['Uti Like',view,data.ambiente],
  ['Início',data.periodo.inicio,'Fim',data.periodo.fim],
  ['Emitido',data.atualizadoEm.toISOString(),data.zona]
 ];
 if(!values.length)return [...header,['Nenhum registro no período.']].map(row=>row.map(csvCell).join(';')).join('\r\n');
 const keys=EXPORT_COLUMNS[view]||Object.keys(values[0]);
 return [...header,keys,...values.map(row=>keys.map(key=>row[key]))].map(row=>row.map(csvCell).join(';')).join('\r\n');
}
function options(query){
 const number=Number(query.pagina||1);
 if(!Number.isSafeInteger(number)||number<1||number>1000)throw fail('Página de resultados inválida.');
 return {grupo:text(query.grupo,10),limit:50,offset:(number-1)*50};
}
module.exports=function financeiro({pool,auth,soAdmin,ambiente,tracking,secret,identify}){
 const router=express.Router();
 const wrap=fn=>(req,res,next)=>Promise.resolve().then(()=>fn(req,res)).catch(next);
 const rates=new Map();
 const hash=value=>createHmac('sha256',secret).update('catraca:'+ambiente+':'+value).digest('hex');
 const config=async db=>(await rows(db,'SELECT inicio,responsavel,atualizado_em FROM uk_financeiro.operacao WHERE ambiente=$1',[ambiente]))[0]||null;
 async function transaction(fn){
  const conn=await pool.connect();
  try{
   await conn.query('BEGIN');
   const value=await fn(conn);
   await conn.query('COMMIT');
   return value;
  }catch(error){await conn.query('ROLLBACK').catch(()=>{});throw error;}
  finally{conn.release();}
 }
 async function event(db,entity,id,action,user,before,after){
  await db.query(`INSERT INTO uk_financeiro.auditoria(ambiente,entidade,referencia,acao,responsavel,antes,depois)
   VALUES($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb)`,[ambiente,entity,id,action,user,before&&JSON.stringify(before),JSON.stringify(after)]);
 }
 router.post('/catraca/eventos',wrap(async(req,res)=>{
  if(!tracking||/bot|crawler|spider|headless|monitor/i.test(req.get('user-agent')||'')||req.get('sec-fetch-site')==='cross-site')return res.sendStatus(204);
  const identity=identify(req);
  if(identity==='admin')return res.sendStatus(204);
  const items=req.body?.eventos;
  if(!Array.isArray(items)||items.length>20)return res.sendStatus(400);
  const now=Date.now(),key=req.ip;
  if(rates.size>=2000){
   for(const [ip,entry] of rates)if(entry.until<=now)rates.delete(ip);
   if(rates.size>=2000&&!rates.has(key))return res.sendStatus(429);
  }
  let rate=rates.get(key);
  if(!rate||rate.until<=now)rate={until:now+60000,count:0};
  rate.count++;rates.set(key,rate);
  if(rate.count>30)return res.sendStatus(429);
  const records=items.filter(entry=>entry&&UUID.test(entry.id)&&Object.hasOwn(COMMERCIAL,entry.area)&&COMMERCIAL[entry.area].includes(entry.evento)).map(entry=>{
   const allowed=entry.consentimento===true&&UUID.test(entry.navegador)&&UUID.test(entry.sessao);
   return {id:entry.id,area:entry.area,evento:entry.evento,
    origem:AREAS.has(entry.origem)?entry.origem:'desconhecida',dispositivo:DEVICES.has(entry.dispositivo)?entry.dispositivo:'desconhecido',
    navegador:allowed?hash(entry.navegador):null,sessao:allowed?hash(entry.sessao):null,
    inicio:allowed&&entry.inicio===true};
  });
  if(records.length)await pool.query(`INSERT INTO uk_financeiro.acessos
   (ambiente,evento_id,evento,area,origem,dispositivo,autenticado,navegador_hash,sessao_hash,sessao_inicio)
   SELECT $1,i.id,i.evento,i.area,i.origem,i.dispositivo,$2,i.navegador,i.sessao,i.inicio
   FROM jsonb_to_recordset($3::jsonb) AS i(id uuid,evento text,area text,origem text,dispositivo text,navegador text,sessao text,inicio boolean)
   WHERE EXISTS(SELECT 1 FROM uk_financeiro.operacao WHERE ambiente=$1 AND inicio<=now())
   ON CONFLICT (ambiente,evento_id) DO NOTHING`,[ambiente,Boolean(identity),JSON.stringify(records)]);
  res.sendStatus(204);
 }));
 // As permissões por operação permanecem no servidor. O perfil atual habilitado é administrador.
 router.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});
 router.use(auth,soAdmin);
 router.get('/operacao',wrap(async(req,res)=>res.json({ambiente,zona:ZONE,operacao:await config(pool)})));
 router.put('/operacao',wrap(async(req,res)=>{
  const raw=text(req.body?.inicio,32);
  if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(raw)||! /^([01]\d|2[0-3]):[0-5]\d$/.test(raw.slice(11)))throw fail('Informe a data e a hora de início.');
  isoDate(raw.slice(0,10));
  const value=await transaction(async db=>{
   await db.query('SELECT pg_advisory_xact_lock(hashtext($1))',['uk-financeiro-operacao:'+ambiente]);
   const before=await config(db);
   if(before&&Date.parse(before.inicio)<=Date.now())throw fail('O marco vigente está bloqueado para preservar o histórico.',409);
   const [saved]=await rows(db,`INSERT INTO uk_financeiro.operacao(ambiente,inicio,responsavel)
    VALUES($1,$2::timestamp AT TIME ZONE 'America/Recife',$3)
    ON CONFLICT(ambiente) DO UPDATE SET inicio=EXCLUDED.inicio,responsavel=EXCLUDED.responsavel,atualizado_em=now()
    RETURNING inicio,responsavel,atualizado_em`,[ambiente,raw,req.user.usuario]);
   await event(db,'operacao',ambiente,'configurar',req.user.usuario,before,saved);
   return saved;
  });
  res.json({ambiente,zona:ZONE,operacao:value});
 }));

 async function list(view,req){
  if(!SECTIONS.has(view))throw fail('Área financeira inexistente.',404);
  const interval=period(req.query),opts=options(req.query),operation=await config(pool);
  const args=[ambiente,interval.inicio,interval.fim,operation?.inicio??null];
  const envelope={ambiente,zona:ZONE,periodo:interval,operacao:operation,atualizadoEm:new Date(),pagina:opts.offset/opts.limit+1};
  const active=operation&&Date.parse(operation.inicio)<=Date.now();
  if(view==='metas'||view==='despesas'){
   const data=await rows(pool,view==='metas'
     ? 'SELECT *,inicio::text AS inicio,fim::text AS fim FROM uk_financeiro.metas WHERE ambiente=$1 AND inicio<=$3 AND fim>=$2 ORDER BY inicio DESC,id LIMIT $4 OFFSET $5'
     : 'SELECT *,competencia::text AS competencia,vencimento::text AS vencimento,pagamento::text AS pagamento FROM uk_financeiro.despesas WHERE ambiente=$1 AND competencia BETWEEN $2 AND $3 ORDER BY competencia DESC,id LIMIT $4 OFFSET $5',
   [ambiente,interval.inicio,interval.fim,opts.limit,opts.offset]);
   if(view==='metas'&&data.length&&active){
    const begin=data.reduce((min,row)=>row.inicio<min?row.inicio:min,data[0].inicio);
    const end=data.reduce((max,row)=>row.fim>max?row.fim:max,data[0].fim);
    const {linhas}=await report(pool,'historico',[ambiente,begin,end,operation.inicio],await sources(pool),{grupo:'dia'});
    const registrations=data.some(row=>['novosClientes','novosAfiliados'].includes(row.indicador)) ?
     await rows(pool,`SELECT (ocorrido_em AT TIME ZONE 'America/Recife')::date::text periodo,
       count(*) FILTER(WHERE tipo='cliente')::int "novosClientes",count(*) FILTER(WHERE tipo='afiliado')::int "novosAfiliados"
       FROM uk_financeiro.cadastros WHERE ambiente=$1
       AND ocorrido_em>=GREATEST($2::date::timestamp AT TIME ZONE 'America/Recife',$4::timestamptz)
       AND ocorrido_em<(($3::date+1)::timestamp AT TIME ZONE 'America/Recife')
       GROUP BY 1`,[ambiente,begin,end,operation.inicio]) : [];
    for(const row of data){
     if(!['faturamento','pedidosPagos','produtosVendidos','novosClientes','novosAfiliados'].includes(row.indicador))continue;
     const base=['novosClientes','novosAfiliados'].includes(row.indicador)?registrations:linhas;
     const values=base.filter(x=>x.periodo>=row.inicio&&x.periodo<=row.fim);
     const realized=values.reduce((sum,x)=>sum+(row.indicador==='faturamento'?Math.round(Number(x.faturamento)*100):Number(x[row.indicador]||0)),0);
     row.realizado=row.indicador==='faturamento'?realized/100:realized;
     row.atingimento=Number((row.realizado/Number(row.valor)*100).toFixed(2));
     row.restante=Math.max(0,Number(row.valor)-row.realizado);
     row.excedente=Math.max(0,row.realizado-Number(row.valor));
     row.diasRestantes=Math.max(0,(Date.parse(row.fim)-Date.parse(today()))/86400000+1);
     row.mediaNecessaria=row.diasRestantes?row.restante/row.diasRestantes:null;
    }
   }
   const porCategoria=view==='despesas'&&active?await rows(pool,`SELECT categoria,
    CASE WHEN count(*) FILTER(WHERE brl_centavos IS NULL)>0 THEN NULL ELSE sum(brl_centavos)/100.0 END despesas
    FROM uk_financeiro.despesas WHERE ambiente=$1 AND status<>'cancelada'
    AND competencia BETWEEN GREATEST($2::date,($4::timestamptz AT TIME ZONE 'America/Recife')::date) AND $3::date
    GROUP BY categoria ORDER BY despesas DESC NULLS LAST,categoria`,args):null;
   return {...envelope,linhas:data,porCategoria,mais:data.length===opts.limit};
  }
  if(!active)return {...envelope,...(view==='visao'?{resumo:{...zeroOverview,...zeroAccess}}:view==='acessos'?{resumo:zeroAccess,linhas:[]}:{linhas:[]})};
  const available=await sources(pool);
  const data=await report(pool,view,args,available,opts);
  if(view==='historico'&&req.query.comparar==='1'){
   const length=Date.parse(interval.fim)-Date.parse(interval.inicio)+86400000;
   const earlier=value=>new Date(Date.parse(value)-length).toISOString().slice(0,10);
   const previous=await report(pool,'historico',[ambiente,earlier(interval.inicio),earlier(interval.fim),operation.inicio],available,opts);
   const sum=items=>items.reduce((total,row)=>total+Math.round(Number(row.faturamento)*100),0)/100;
   const atual=sum(data.linhas),anterior=sum(previous.linhas);
   data.comparacao={inicioAnterior:earlier(interval.inicio),fimAnterior:earlier(interval.fim),faturamentoAtual:atual,
    faturamentoAnterior:anterior,crescimentoPercentual:anterior?Number(((atual-anterior)/anterior*100).toFixed(2)):null};
  }
  return {...envelope,...data,mais:view!=='historico'&&data.linhas?.length===opts.limit};
 }

 router.get('/relatorios/:area.csv',wrap(async(req,res)=>{
  const data=await list(req.params.area,req);
  if(data.indisponivel)throw fail(data.indisponivel,409);
  res.set('Content-Disposition','attachment; filename="uti-like-financeiro-'+req.params.area+'.csv"');
  res.type('text/csv').send('\uFEFF'+csv(data,req.params.area));
 }));
 router.get('/consulta/:area',wrap(async(req,res)=>res.json(await list(req.params.area,req))));

 for(const [entity,validate] of [['metas',goal],['despesas',expense]]){
  router.post('/'+entity,wrap(async(req,res)=>{
   const current=validate(req.body||{},req.user.usuario,ambiente);
   const operation=await config(pool);
   if(operation&&entity==='despesas'&&current.competencia<new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(operation.inicio))){
    throw fail('Informe competência a partir do marco de operação.');
   }
   const created=await transaction(async db=>{
    const keys=Object.keys(current),placeholders=keys.map((_,i)=>'$'+(i+1)).join(',');
    const [saved]=await rows(db,`INSERT INTO uk_financeiro.${entity} (${keys.join(',')}) VALUES(${placeholders}) RETURNING *`,Object.values(current));
    await event(db,entity,saved.id,'criar',req.user.usuario,null,saved);
    return saved;
   });
   res.status(201).json(created);
  }));
  router.patch('/'+entity+'/:id',wrap(async(req,res)=>{
   if(!UUID.test(req.params.id))throw fail('Identificador inválido.');
   const input=req.body||{};
   const updated=await transaction(async db=>{
    const [before]=await rows(db,`SELECT *,${entity==='metas'?'fim::text AS fimLocal':'competencia::text AS competenciaLocal,vencimento::text AS vencimentoLocal'} FROM uk_financeiro.${entity}
     WHERE id=$1 AND ambiente=$2 FOR UPDATE`,[req.params.id,ambiente]);
    if(!before)throw fail('Registro não encontrado.',404);
    if(before.versao!==input.versao)throw fail('O registro mudou. Atualize a consulta.',409);
    if(before.status==='cancelada'||before.status==='paga'||(entity==='metas'&&before.fimLocal<today()))throw fail('Registro histórico bloqueado para edição.',409);
    let changes;
    if(input.acao==='cancelar')changes={status:'cancelada',responsavel:req.user.usuario};
    else if(input.acao==='pagar'&&entity==='despesas'){
     if(!before.brl_centavos)throw fail('Registre a conversão para reais antes da baixa.');
     const pagamento=isoDate(input.pagamento);
     if(pagamento>today())throw fail('A data de pagamento não pode ser futura.');
     const op=await config(db);
     if(op&&pagamento<new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(op.inicio)))throw fail('A baixa deve respeitar o marco oficial.');
     changes={status:'paga',pagamento,forma:text(input.forma,80),responsavel:req.user.usuario};
    }else if(input.acao==='editar'){
     changes=validate(input,req.user.usuario,ambiente);
     delete changes.ambiente;
     if(entity==='metas'&&changes.fim<today())throw fail('Preserve o histórico de metas encerradas.');
    }else throw fail('Operação inválida.');
    const keys=Object.keys(changes), values=Object.values(changes);
    const [saved]=await rows(db,`UPDATE uk_financeiro.${entity} SET ${keys.map((key,i)=>key+'=$'+(i+1)).join(',')},
     atualizado_em=now(),versao=versao+1 WHERE id=$${values.length+1} RETURNING *`,[...values,before.id]);
    await event(db,entity,before.id,input.acao,req.user.usuario,before,saved);
    return saved;
   });
   res.json(updated);
  }));
 }
 router.post('/despesas/:id/recorrer',wrap(async(req,res)=>{
  if(!UUID.test(req.params.id))throw fail('Identificador inválido.');
  const saved=await transaction(async db=>{
   const [before]=await rows(db,'SELECT * FROM uk_financeiro.despesas WHERE id=$1 AND ambiente=$2 FOR UPDATE',[req.params.id,ambiente]);
   if(!before||before.recorrencia!=='mensal'||before.status==='cancelada')throw fail('Recorrência indisponível.',409);
   const [existing]=await rows(db,'SELECT * FROM uk_financeiro.despesas WHERE origem_id=$1',[before.id]);
   if(existing)return existing;
   const [after]=await rows(db,`INSERT INTO uk_financeiro.despesas
    (ambiente,descricao,categoria,moeda,valor_centavos,brl_centavos,competencia,vencimento,status,forma,prestador,observacao,recorrencia,origem_id,responsavel)
    SELECT ambiente,descricao,categoria,moeda,valor_centavos,brl_centavos,competencia+interval '1 month',vencimento+interval '1 month',
     'pendente',forma,prestador,observacao,recorrencia,id,$2
    FROM uk_financeiro.despesas WHERE id=$1 RETURNING *`,[before.id,req.user.usuario]);
   await event(db,'despesas',after.id,'recorrer',req.user.usuario,before,after);
   return after;
  });
  res.status(201).json(saved);
 }));
 router.use((error,req,res,next)=>{
  if(res.headersSent)return next(error);
  const status=statusOf(error)||500;
  if(status===500)console.error('Central Financeira:',error.code||error.name);
  res.status(status).json({erro:status===503?'A Central Financeira aguarda a migration autorizada.':
   status===500?'Falha ao consultar ou registrar informações financeiras.':error.message});
 });
 return router;
};
