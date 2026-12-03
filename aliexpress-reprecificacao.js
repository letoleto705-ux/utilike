'use strict';

const {randomUUID} = require('node:crypto');
const {failure,productId} = require('./aliexpress-client');
const {getConfig} = require('./precificacao-central');
const {getRate} = require('./cambio-awesome');
const {calculateProduct,roundMoney} = require('./affiliate-pricing');
const {getActiveExtraCampaign} = require('./affiliate-extra');

const provider = 'aliexpress';
const settingsKey = 'aliexpress_reprecificacao_agendas_v1';
const runKey = 'aliexpress_reprecificacao_execucoes_v1';
const lockName = 'utilike:aliexpress:reprecificacao';
const jobs = ['custos','catalogo'];
const financialActions = ['consulta_custo','falha_custo','reprecificacao_manual','reprecificacao_automatica','sem_alteracao','rejeicao_preco'];
const existsNumber = value => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
const asMoney = value => existsNumber(value) ? Number(value) : null;
const defaultAgenda = {ativo:false,periodo:'intervalo',horas:24,horario:'03:00',republicar:false,proximaEm:null};
const emptyMetrics = {publicados:0,consultados:0,risco:0,aumentaram:0,diminuiram:0,iguais:0,pendentes:0,atualizados:0,falhas:0,indisponiveis:0};
const validMode = mode => {
  if (!jobs.includes(mode)) throw failure('Selecione custos ou catálogo.');
  return mode;
};

function nextRun(agenda, now = Date.now()) {
  if (!agenda.ativo) return null;
  if (agenda.periodo === 'intervalo') return new Date(now + agenda.horas * 3600000).toISOString();
  // Horário administrativo fixado em Brasília (UTC−03:00).
  const local = new Date(now - 3 * 3600000);
  const [hour, minute] = agenda.horario.split(':').map(Number);
  const due = Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate(),hour+3,minute);
  return new Date(due > now ? due : due + 86400000).toISOString();
}

function agendaInput(input, mode, now) {
  const horas = Number(input?.horas);
  if (!Number.isSafeInteger(horas) || horas < 1 || horas > 720 ||
    !['intervalo','diaria'].includes(input?.periodo) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(input.horario)) {
    throw failure('Confira intervalo entre 1 e 720 horas, periodicidade e horário de Brasília.');
  }
  const agenda = {ativo:input.ativo === true,periodo:input.periodo,horas,horario:input.horario,
    republicar:mode === 'custos' && input.ativo === true && input.republicar === true};
  return {...agenda,proximaEm:nextRun(agenda,now)};
}

function supplierCost(raw, product) {
  const list = raw.ae_item_sku_info_dtos?.ae_item_sku_info_d_t_o ?? raw.ae_item_sku_info_dtos;
  const skuId = String(product.sku ?? '');
  const sku = skuId && Array.isArray(list) && list.find(item=>String(item.sku_id ?? item.id ?? '') === skuId);
  if (!sku) throw failure('A AliExpress não retornou o SKU publicado.', 409);
  const stock = asMoney(sku.sku_available_stock ?? sku.ipm_sku_stock);
  if (sku.sku_stock === false || sku.sku_stock === 'false' || stock === 0) return {indisponivel:true,estoque:stock};
  const cost = asMoney(sku.sku_price);
  const currency = String(sku.currency_code ?? raw.ae_item_base_info_dto?.currency_code ?? '').toUpperCase();
  if (!(cost > 0) || !['BRL','USD'].includes(currency)) {
    throw failure('Custo base ou moeda BRL/USD não confirmados para o SKU.', 409);
  }
  return {custo:cost,moeda:currency,estoque:stock,
    origem:/^[A-Z]{2}$/.test(raw.logistics_info_dto?.ship_from_country) ? raw.logistics_info_dto.ship_from_country : null};
}

function mountRepricing(router, {pool, route, detail, client, now = Date.now, tick = true}) {
  let localRunning = false;
  async function config(db, key) {
    return (await db.query('SELECT valor FROM public.config WHERE chave=$1',[key])).rows[0]?.valor;
  }
  async function editConfig(db,key,mode,value) {
    await db.query(
      'INSERT INTO public.config (chave,valor) VALUES ($1,jsonb_build_object($2::text,$3::jsonb)) ON CONFLICT (chave) DO UPDATE SET valor=public.config.valor || EXCLUDED.valor',
      [key,mode,JSON.stringify(value)]);
  }
  async function record(db,id,action,author,details) {
    return (await db.query('INSERT INTO public.fornecedor_api_eventos(fornecedor,id_externo,acao,administrador,detalhes) VALUES ($1,$2,$3,$4,$5) RETURNING id,criado_em',
      [provider,id,action,author,details])).rows[0];
  }
  async function models(db) {
    const products = await config(db,'produtos');
    if (!Array.isArray(products)) return [];
    const byId = new Map(products.filter(p=>p?.fornecedor === provider && p.ativo !== false && p.active !== false)
      .map(product=>[String(product.id),product]));
    if (!byId.size) return [];
    const {rows} = await db.query(
      'SELECT id_externo,produto_id,dados FROM public.fornecedor_api_produtos WHERE fornecedor=$1 AND produto_id=ANY($2::text[]) ORDER BY id_externo',
      [provider,[...byId.keys()]]);
    return rows.flatMap(item=>{
      const product = byId.get(item.produto_id);
      return String(product?.fornecedorIdExterno) === item.id_externo ? [{...item,product}] : [];
    });
  }
  async function latest(db, ids, mode = 'custos') {
    if (!ids.length) return new Map();
    const actions = mode === 'custos' ? financialActions : ['atualizacao_catalogo','falha_catalogo'];
    const {rows} = await db.query(
      'SELECT DISTINCT ON(id_externo) id,id_externo,acao,detalhes,criado_em FROM public.fornecedor_api_eventos WHERE fornecedor=$1 AND id_externo=ANY($2::text[]) AND acao=ANY($3::text[]) ORDER BY id_externo,id DESC',
      [provider,ids,actions]);
    return new Map(rows.map(item=>[item.id_externo,item]));
  }
  async function find(db,id) {
    const model = (await models(db)).find(item=>item.id_externo===id);
    if (!model) throw failure('Produto AliExpress publicado não encontrado.',404);
    return model;
  }
  function filter(models, input) {
    const category = String(input.categoria ?? '');
    const term = String(input.busca ?? '').trim().toLocaleLowerCase('pt-BR');
    return models.filter(({product,id_externo})=>(!category || product.categoria===category) &&
      (!term || [product.nome,product.id,id_externo,product.sku].some(value=>String(value??'').toLocaleLowerCase('pt-BR').includes(term))));
  }
  function state(event) {
    if (!event) return 'aguardando';
    if (event.acao === 'falha_custo') return 'falha';
    if (event.acao === 'rejeicao_preco') return 'rejeitado';
    if (event.acao.startsWith('reprecificacao_')) return 'atualizado';
    if (event.acao === 'sem_alteracao') return 'igual';
    return event.detalhes.indisponivel ? 'indisponivel' : 'proposta';
  }
  function pricing(product,cost,margin,central,fx,campaign) {
    if (margin === null || margin < 0 || margin > 99999.99) throw failure('Margem individual inválida.');
    const freight = asMoney(product.freteEstimado);
    if (freight === null || freight < 0) throw failure('Frete embutido precisa de revisão.',409);
    const costBRL = roundMoney(cost.custo*(fx?.taxa??1));
    const cfg = campaign ? {...central,comissaoExtra:Number(campaign.percentual_extra)} : central;
    let price;
    try {
      price=calculateProduct({...cfg,custoFornecedor:costBRL,margem:margin,frete:freight},cfg,{extraAplicavel:!!campaign});
    } catch { throw failure('A Precificação Central não validou esta proposta.',409); }
    if (!(price.precoVitrine > 0)) throw failure('Preço sugerido inválido.',409);
    return {...cost,custoBRL:costBRL,cambio:fx,frete:freight,margem:margin,financeiro:price,
      precoAnterior:product.precoPor,custoAnterior:product.custoFornecedor,margemAnterior:product.margemMarkup,
      sku:String(product.sku),produtoId:String(product.id)};
  }
  async function activeCampaign(db) {
    try { return await getActiveExtraCampaign(db,new Date(now())); }
    catch(error){ if(error.code==='42P01') return null; throw error; }
  }
  async function apply(db, model, proposal, author, action, originalEvent) {
    await db.query('BEGIN');
    try {
      const {rows} = await db.query("SELECT valor FROM public.config WHERE chave='produtos' FOR UPDATE");
      const products = rows[0]?.valor;
      const current = Array.isArray(products) && products.find(p=>p && String(p.id)===model.produto_id);
      if (!current || current.fornecedor!==provider || String(current.fornecedorIdExterno)!==model.id_externo ||
        String(current.sku)!==proposal.sku || current.precoPor!==proposal.precoAnterior ||
        current.custoFornecedor!==proposal.custoAnterior || current.margemMarkup!==proposal.margemAnterior ||
        asMoney(current.freteEstimado)!==proposal.frete || current.ativo===false || current.active===false) {
        throw failure('O produto mudou após a consulta. Refaça a consulta de custos.',409);
      }
      if (originalEvent) {
        const observed = (await latest(db,[model.id_externo])).get(model.id_externo);
        if (observed?.id!==originalEvent) throw failure('A consulta mudou. Atualize os resultados.',409);
      }
      const price = proposal.financeiro.precoVitrine;
      const changes = price!==current.precoPor || proposal.custoBRL!==current.custoFornecedor ||
        proposal.margem!==current.margemMarkup || proposal.custo!==current.custoOriginalFornecedor ||
        proposal.moeda!==current.moedaFornecedor;
      if (changes) {
        const updated={...current,precoPor:price,custoFornecedor:proposal.custoBRL,margemMarkup:proposal.margem,
          custoOriginalFornecedor:proposal.custo,moedaFornecedor:proposal.moeda};
        await db.query("UPDATE public.config SET valor=$1::jsonb WHERE chave='produtos'",[JSON.stringify(products.map(p=>p===current?updated:p))]);
      }
      await record(db,model.id_externo,changes?action:'sem_alteracao',author,proposal);
      await db.query('COMMIT');
    } catch(error) { await db.query('ROLLBACK'); throw error; }
  }
  async function refreshCatalog(db,model,payload,author) {
    await db.query('BEGIN');
    try {
      // Atualiza apenas o registro da API. Campos ausentes não apagam dados já recebidos.
      const {rows}=await db.query('SELECT dados FROM public.fornecedor_api_produtos WHERE fornecedor=$1 AND id_externo=$2 AND produto_id=$3 FOR UPDATE',
        [provider,model.id_externo,model.produto_id]);
      if (!rows.length) throw failure('O vínculo com o catálogo mudou.',409);
      const previous=rows[0].dados;
      function merge(before,after) {
        if (after === null || after === '' || (Array.isArray(after) && !after.length)) return before ?? after;
        if (!after || typeof after!=='object' || Array.isArray(after)) return after ?? before;
        return {...before,...Object.fromEntries(Object.entries(after).map(([key,value])=>[key,merge(before?.[key],value)]))};
      }
      const data={...previous,...payload,data:merge(previous.data,payload.data)};
      await db.query('UPDATE public.fornecedor_api_produtos SET dados=$3,versao=versao+1,atualizado_em=now() WHERE fornecedor=$1 AND id_externo=$2 AND dados IS DISTINCT FROM $3::jsonb',
        [provider,model.id_externo,data]);
      await record(db,model.id_externo,'atualizacao_catalogo',author,{destino:payload.destino,sku:model.product.sku});
      await db.query('COMMIT');
    } catch(error){await db.query('ROLLBACK');throw error;}
  }
  async function run(db,mode,items,author,automatic,agenda) {
    const report={id:randomUUID(),inicio:new Date(now()).toISOString(),total:items.length,processados:0,falhas:0,indisponiveis:0,
      ids:items.map(item=>item.id_externo),automatico:automatic,estado:'executando'};
    await editConfig(db,runKey,mode,report);
    let quote;
    try {
      const central=mode==='custos' ? await getConfig(db) : null;
      const campaign=mode==='custos' ? await activeCampaign(db) : null;
      for (const model of items) {
        const product = model.product;
        try {
          const data=await detail(model.id_externo,'BR',product.moedaFornecedor);
          if (mode==='catalogo') await refreshCatalog(db,model,data,author);
          else {
            const cost=supplierCost(data.data,product);
            if (cost.indisponivel) { ++report.indisponiveis; await record(db,model.id_externo,'consulta_custo',author,cost); }
            else {
              if (cost.moeda==='USD') quote ??= await getRate(db);
              const proposal=pricing(product,cost,asMoney(product.margemMarkup),central,cost.moeda==='USD'?quote:null,campaign);
              const currentAgenda=automatic && agenda.republicar ? (await config(db,settingsKey))?.custos : null;
              if (currentAgenda?.ativo && currentAgenda.republicar && cost.estoque > 0) await apply(db,model,proposal,author,'reprecificacao_automatica');
              else await record(db,model.id_externo,'consulta_custo',author,proposal);
            }
          }
        } catch(error) {
          ++report.falhas;
          report.ultimoErro=error.status ? error.message : 'Falha na operação do fornecedor.';
          await record(db,model.id_externo,mode==='custos'?'falha_custo':'falha_catalogo',author,{erro:report.ultimoErro});
          if ([403,423,429].includes(error.status)) { ++report.processados; break; }
        }
        ++report.processados;
        await editConfig(db,runKey,mode,report);
      }
      report.estado=report.falhas?'concluido_com_falhas':'concluido';
    } catch(error) {
      report.estado='falhou';
      report.ultimoErro=error.status ? error.message : 'Falha no processamento do lote.';
    } finally {
      report.fim=new Date(now()).toISOString();
      await editConfig(db,runKey,mode,report);
    }
  }
  async function start(mode, input, author, automatic = false) {
    client.assertEnabled();
    if (localRunning) throw failure('Um lote AliExpress já está em execução.',409);
    localRunning=true;
    let db, locked=false, handedOff=false;
    async function release() {
      try { if (locked) await db.query('SELECT pg_advisory_unlock(hashtext($1))',[lockName]); }
      finally { db?.release();localRunning=false; }
    }
    try {
      db=await pool.connect();
      locked=(await db.query('SELECT pg_try_advisory_lock(hashtext($1)) AS locked',[lockName])).rows[0]?.locked;
      if (!locked) throw failure('Um lote AliExpress já está em execução.',409);
      const agenda = (await config(db,settingsKey))?.[mode] ?? defaultAgenda;
      if (automatic && (!agenda.ativo || !agenda.proximaEm || Date.parse(agenda.proximaEm)>now())) return {iniciado:false};
      if (automatic) { const updated=await db.query(
        "UPDATE public.config SET valor=jsonb_set(valor,ARRAY[$2::text,'proximaEm'],to_jsonb($3::text)) WHERE chave=$1 AND valor->$2=$4::jsonb",
        [settingsKey,mode,nextRun(agenda,now()),JSON.stringify(agenda)]); if(!updated.rowCount)return {iniciado:false}; }
      let items=filter(await models(db),input);
      if (input.ids !== undefined) {
        if (!Array.isArray(input.ids) || input.ids.some(id=>typeof id!=='string'||!/^\d{1,32}$/.test(id))) throw failure('Seleção inválida.');
        const ids=new Set(input.ids);
        items=items.filter(model=>ids.has(model.id_externo));
      }
      if (!automatic && input.ids===undefined && input.situacao) {
        const events=await latest(db,items.map(item=>item.id_externo));
        items=items.filter(item=>state(events.get(item.id_externo))===input.situacao);
      }
      if (!automatic && input.ids===undefined && input.modo==='lote') {
        const previous=new Set((await config(db,runKey))?.custos?.ids??[]);
        items=items.filter(item=>previous.has(item.id_externo));
      }
      if (!automatic && input.ids===undefined && input.todos!==true) {
        const qty=Number(input.quantidade);
        if(!Number.isSafeInteger(qty)||qty<1)throw failure('Informe a quantidade a consultar.');
        items=items.slice(0,qty);
      }
      if (!items.length && !automatic) return {iniciado:false,total:0};
      handedOff=true;
      const completion=run(db,mode,items,author,automatic,agenda).finally(release);
      // A HTTP responde enquanto o lote prossegue, com o relatório persistido.
      completion.catch(()=>{});
      return {iniciado:true,total:items.length,completion};
    } finally { if (!handedOff) await release(); }
  }
  const endpoint=(method,path,handler)=>router[method]('/reprecificacao'+path,route(handler));
  endpoint('get','/status',async(req,res)=>{
    const [settings,runs]=await Promise.all([config(pool,settingsKey),config(pool,runKey)]);
    res.json({agendas:Object.fromEntries(jobs.map(mode=>[mode,{...defaultAgenda,...settings?.[mode]}])),
      execucoes:runs??{},integracaoAtiva:client.enabled});
  });
  endpoint('put','/agenda/:modo',async(req,res)=>{
    const mode=validMode(req.params.modo);
    const agenda=agendaInput(req.body,mode,now());
    await editConfig(pool,settingsKey,mode,agenda);
    res.json(agenda);
  });
  endpoint('post','/lotes/:modo',async(req,res)=>{
    const {iniciado,total}=await start(validMode(req.params.modo),req.body??{},req.user.usuario);
    res.status(iniciado?202:200).json({iniciado,total});
  });
  endpoint('get','/produtos',async(req,res)=>{
    const all=await models(pool);
    const snapshots=await latest(pool,all.map(item=>item.id_externo));
    const metrics={...emptyMetrics,publicados:all.length};
    const data=all.map(item=>{
      const event=snapshots.get(item.id_externo);
      const details=event?.detalhes;
      const status=state(event);
      if(details?.custoBRL!=null){
        ++metrics.consultados;
        if(details.custoBRL>item.product.precoPor)++metrics.risco;
        if(existsNumber(details.custoAnterior)){
          if(details.custoBRL>details.custoAnterior)++metrics.aumentaram;
          else if(details.custoBRL<details.custoAnterior)++metrics.diminuiram;
          else ++metrics.iguais;
        }
      }
      const counter={proposta:'pendentes',atualizado:'atualizados',falha:'falhas',indisponivel:'indisponiveis'}[status];
      if(counter)++metrics[counter];
      const {product:p}=item;
      return {id_externo:item.id_externo,produto_id:item.produto_id,nome:p.nome,imagem:p.imagem,sku:p.sku,
        categoria:p.categoria,estoque:p.estoque,frete:p.freteEstimado,moeda:p.moedaFornecedor,
        margem:p.margemMarkup,custoBRL:p.custoFornecedor,custoOriginal:p.custoOriginalFornecedor,precoAtual:p.precoPor,
        origem:item.dados?.data?.logistics_info_dto?.ship_from_country,status,evento:event??null,product:p};
    });
    const runs=req.query.modo==='lote' ? await config(pool,runKey) : null;
    const ids=new Set(runs?.custos?.ids??[]);
    const filtered=filter(data,req.query).filter(item=>(!req.query.situacao||item.status===req.query.situacao) &&
      (req.query.modo!=='lote'||ids.has(item.id_externo)));
    const pages=Math.max(1,Math.ceil(filtered.length/25));
    const page=Math.min(pages,Math.max(1,Math.floor(Number(req.query.pagina)||1)));
    res.json({itens:filtered.slice((page-1)*25,page*25).map(({product,...item})=>item),
      pagina:page,paginas:pages,total:filtered.length,indicadores:metrics,
      categorias:[...new Set(data.map(item=>item.categoria).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'))});
  });
  endpoint('get','/produtos/:id/catalogo',async(req,res)=>{
    const item=await find(pool,productId(req.params.id));
    res.json(item.dados);
  });
  endpoint('get','/historico',async(req,res)=>{
    const mode=validMode(req.query.modo??'custos');
    const id=req.query.id?productId(req.query.id):null;
    const actions=mode==='custos'?financialActions:['atualizacao_catalogo','falha_catalogo'];
    const {rows}=await pool.query('SELECT id,id_externo,acao,detalhes,criado_em FROM public.fornecedor_api_eventos WHERE fornecedor=$1 AND acao=ANY($2::text[]) AND ($3::text IS NULL OR id_externo=$3) ORDER BY id DESC LIMIT 50',
      [provider,actions,id]);
    res.json({itens:rows});
  });
  async function currentProposal(db,id,body) {
    const model=await find(db,id);
    const event=(await latest(db,[id])).get(id);
    if(event?.acao!=='consulta_custo'||event.detalhes.indisponivel||String(body.evento)!==String(event.id)){
      throw failure('Consulte os custos atualizados antes de editar ou aprovar.',409);
    }
    const cost=event.detalhes;
    if(String(model.product.sku)!==cost.sku||model.product.precoPor!==cost.precoAnterior||
       model.product.custoFornecedor!==cost.custoAnterior||model.product.margemMarkup!==cost.margemAnterior||
       asMoney(model.product.freteEstimado)!==cost.frete) throw failure('O catálogo mudou após a consulta.',409);
    const central=await getConfig(db);
    const campaign=await activeCampaign(db);
    return {model,event,proposal:pricing(model.product,cost,asMoney(body.margem),central,cost.cambio,campaign)};
  }
  endpoint('post','/produtos/:id/previsao',async(req,res)=>{
    const {proposal}=await currentProposal(pool,productId(req.params.id),req.body??{});
    res.json(proposal);
  });
  endpoint('post','/produtos/:id/aprovar',async(req,res)=>{
    if(req.body?.confirmado!==true)throw failure('Confirme a republicação antes de aplicar.');
    const id=productId(req.params.id);
    const db=await pool.connect();
    try{
      const {model,event,proposal}=await currentProposal(db,id,req.body);
      if (asMoney(req.body.precoPrevisto)!==proposal.financeiro.precoVitrine) throw failure('O valor da prévia mudou. Recalcule antes de aplicar.',409);
      await apply(db,model,proposal,req.user.usuario,'reprecificacao_manual',event.id);
      res.json({ok:true,preco:proposal.financeiro.precoVitrine});
    }finally{db.release();}
  });
  endpoint('post','/produtos/:id/rejeitar',async(req,res)=>{
    const id=productId(req.params.id);
    const {event}=await currentProposal(pool,id,req.body??{});
    const result=await pool.query('INSERT INTO public.fornecedor_api_eventos(fornecedor,id_externo,acao,administrador,detalhes) SELECT $1,$2,$3,$4,$5 WHERE $6::bigint=(SELECT id FROM public.fornecedor_api_eventos WHERE fornecedor=$1 AND id_externo=$2 AND acao=ANY($7::text[]) ORDER BY id DESC LIMIT 1)',
            [provider,id,'rejeicao_preco',req.user.usuario,{consulta:event.id},event.id,financialActions]);
    if (!result.rowCount) throw failure('A consulta mudou. Atualize os resultados.',409);
    res.json({ok:true});
  });
  async function runDue() {
    if(localRunning||!client.enabled)return;
    const agendas=await config(pool,settingsKey);
    for(const mode of jobs){
      if(agendas?.[mode]?.ativo && Date.parse(agendas[mode].proximaEm)<=now()){
        const {completion}=await start(mode,{},'agenda-aliexpress',true);
        if(completion) await completion;
      }
    }
  }
  if(tick){
    const timer=setInterval(()=>runDue().catch(()=>{}),30000);
    timer.unref();
  }
  return {runDue};
}

module.exports={mountRepricing,supplierCost,nextRun,agendaInput};
