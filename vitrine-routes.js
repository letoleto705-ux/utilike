'use strict';
// Módulo independente de VITRINE. Não implementa checkout e não consulta módulos de afiliados.
const {Router}=require('express');
const {createHash}=require('node:crypto');
const catalogVariant=require('./catalog-variant');
const {getConfig}=require('./precificacao-central');
const {calculateProduct,roundMoney}=require('./affiliate-pricing');
const {getActiveExtraCampaign}=require('./affiliate-extra');
module.exports=function criarVitrine({pool,auth,soAdmin,lerCatalogoPublico}){
 const router=Router();
 const wrap=fn=>(req,res,next)=>Promise.resolve().then(()=>fn(req,res,next)).catch(next);
 const q=(sql,params)=>pool.query(sql,params);
 const txt=(x,max=200)=>String(x??'').trim().slice(0,max);
 const publico=async()=>{const x=await lerCatalogoPublico();return Array.isArray(x)?x.filter(p=>p&&p.ativo!==false&&p.active!==false):[]};
 const nome=p=>txt(p?.nome||p?.name||'',250);
 const preco=p=>Number(p?.precoPor??p?.preco??p?.price??0);
 const valido=p=>p&&nome(p)&&Number.isFinite(preco(p))&&preco(p)>0;
 const urlImagem=x=>{try{const u=new URL(String(x||''));return u.protocol==='https:'?u.href:null}catch{return null}};
 // Só envia dados apropriados ao público: nunca custoFornecedor, markup ou JSON bruto CJ.
 const produtoPublico=p=>({
  id:String(p.id),nome:nome(p),categoria:txt(p.categoria||p.category||'Outros',120),
  // A aba de descricao conserva os dados do fornecedor e do Robô Tradutor.
  descricao:txt(p.descricao_ptbr||p.descricao||p.desc||'',10000),
  // Copy comercial separada: so recebe texto quando status for 'publicada'.
  copyUtiLike:txt(p.copyUtiLike||'',2000),
  imagem:txt(p.imagem||p.image||'',500),
  imagens:(Array.isArray(p.imagens)?p.imagens:[]).slice(0,p.fornecedor === 'aliexpress' ? undefined : 20),
  videos:(Array.isArray(p.videos)?p.videos:[]).filter(x=>x&&x.autorizado===true&&urlImagem(x.url)).slice(0,5).map(x=>({url:urlImagem(x.url),capa:urlImagem(x.capa),nome:txt(x.nome||'',120),duracao:Number.isFinite(Number(x.duracao))?Number(x.duracao):null})),
  urlVideo:txt(p.urlVideo||p.url_video||'',500),
  precoPor:preco(p),precoDe:Number(p.precoDe||0)>preco(p)?Number(p.precoDe):0,
  sku:txt(p.sku||'',150),estoque:p.estoque??null,
  envioBrasil:p.envioBrasil===true,estoqueBrasil:p.estoqueBrasil===true,destinoBrasil:p.destinoBrasil===true,
  variantes:Array.isArray(p.variantes)?p.variantes.slice(0,100).map(x=>({id:String(x?.id??x?.vid??''),nome:txt(x?.nome||x?.name||x?.sku||x?.chave||'',120),sku:txt(x?.sku||x?.variantSku||'',120),chave:txt(x?.chave||x?.variantKey||'',180),precoUSD:Number.isFinite(Number(x?.precoUSD))?Number(x.precoUSD):null,imagem:urlImagem(x?.imagem||x?.variantImage||x?.img)})):[],
  especificacoes:p.especificacoes&&typeof p.especificacoes==='object'&&!Array.isArray(p.especificacoes)?p.especificacoes:{},
  avaliacoes:Array.isArray(p.avaliacoes)?p.avaliacoes.slice(0,100).filter(x=>x&&x.verificada===true).map(x=>({comentario:txt(x.comentario||'',300)})):[]
 });

 const lim=(n,min,max,d)=>Number.isInteger(Number(n))?Math.max(min,Math.min(max,Number(n))):d;
 const cliente=async(req)=>{
   if(req.user.perfil!=='cliente') {const e=Error('Apenas contas de clientes utilizam este recurso.');e.status=403;throw e;}
   const check=await q('SELECT 1 FROM public.contas WHERE usuario=$1',[req.user.usuario]);
   if(!check.rowCount){const e=Error('Conta não encontrada.');e.status=401;throw e;}
   const r=await q('INSERT INTO public.vitrine_clientes(usuario) VALUES($1) ON CONFLICT(usuario) DO UPDATE SET usuario=EXCLUDED.usuario RETURNING id',[req.user.usuario]);
   return r.rows[0].id;
 };
 const carrinho=async(clienteId)=>{const r=await q('INSERT INTO public.vitrine_carrinhos(cliente_id) VALUES($1) ON CONFLICT(cliente_id) DO UPDATE SET atualizado_em=public.vitrine_carrinhos.atualizado_em RETURNING id',[clienteId]);return r.rows[0].id};
 function destinoSeguro(x){const s=txt(x||'/index.html',400);if(!s.startsWith('/')||s.startsWith('//')||s.includes('\\')||/[\r\n\u0000]/.test(s))throw Object.assign(Error('Destino deve começar com / na Uti Like.'),{status:400});return s;}
 function imagemSegura(x){const s=txt(x,500);if(!s)return '';if(s.startsWith('/assets/')&&!s.startsWith('//'))return s;try{const u=new URL(s);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href}catch{}throw Object.assign(Error('Imagem deve ser HTTPS ou caminho /assets/.'),{status:400});}
 const uuid=x=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x||'');
 const VISUAL_KEY='vitrineVisual';
 const visualId=()=>`visual-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
 const visualDefaults=()=>({version:1,revision:0,models:[],history:[]});
 const readVisual=async()=>{
  const r=await q('SELECT valor FROM public.config WHERE chave=$1',[VISUAL_KEY]);
  const value=r.rows[0]?.valor;
  return value&&typeof value==='object'&&!Array.isArray(value)?{...visualDefaults(),...value,models:Array.isArray(value.models)?value.models:[],history:Array.isArray(value.history)?value.history:[]}:visualDefaults();
 };
 const visualText=(value,max)=>txt(value,max);
 const visualHex=(value,fallback)=>/^#[0-9a-f]{6}$/i.test(String(value||''))?String(value):fallback;
 const visualModel=(body,old={})=>{
  const style=body.style&&typeof body.style==='object'?body.style:{};
  const responsive=body.responsive&&typeof body.responsive==='object'?body.responsive:{};
  const targets=body.targets&&typeof body.targets==='object'?body.targets:{};
  const contexts=Array.isArray(targets.contexts)?targets.contexts.map(x=>visualText(x,40)).filter(Boolean).slice(0,30):['all'];
  const products=Array.isArray(targets.products)?[...new Set(targets.products.map(x=>visualText(x,250)).filter(Boolean))].slice(0,5000):[];
  const categories=Array.isArray(targets.categories)?[...new Set(targets.categories.map(x=>visualText(x,160)).filter(Boolean))].slice(0,200):[];
  const start=body.startAt?new Date(body.startAt):null, end=body.endAt?new Date(body.endAt):null;
  if((start&&!Number.isFinite(+start))||(end&&!Number.isFinite(+end))||(start&&end&&end<=start))throw Object.assign(Error('Vigência visual inválida.'),{status:400});
  const messages=Array.isArray(style.messages)?style.messages.map(x=>visualText(x,120)).filter(Boolean).slice(0,5):[];
  return {id:old.id||visualText(body.id,80)||visualId(),name:visualText(body.name,100)||'Modelo sem nome',status:old.status||'draft',template:visualText(body.template,40)||'convencional',priority:Number.isInteger(Number(body.priority))?Math.max(-1000,Math.min(1000,Number(body.priority))):0,style:{frame:visualHex(style.frame,'#dbe8f8'),frameWidth:Math.max(0,Math.min(12,Number(style.frameWidth)||0)),radius:Math.max(0,Math.min(32,Number(style.radius)||14)),shadow:style.shadow===true,priceColor:visualHex(style.priceColor,'#087a50'),priceBackground:visualHex(style.priceBackground,'#ffffff'),priceSize:Math.max(12,Math.min(36,Number(style.priceSize)||18)),badgeText:visualText(style.badgeText,80),badgeBackground:visualHex(style.badgeBackground,'#0758b9'),badgeColor:visualHex(style.badgeColor,'#ffffff'),messageBackground:visualHex(style.messageBackground,'#087a50'),messageColor:visualHex(style.messageColor,'#ffffff'),messages},responsive:{mobile:responsive.mobile&&typeof responsive.mobile==='object'?{frameWidth:Math.max(0,Math.min(12,Number(responsive.mobile.frameWidth)||0)),priceSize:Math.max(12,Math.min(30,Number(responsive.mobile.priceSize)||16))}:{}},targets:{contexts,products,categories},startAt:start?start.toISOString():null,endAt:end?end.toISOString():null,updatedAt:new Date().toISOString(),createdAt:old.createdAt||new Date().toISOString()};
 };
 const publicVisualModel=m=>({id:m.id,name:m.name,template:m.template,priority:m.priority,style:m.style,responsive:m.responsive,targets:m.targets,startAt:m.startAt,endAt:m.endAt});
 const visualActive=m=>m.status==='published'&&(!m.startAt||new Date(m.startAt)<=new Date())&&(!m.endAt||new Date(m.endAt)>new Date());
 router.get('/visual/publica',wrap(async(req,res)=>{const cfg=await readVisual();res.set('Cache-Control','public, max-age=20, stale-while-revalidate=60').json({revision:cfg.revision,models:cfg.models.filter(visualActive).sort((a,b)=>b.priority-a.priority).map(publicVisualModel)});}));
 router.get('/admin/visual-modelos',auth,soAdmin,wrap(async(req,res)=>{const cfg=await readVisual();res.json({revision:cfg.revision,models:cfg.models});}));
 router.get('/admin/visual-produtos',auth,soAdmin,wrap(async(req,res)=>{const qtext=txt(req.query.q,160).toLocaleLowerCase(),cat=txt(req.query.categoria,160).toLocaleLowerCase();const itens=(await publico()).filter(p=>{const hay=`${nome(p)} ${p.id} ${p.categoria||p.category||''}`.toLocaleLowerCase();return(!qtext||hay.includes(qtext))&&(!cat||String(p.categoria||p.category||'').toLocaleLowerCase()===cat)}).slice(0,2000).map(p=>({id:String(p.id),nome:nome(p),categoria:txt(p.categoria||p.category||'Outros',120),precoPor:preco(p)}));res.set('Cache-Control','no-store').json({itens});}));
 router.post('/admin/visual-modelos',auth,soAdmin,wrap(async(req,res)=>{const cfg=await readVisual(),model=visualModel(req.body||{});cfg.models.push(model);cfg.revision++;await q('INSERT INTO public.config(chave,valor) VALUES($1,$2::jsonb) ON CONFLICT(chave) DO UPDATE SET valor=EXCLUDED.valor',[VISUAL_KEY,JSON.stringify(cfg)]);res.status(201).json({ok:true,model,revision:cfg.revision});}));
 router.put('/admin/visual-modelos/:id',auth,soAdmin,wrap(async(req,res)=>{const cfg=await readVisual(),i=cfg.models.findIndex(x=>x.id===req.params.id);if(i<0)return res.status(404).json({erro:'Modelo visual não encontrado.'});const next=visualModel({...req.body,id:req.params.id},{...cfg.models[i],id:req.params.id,status:cfg.models[i].status,createdAt:cfg.models[i].createdAt});cfg.models[i]=next;cfg.revision++;await q('INSERT INTO public.config(chave,valor) VALUES($1,$2::jsonb) ON CONFLICT(chave) DO UPDATE SET valor=EXCLUDED.valor',[VISUAL_KEY,JSON.stringify(cfg)]);res.json({ok:true,model:next,revision:cfg.revision});}));
 router.post('/admin/visual-modelos/:id/publicar',auth,soAdmin,wrap(async(req,res)=>{const cfg=await readVisual(),i=cfg.models.findIndex(x=>x.id===req.params.id);if(i<0)return res.status(404).json({erro:'Modelo visual não encontrado.'});const before=cfg.models[i];cfg.models[i]={...before,status:'published',publishedAt:new Date().toISOString()};cfg.history=[{modelId:before.id,action:'publish',at:new Date().toISOString(),beforeStatus:before.status,revision:cfg.revision},...cfg.history].slice(0,100);cfg.revision++;await q('INSERT INTO public.config(chave,valor) VALUES($1,$2::jsonb) ON CONFLICT(chave) DO UPDATE SET valor=EXCLUDED.valor',[VISUAL_KEY,JSON.stringify(cfg)]);res.json({ok:true,model:cfg.models[i],revision:cfg.revision});}));
 router.post('/admin/visual-modelos/:id/desativar',auth,soAdmin,wrap(async(req,res)=>{const cfg=await readVisual(),i=cfg.models.findIndex(x=>x.id===req.params.id);if(i<0)return res.status(404).json({erro:'Modelo visual não encontrado.'});cfg.models[i]={...cfg.models[i],status:'disabled',disabledAt:new Date().toISOString()};cfg.revision++;await q('INSERT INTO public.config(chave,valor) VALUES($1,$2::jsonb) ON CONFLICT(chave) DO UPDATE SET valor=EXCLUDED.valor',[VISUAL_KEY,JSON.stringify(cfg)]);res.json({ok:true,revision:cfg.revision});}));
 // Consulta individual reduz a transferência no celular; preserva o portão PT-BR do catálogo público.
 // Resumo público e em lote para mostrar itens da sacola mesmo antes do login.
 // Não retorna custo do fornecedor, comissão, markup ou dados não publicados.
 router.post('/produtos/resumo',wrap(async(req,res)=>{
  const ids=Array.isArray(req.body?.ids)?req.body.ids:[];
  if(ids.length>4000)return res.status(413).json({erro:'Envie a consulta em lotes menores.'});
  const conjunto=new Set(ids.map(x=>txt(x,250)).filter(Boolean));
  const dados=(await publico()).filter(p=>conjunto.has(String(p.id))).map(p=>({
   id:String(p.id),nome:nome(p),categoria:txt(p.categoria||p.category||'Outros',120),
   imagem:txt(p.imagem||p.image||'',500),precoPor:preco(p),
   disponivel:valido(p)&&!(p.estoque!==null&&p.estoque!==undefined&&Number(p.estoque)<=0),
   estoque:p.estoque??null
  }));
  res.set('Cache-Control','no-store').json({itens:dados});
 }));
 router.get('/produtos/:id',wrap(async(req,res)=>{
  const id=txt(req.params.id,250),list=await publico(),p=list.find(p=>String(p.id)===id&&valido(p));
  if(!p)return res.status(404).json({erro:'Produto indisponível.'});
  // Nao expor copys antigas se a publicacao estiver desativada ou nao aprovada.
  let exibicao={...p,copyUtiLike:''};
  // Apenas status='publicada' autoriza copy no destaque principal.
  // Erro/revisao/gerada => titulo e descricao originais preservados.
  if(process.env.ROBO_COPY_ENABLED==='true'){
   const r=await q("SELECT texto_copy FROM public.robo_copy_produtos WHERE produto_id=$1 AND status='publicada'",[id]);
   if(r.rowCount)exibicao={...p,copyUtiLike:r.rows[0].texto_copy};
  }
  res.set('Cache-Control','no-store').json(produtoPublico(exibicao));
 }));
 // Paginação estável da vitrine espelhada: sem limite global de 8/12 produtos.
 const resumoCard=p=>({id:String(p.id),nome:nome(p),categoria:txt(p.categoria||p.category||'Outros',120),imagem:txt(p.imagem||p.image||'',500),precoPor:preco(p),precoDe:Number(p.precoDe||0)>preco(p)?Number(p.precoDe):0});
 const normCat=v=>txt(v,160).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 function grupoCat(v){const s=normCat(v);if(!s)return '';
  const grupos=[['eletronicos',/electronic|eletronic|consumer electronics|headphone|audio|cell phone/],['tecnologia',/technology|tecnolog|computer|informatic|digital|smart|gadget/],['casa',/household|home|kitchen|casa|decor|jardim|garden|furniture/],['moda',/fashion|apparel|clothing|roupa|shoes|socks|meia|moda|accessor|acessor|bolsa|bag/],['beleza',/beauty|cosmetic|health|skin|hair|beleza|saude/],['esporte',/sport|fitness|running|gym|academia|esporte|camping/],['ferramentas',/tool|hardware|industrial|ferrament/],['brinquedos',/toy|baby|kids|brinqued|infantil/],['automotivo',/automot|vehicle|motor|carro/],['pets',/pet|animal|dog|cat|cachorro|gato/]];
  return grupos.find(([,re])=>re.test(s))?.[0]||'exato:'+s;
 }
 // Ordenação determinística por visita: a mesma chave mantém páginas coerentes,
 // mas cada nova visita recebe uma chave diferente do navegador. Não grava nada no Neon.
 function listaEmbaralhada(lista,req){
  const s=txt(req.query.ordem,80);
  if(!/^[a-f0-9]{16,64}$/i.test(s))return lista; // compatibilidade com clientes anteriores
  const ids=new Set();
  const unicos=lista.filter(p=>{const id=String(p.id);if(ids.has(id))return false;ids.add(id);return true});
  const ordenados=unicos.map(p=>({p,id:String(p.id),hash:createHash('sha256').update(s+'\0'+String(p.id)).digest('hex')}));
  ordenados.sort((a,b)=>a.hash.localeCompare(b.hash)||a.id.localeCompare(b.id));
  const anterior=txt(req.query.evitarPrimeiro,250);
  if(ordenados.length>1&&anterior&&ordenados[0].id===anterior){[ordenados[0],ordenados[1]]=[ordenados[1],ordenados[0]];}
  return ordenados.map(x=>x.p);
 }
 function paginaPublica(res,lista,req,categoria=''){
  const ordenada=listaEmbaralhada(lista,req);
  const pagina=lim(req.query.pagina,1,100000,1),porPagina=lim(req.query.limite,1,36,16),inicio=(pagina-1)*porPagina;
  const itens=ordenada.slice(inicio,inicio+porPagina).map(resumoCard);
  res.set('Cache-Control','public, max-age=20').json({itens,pagina,limite:porPagina,total:ordenada.length,temMais:inicio+itens.length<ordenada.length,categoria});
 }
 router.get('/catalogo',wrap(async(req,res)=>{const todos=(await publico()).filter(valido);paginaPublica(res,todos,req)}));
 router.get('/recomendacoes/:id',wrap(async(req,res)=>{
  const id=txt(req.params.id,250),todos=(await publico()).filter(valido),base=todos.find(p=>String(p.id)===id);
  if(!base){return req.query.pagina?paginaPublica(res,[],req):res.json([])}
  const categoria=txt(base.categoria||base.category||'Outros',120),group=grupoCat(categoria);
  // O produto aberto continua elegível na própria vitrine extra, como os demais da categoria.
  const relacionados=todos.filter(p=>grupoCat(p.categoria||p.category)===group);
  // Compatibilidade com clientes antigos que esperam array sem parâmetro "pagina".
  if(!req.query.pagina)return res.json(relacionados.slice(0,lim(req.query.limite,1,36,8)).map(resumoCard));
  paginaPublica(res,relacionados,req,categoria);
 }));
 function campanhaPublica(row){
  let regras={};
  try{regras=JSON.parse(row.mensagem||'{}')}catch{}
  if(regras.campaignVersion!==1)return null;
  return {id:String(row.id),name:txt(row.nome,100),active:row.ativo!==false,audience:regras.audience==='affiliate'?'affiliate':'public',campaignType:regras.campaignType==='affiliate'?'affiliate':'promotional',startDate:row.inicio_em?new Date(row.inicio_em).toISOString().slice(0,10):'',endDate:row.fim_em?new Date(row.fim_em).toISOString().slice(0,10):'',minPrice:Number.isFinite(Number(regras.minPrice))?Number(regras.minPrice):null,maxPrice:Number.isFinite(Number(regras.maxPrice))?Number(regras.maxPrice):null,priceLabel:txt(regras.priceLabel,80),quantity:lim(regras.quantity,1,1000,8),banners:Array.isArray(regras.banners)?regras.banners.slice(0,20):[],timerSeconds:lim(regras.timerSeconds,2,120,6),buttonBg:/^#[0-9a-f]{6}$/i.test(regras.buttonBg||'')?regras.buttonBg:'#0758b9',buttonText:/^#[0-9a-f]{6}$/i.test(regras.buttonText||'')?regras.buttonText:'#ffffff',destination:txt(row.destino||'/promocao.html',400)};
 }
 function campanhaRegras(body){
  const raw=Array.isArray(body.banners)?body.banners:txt(body.banners,5000).split(/[;,\n]/);
  const banners=[...new Set(raw.map(x=>txt(x,500)).filter(Boolean))].filter(x=>{try{const u=new URL(x, 'http://localhost');return x.startsWith('/assets/')&&!x.startsWith('//')||(u.protocol==='https:'&&!u.username&&!u.password)}catch{return false}}).slice(0,20);
  const min=body.minPrice===''||body.minPrice==null?null:Number(body.minPrice),max=body.maxPrice===''||body.maxPrice==null?null:Number(body.maxPrice);
  const rules={campaignVersion:1,audience:body.audience==='affiliate'?'affiliate':'public',campaignType:body.audience==='affiliate'?'affiliate':'promotional',minPrice:min!=null&&Number.isFinite(min)&&min>=0?min:null,maxPrice:max!=null&&Number.isFinite(max)&&max>=0?max:null,priceLabel:txt(body.priceLabel,80),quantity:lim(body.quantity,1,1000,8),banners,timerSeconds:lim(body.timerSeconds,2,120,6),buttonBg:/^#[0-9a-f]{6}$/i.test(body.buttonBg||'')?body.buttonBg:'#0758b9',buttonText:/^#[0-9a-f]{6}$/i.test(body.buttonText||'')?body.buttonText:'#ffffff'};
  if(!banners.length)throw Object.assign(Error('Informe pelo menos um banner válido por URL.'),{status:400});
  if(min!=null&&!Number.isFinite(min)||max!=null&&!Number.isFinite(max)||min!=null&&min<0||max!=null&&max<0||min!=null&&max!=null&&max<min)throw Object.assign(Error('Faixa de preço inválida.'),{status:400});
  return rules;
 }
 router.get('/campanhas/ativas',wrap(async(req,res)=>{const r=await q("SELECT id,nome,tipo,titulo,mensagem,imagem_url,destino,botao_texto,ativo,intervalo_horas,inicio_em,fim_em FROM public.vitrine_campanhas WHERE ativo=true AND (inicio_em IS NULL OR inicio_em<=now()) AND (fim_em IS NULL OR fim_em>now()) ORDER BY prioridade DESC,criado_em DESC LIMIT 100");res.set('Cache-Control','no-store').json(r.rows.map(campanhaPublica).filter(c=>c&&c.audience==='public'))}));
 router.get('/campanhas/afiliadas',auth,wrap(async(req,res)=>{await exigirVitrineAfiliado(req);const r=await q("SELECT id,nome,tipo,titulo,mensagem,imagem_url,destino,botao_texto,ativo,intervalo_horas,inicio_em,fim_em FROM public.vitrine_campanhas WHERE ativo=true AND (inicio_em IS NULL OR inicio_em<=now()) AND (fim_em IS NULL OR fim_em>now()) ORDER BY prioridade DESC,criado_em DESC LIMIT 100");res.set('Cache-Control','no-store').json(r.rows.map(campanhaPublica).filter(c=>c&&c.audience==='affiliate'))}));
 async function exigirVitrineAfiliado(req) {
  if (req.user.perfil === 'admin') return { usuario: null, administracao: true };
  if (req.user.perfil !== 'afiliado') { const e=Error('Acesso exclusivo da Vitrine do Afiliado.'); e.status=403; throw e; }
  const r=await q("SELECT usuario FROM afiliados WHERE usuario=$1 AND upper(status) IN ('APROVADO','ATIVO')",[req.user.usuario]);
  if (!r.rowCount) { const e=Error('Afiliação não está ativa.'); e.status=403; throw e; }
  return { usuario: r.rows[0].usuario, administracao: false };
 }
 router.get('/afiliado/vitrine',auth,wrap(async(req,res)=>{
  const acesso=await exigirVitrineAfiliado(req),cfg=await getConfig(pool);
  const extra=await getActiveExtraCampaign(pool).catch(error=>{
   if(error.code==='42P01')return null;
   throw error;
  });
  const percentual=Number(extra?.percentual_extra);
  const campanha=extra&&percentual>0?{percentual,terminoEm:extra.termino_em}:null;
  const produtos=(await publico()).filter(valido).map(p=>{
   let direta=null,adicional=0,percentualExtra=null;
   const custo=Number(p.custoFornecedor),margem=Number(p.margemMarkup);
   if(custo>0&&p.margemMarkup!=null&&p.margemMarkup!==''&&Number.isFinite(margem)){
    const product={custoFornecedor:custo,margem,frete:Number(p.freteEstimado??cfg.frete),despesaFixa:cfg.despesaFixa,
     reserva:cfg.reserva,protecao:cfg.protecao,taxaPagamento:cfg.taxaPagamento,tributos:cfg.tributos};
    try{
     direta=calculateProduct(product,cfg).comissaoDireta;
     if(campanha&&cfg.comissaoDireta+cfg.comissaoIndireta1+cfg.comissaoIndireta2+percentual<=100){
      const estimativa=calculateProduct(product,{...cfg,comissaoExtra:percentual},{extraAplicavel:true});
      if(estimativa.central>=0&&estimativa.comissaoExtra>0){
       adicional=estimativa.comissaoExtra;
       percentualExtra=percentual;
      }
     }
    }catch(error){
     // Uma ficha financeira inválida não deve impedir a exibição do catálogo.
     if(!(error instanceof Error))throw error;
    }
   }
   return {...produtoPublico(p),comissaoDireta:direta,comissaoExtra:adicional,
    comissaoExtraPercentual:percentualExtra,comissaoExtraAplicavel:percentualExtra!==null,
    comissaoTotalDireta:direta===null?null:roundMoney(direta+adicional)};
  });
  res.set('Cache-Control','no-store').json({afiliadoUsuario:acesso.usuario,administracao:acesso.administracao,
   comissaoDisponivel:produtos.some(p=>p.comissaoDireta!==null),comissaoExtraAtiva:Boolean(campanha),
   comissaoExtraTerminoEm:campanha?.terminoEm??null,produtos});
 }));
 router.get('/conta/resumo',auth,wrap(async(req,res)=>{const id=await cliente(req);const result=await q('SELECT usuario,nome,email,telefone,criado_em FROM public.contas WHERE usuario=$1',[req.user.usuario]);const fav=await q('SELECT count(*)::int AS total FROM public.vitrine_favoritos WHERE cliente_id=$1',[id]);res.set('Cache-Control','no-store').json({perfil:result.rows[0],favoritos:fav.rows[0].total,pedidos:{disponivel:false,mensagem:'Integração do histórico de pedidos reservada ao gatilho CHECKOUT.'}})}));
 router.get('/favoritos',auth,wrap(async(req,res)=>{const tables=await q("SELECT to_regclass('public.uk_identidades') AS identidades,to_regclass('public.uk_favoritos') AS favoritos");let r;if(tables.rows[0]?.identidades&&tables.rows[0]?.favoritos){const i=await q('SELECT id FROM public.uk_identidades WHERE usuario=$1',[req.user.usuario]);r=i.rows[0]?await q('SELECT produto_id FROM public.uk_favoritos WHERE identidade_id=$1 ORDER BY criado_em DESC',[i.rows[0].id]):{rows:[]};}else{const id=await cliente(req);r=await q('SELECT produto_id FROM public.vitrine_favoritos WHERE cliente_id=$1 ORDER BY criado_em DESC',[id])}const set=new Set(r.rows.map(x=>x.produto_id));res.json((await publico()).filter(p=>set.has(String(p.id))&&valido(p)))}));
 router.post('/favoritos',auth,wrap(async(req,res)=>{const prodId=txt(req.body?.produtoId,250),p=(await publico()).find(x=>String(x.id)===prodId&&valido(x));if(!p)return res.status(404).json({erro:'Produto indisponível.'});const tables=await q("SELECT to_regclass('public.uk_identidades') AS identidades,to_regclass('public.uk_favoritos') AS favoritos");if(tables.rows[0]?.identidades&&tables.rows[0]?.favoritos){const i=await q('INSERT INTO public.uk_identidades(usuario) VALUES($1) ON CONFLICT(usuario) DO UPDATE SET usuario=EXCLUDED.usuario RETURNING id',[req.user.usuario]);await q('INSERT INTO public.uk_favoritos(identidade_id,produto_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[i.rows[0].id,prodId]);}else{const id=await cliente(req);await q('INSERT INTO public.vitrine_favoritos(cliente_id,produto_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[id,prodId]);}res.status(201).json({ok:true})}));
 router.delete('/favoritos/:id',auth,wrap(async(req,res)=>{const tables=await q("SELECT to_regclass('public.uk_identidades') AS identidades,to_regclass('public.uk_favoritos') AS favoritos");if(tables.rows[0]?.identidades&&tables.rows[0]?.favoritos){const i=await q('SELECT id FROM public.uk_identidades WHERE usuario=$1',[req.user.usuario]);if(i.rows[0])await q('DELETE FROM public.uk_favoritos WHERE identidade_id=$1 AND produto_id=$2',[i.rows[0].id,txt(req.params.id,250)]);}else{const id=await cliente(req);await q('DELETE FROM public.vitrine_favoritos WHERE cliente_id=$1 AND produto_id=$2',[id,txt(req.params.id,250)])}res.json({ok:true})}));
 // Carrinho de compras futuras independente do perfil: cliente, admin ou afiliado.
 // Nunca altera a tabela de afiliados nem as regras de comissão.
 function idComprador(req){const perfil=txt(req.user?.perfil,30),usuario=txt(req.user?.usuario,80);if(!['cliente','admin','afiliado'].includes(perfil)||!usuario){const e=Error('Entre com sua conta da Uti Like para guardar produtos.');e.status=403;throw e}return {perfil,usuario}}
 async function modoCarrinho(){
  const r=await q("SELECT to_regclass('public.uk_identidades') AS identidades,to_regclass('public.uk_carrinho_itens') AS itens");
  return r.rows[0]?.identidades&&r.rows[0]?.itens?'identidade':'checkout';
 }
 async function idCarrinhoComprador(req){
  const comprador=idComprador(req),usuario=comprador.usuario,perfil=comprador.perfil;
  if(await modoCarrinho()==='identidade'){
   const r=await q('INSERT INTO public.uk_identidades(usuario) VALUES($1) ON CONFLICT(usuario) DO UPDATE SET usuario=EXCLUDED.usuario RETURNING id',[usuario]);
   return {modo:'identidade',id:r.rows[0].id,usuario,perfil};
  }
  const db=await pool.connect();
  try{await db.query('BEGIN');
   const r=await db.query(`INSERT INTO checkout_uk.carrinhos_guardados(perfil,usuario)
    VALUES($1,$2) ON CONFLICT(perfil,usuario) DO UPDATE SET atualizado_em=checkout_uk.carrinhos_guardados.atualizado_em
    RETURNING id,migrado_legado`,[perfil,usuario]);
   const id=r.rows[0].id;
   // Mesma pessoa conserva Carrinho UK ao trocar papel cliente/afiliado.
   if(perfil==='cliente'){
    const antigo=await db.query('SELECT id FROM checkout_uk.carrinhos_guardados WHERE perfil=$1 AND usuario=$2',['afiliado',usuario]);
    if(antigo.rowCount && antigo.rows[0].id!==id){
     await db.query(`INSERT INTO checkout_uk.carrinho_itens_guardados(carrinho_id,produto_id,variacao_id,quantidade)
      SELECT $1,produto_id,variacao_id,quantidade FROM checkout_uk.carrinho_itens_guardados WHERE carrinho_id=$2
      ON CONFLICT(carrinho_id,produto_id,variacao_id) DO UPDATE SET quantidade=GREATEST(checkout_uk.carrinho_itens_guardados.quantidade,EXCLUDED.quantidade)`,[id,antigo.rows[0].id]);
    }
   }
   if(!r.rows[0].migrado_legado){
    // Migra uma única vez os itens de clientes salvos na tabela anterior, sem duplicar.
    if(perfil==='cliente'){
     const antigo=await db.query(`SELECT to_regclass('public.vitrine_carrinho_itens') AS tabela`);
     if(antigo.rows[0].tabela){
      await db.query(`INSERT INTO checkout_uk.carrinho_itens_guardados(carrinho_id,produto_id,variacao_id,quantidade)
       SELECT $1,i.produto_id,i.variacao_id,i.quantidade
       FROM public.vitrine_carrinho_itens i
       JOIN public.vitrine_carrinhos c ON c.id=i.carrinho_id
       JOIN public.vitrine_clientes vc ON vc.id=c.cliente_id
       WHERE vc.usuario=$2
       ON CONFLICT(carrinho_id,produto_id,variacao_id) DO NOTHING`,[id,usuario]);
     }
    }
    await db.query('UPDATE checkout_uk.carrinhos_guardados SET migrado_legado=true WHERE id=$1',[id]);
   }
   await db.query('COMMIT');return {modo:'checkout',id,usuario,perfil};
  }catch(e){await db.query('ROLLBACK').catch(()=>{});throw e}finally{db.release()}
 }
 async function listaCarrinho(req){const cart=await idCarrinhoComprador(req);
  const rows=cart.modo==='identidade'
   ?await q('SELECT id,produto_id,variacao_id,quantidade FROM public.uk_carrinho_itens WHERE identidade_id=$1 ORDER BY criado_em,id',[cart.id])
   :await q('SELECT id,produto_id,variacao_id,quantidade FROM checkout_uk.carrinho_itens_guardados WHERE carrinho_id=$1 ORDER BY criado_em,id',[cart.id]);
  const produtos=new Map((await publico()).map(p=>[String(p.id),p]));
  return rows.rows.map(x=>{
   const p=produtos.get(x.produto_id),variant=catalogVariant(p,x.variacao_id || '');
   const disp=!!p&&valido(p)&&!(p.estoque!=null&&Number(p.estoque)<=0)&&variant.valid&&!variant.soldOut;
   return {id:x.id,produtoId:x.produto_id,variacaoId:x.variacao_id,quantidade:x.quantidade,disponivel:disp,
    produto:p?{nome:nome(p),imagem:variant.image,preco:disp?variant.price:null,categoria:p.categoria||p.category||''}:null};
  });
 }
 router.get('/carrinho',auth,wrap(async(req,res)=>{res.set('Cache-Control','no-store').json({itens:await listaCarrinho(req),checkoutHabilitado:false})}));
 router.post('/carrinho/itens',auth,wrap(async(req,res)=>{
  const cart=await idCarrinhoComprador(req),pid=txt(req.body?.produtoId,250),v=txt(req.body?.variacaoId,160),n=Number(req.body?.quantidade??1);
  if(!pid||!Number.isInteger(n)||n<1||n>99)return res.status(400).json({erro:'Produto ou quantidade inválidos.'});
  const p=(await publico()).find(x=>String(x.id)===pid&&valido(x));if(!p)return res.status(404).json({erro:'Produto não encontrado na vitrine.'});
  const variant=catalogVariant(p,v);
  if(variant.required)return res.status(400).json({erro:'Selecione a variação do produto antes de guardá-lo.'});
  if(!variant.valid)return res.status(400).json({erro:'Variação inválida.'});
  if(cart.modo==='identidade')await q(`INSERT INTO public.uk_carrinho_itens(identidade_id,produto_id,variacao_id,quantidade)
   VALUES($1,$2,$3,$4) ON CONFLICT(identidade_id,produto_id,variacao_id)
   DO UPDATE SET quantidade=LEAST(99,public.uk_carrinho_itens.quantidade+EXCLUDED.quantidade),atualizado_em=now()`,[cart.id,pid,v,n]);
  else await q(`INSERT INTO checkout_uk.carrinho_itens_guardados(carrinho_id,produto_id,variacao_id,quantidade)
   VALUES($1,$2,$3,$4) ON CONFLICT(carrinho_id,produto_id,variacao_id)
   DO UPDATE SET quantidade=LEAST(99,checkout_uk.carrinho_itens_guardados.quantidade+EXCLUDED.quantidade),atualizado_em=now()`,[cart.id,pid,v,n]);
  res.status(201).json({ok:true,itens:await listaCarrinho(req)});
 }));
 router.patch('/carrinho/itens/:id',auth,wrap(async(req,res)=>{const cart=await idCarrinhoComprador(req),n=Number(req.body?.quantidade);if(!uuid(req.params.id)||!Number.isInteger(n)||n<1||n>99)return res.status(400).json({erro:'Item ou quantidade inválidos.'});
  const r=cart.modo==='identidade'?await q('UPDATE public.uk_carrinho_itens SET quantidade=$2,atualizado_em=now() WHERE id=$1 AND identidade_id=$3 RETURNING id',[req.params.id,n,cart.id]):await q('UPDATE checkout_uk.carrinho_itens_guardados SET quantidade=$3,atualizado_em=now() WHERE id=$1 AND carrinho_id=$2 RETURNING id',[req.params.id,cart.id,n]);if(!r.rowCount)return res.status(404).json({erro:'Item não encontrado.'});res.json({ok:true,itens:await listaCarrinho(req)});
 }));
 router.delete('/carrinho/itens/:id',auth,wrap(async(req,res)=>{const cart=await idCarrinhoComprador(req);if(!uuid(req.params.id))return res.status(400).json({erro:'Item inválido.'});if(cart.modo==='identidade')await q('DELETE FROM public.uk_carrinho_itens WHERE id=$1 AND identidade_id=$2',[req.params.id,cart.id]);else await q('DELETE FROM checkout_uk.carrinho_itens_guardados WHERE id=$1 AND carrinho_id=$2',[req.params.id,cart.id]);res.json({ok:true,itens:await listaCarrinho(req)})}));
 router.get('/notificacoes',auth,wrap(async(req,res)=>{const id=await cliente(req);const r=await q('SELECT id,tipo,titulo,corpo,destino,criado_em,lida_em FROM public.vitrine_notificacoes WHERE cliente_id=$1 ORDER BY criado_em DESC LIMIT 100',[id]);res.set('Cache-Control','no-store').json({itens:r.rows,naoLidas:r.rows.filter(x=>!x.lida_em).length})}));
 router.patch('/notificacoes/:id/ler',auth,wrap(async(req,res)=>{const id=await cliente(req);if(!uuid(req.params.id))return res.status(400).json({erro:'ID inválido.'});const r=await q('UPDATE public.vitrine_notificacoes SET lida_em=COALESCE(lida_em,now()) WHERE id=$1 AND cliente_id=$2 RETURNING id',[req.params.id,id]);if(!r.rowCount)return res.status(404).json({erro:'Mensagem não encontrada.'});res.json({ok:true})}));
 // ADMIN: controles reais no Neon; nenhuma mensagem vai para e-mail ou Web Push nesta etapa.
 router.get('/admin/campanhas',auth,soAdmin,wrap(async(req,res)=>{const r=await q('SELECT * FROM public.vitrine_campanhas ORDER BY criado_em DESC LIMIT 100');res.json(r.rows.map(row=>({...row,...campanhaPublica(row)})))}));
 router.post('/admin/campanhas',auth,soAdmin,wrap(async(req,res)=>{const b=req.body||{},nome=txt(b.nome,100),tipo='aviso',titulo=txt(b.titulo||b.nome,150),botao=txt(b.botaoTexto||'Ver campanha',60),destino=destinoSeguro(b.destino||(b.audience==='affiliate'?'/afiliados.html':'/promocao.html')),intervalo=lim(b.intervaloHoras,1,720,24),prioridade=lim(b.prioridade,-100,100,0),regras=campanhaRegras(b);if(!nome||!titulo)return res.status(400).json({erro:'Informe o nome da campanha.'});const inicio=b.inicioEm?new Date(`${String(b.inicioEm).slice(0,10)}T00:00:00-03:00`):null,fim=b.fimEm?new Date(`${String(b.fimEm).slice(0,10)}T23:59:59-03:00`):null;if((inicio&&!Number.isFinite(+inicio))||(fim&&!Number.isFinite(+fim))||(inicio&&fim&&fim<=inicio))return res.status(400).json({erro:'Datas inválidas.'});const r=await q('INSERT INTO public.vitrine_campanhas(nome,tipo,titulo,mensagem,imagem_url,destino,botao_texto,ativo,inicio_em,fim_em,intervalo_horas,prioridade) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id,nome,tipo,titulo,mensagem,imagem_url,destino,botao_texto,ativo,inicio_em,fim_em,intervalo_horas,prioridade,criado_em',[nome,tipo,titulo,JSON.stringify(regras),'',destino,botao,b.ativo===true,inicio,fim,intervalo,prioridade]);res.status(201).json({ok:true,campanha:{...r.rows[0],...campanhaPublica(r.rows[0])}})}));
 router.patch('/admin/campanhas/:id',auth,soAdmin,wrap(async(req,res)=>{if(!uuid(req.params.id))return res.status(400).json({erro:'ID inválido.'});const b=req.body||{},regras=campanhaRegras(b),nome=txt(b.nome,100),inicio=b.inicioEm?new Date(`${String(b.inicioEm).slice(0,10)}T00:00:00-03:00`):null,fim=b.fimEm?new Date(`${String(b.fimEm).slice(0,10)}T23:59:59-03:00`):null;if(!nome||!inicio||!fim||!Number.isFinite(+inicio)||!Number.isFinite(+fim)||fim<=inicio)return res.status(400).json({erro:'Nome ou período inválido.'});const r=await q('UPDATE public.vitrine_campanhas SET nome=$2,titulo=$2,mensagem=$3,destino=$4,ativo=$5,inicio_em=$6,fim_em=$7,atualizado_em=now() WHERE id=$1 RETURNING *',[req.params.id,nome,JSON.stringify(regras),destinoSeguro(b.destino||(regras.audience==='affiliate'?'/afiliados.html':'/promocao.html')),b.ativo===true,inicio,fim]);if(!r.rowCount)return res.status(404).json({erro:'Campanha não encontrada.'});res.json({ok:true,campanha:{...r.rows[0],...campanhaPublica(r.rows[0])}})}));
 router.patch('/admin/campanhas/:id/ativo',auth,soAdmin,wrap(async(req,res)=>{if(!uuid(req.params.id)||typeof req.body?.ativo!=='boolean')return res.status(400).json({erro:'Dados inválidos.'});const r=await q('UPDATE public.vitrine_campanhas SET ativo=$2,atualizado_em=now() WHERE id=$1 RETURNING id',[req.params.id,req.body.ativo]);if(!r.rowCount)return res.status(404).json({erro:'Campanha não encontrada.'});res.json({ok:true})}));
 router.delete('/admin/campanhas/:id',auth,soAdmin,wrap(async(req,res)=>{if(!uuid(req.params.id))return res.status(400).json({erro:'ID inválido.'});await q('DELETE FROM public.vitrine_campanhas WHERE id=$1',[req.params.id]);res.json({ok:true})}));
 router.post('/admin/mensagens',auth,soAdmin,wrap(async(req,res)=>{const usuario=txt(req.body?.usuario,30).toLowerCase(),tipo=txt(req.body?.tipo||'mensagem',20),titulo=txt(req.body?.titulo,150),corpo=txt(req.body?.corpo,1500);if(!usuario||!titulo||!corpo||!['mensagem','promocao','aviso'].includes(tipo))return res.status(400).json({erro:'Destinatário, título ou mensagem inválidos.'});const r=await q('SELECT id FROM public.vitrine_clientes WHERE usuario=$1',[usuario]);let cid=r.rows[0]?.id;if(!cid){const c=await q('SELECT 1 FROM public.contas WHERE usuario=$1',[usuario]);if(!c.rowCount)return res.status(404).json({erro:'Cliente não encontrado.'});const x=await q('INSERT INTO public.vitrine_clientes(usuario) VALUES($1) ON CONFLICT(usuario) DO UPDATE SET usuario=EXCLUDED.usuario RETURNING id',[usuario]);cid=x.rows[0].id;}await q('INSERT INTO public.vitrine_notificacoes(cliente_id,tipo,titulo,corpo) VALUES($1,$2,$3,$4)',[cid,tipo,titulo,corpo]);res.status(201).json({ok:true,mensagem:'Mensagem registrada na central do cliente; nenhum e-mail ou push foi disparado.'})}));
 return router;
};
