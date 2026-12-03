import {bindAliScroll} from './aliexpress-scroll.js';

const el = id => document.getElementById(id);
const node = (tag, value) => Object.assign(document.createElement(tag), {textContent: String(value ?? '—')});
const button = (text, handler) => Object.assign(node('button', text), {type:'button', onclick:handler});
const form = el('fi-form');
const results = el('fi-linhas');
const dialog = el('fi-detalhes');
const selectedCategories = new Set();
const categories = new Map();
let activeCategories = [];
let rows = [];
let page = 1;
let failures = 0;
let searched = false;
let busy = false;
let more = false;
let lastFilter;
const brl = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const usd = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'USD'});
const format = (number, formatter = brl) => number == null ? '—' : formatter.format(number);
const notice = value => { el('fi-mensagem').textContent = value; };
const query = input => new URLSearchParams(Object.entries(input).filter(([,value]) => value !== '' && value != null));
async function api(path, body) {
  const response = await fetch('/api/admin/aliexpress' + path, {
    method:body === undefined ? 'GET' : 'POST', cache:'no-store',
    headers: {'Content-Type':'application/json'}, body:JSON.stringify(body)
  });
  const json = await response.json();
  if (!response.ok) throw Object.assign(Error(json.erro || 'Falha na comunicação.'), {status: response.status});
  return json;
}
function technical(data) { el('dados').textContent = JSON.stringify(data,null,2); }
function safeURL(value) {
  try {
    const url = new URL(String(value).replace(/^\/\//,'https://'));
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch {}
  return null;
}
function image(url) {
  const src = safeURL(url);
  if (!src) return '—';
  const img = Object.assign(document.createElement('img'), {src, alt:'Imagem do fornecedor', loading:'lazy', referrerPolicy:'no-referrer'});
  img.onerror = () => img.replaceWith(node('span','Imagem indisponível'));
  return img;
}
function action(fn) {
  return async event => {
    event?.preventDefault();
    if (busy) return;
    busy = true;
    try { await fn(event); }
    catch (error) { ++failures; notice(error.message); }
    finally { busy = false; indicators(); }
  };
}
function categoryTree(raw) {
  categories.clear();
  const pending = [{item:raw,parent:null}];
  while (pending.length) {
    const {item,parent} = pending.pop();
    if (!item || typeof item !== 'object') continue;
    if (Array.isArray(item)) {
      for (let i=item.length-1;i>=0;i--) pending.push({item:item[i],parent});
      continue;
    }
    const id = String(item.category_id ?? item.categoryId ?? item.id ?? '');
    const name = item.category_name ?? item.categoryName ?? item.name;
    let base = parent;
    if (/^\d{1,32}$/.test(id) && typeof name === 'string' && name.trim()) {
      const parentId = String(item.parent_category_id ?? item.parentCategoryId ?? item.parent_id ?? item.parentId ?? parent ?? '');
      categories.set(id,{id,name,parent:parentId === id ? '' : parentId});
      base = id;
    }
    for (const child of Object.values(item).reverse()) {
      if (child && typeof child === 'object') pending.push({item:child,parent:base});
    }
  }
  const children = new Map();
  for (const category of categories.values()) {
    const parent = categories.has(category.parent) ? category.parent : '';
    if (!children.has(parent)) children.set(parent,[]);
    children.get(parent).push(category);
  }
  const rendered = new Set();
  function tree(id) {
    if (rendered.has(id)) return document.createDocumentFragment();
    rendered.add(id);
    const category = categories.get(id);
    const label = node('label',category.name);
    label.className='confirmar';
    const check=Object.assign(document.createElement('input'),{type:'checkbox',checked:selectedCategories.has(id)});
    check.onchange = () => { if (check.checked) selectedCategories.add(id); else selectedCategories.delete(id); };
    label.prepend(check);
    const descendants = children.get(id);
    if (!descendants?.length) return label;
    const branch=document.createElement('details');
    const list=document.createElement('div');
    list.append(label,...descendants.map(child => tree(child.id)));
    branch.append(node('summary',category.name), list);
    return branch;
  }
  const roots=children.get('') || [];
  el('fi-arvore').replaceChildren(...roots.map(category => tree(category.id)));
  if (!roots.length) el('fi-arvore').textContent='A resposta não apresentou uma hierarquia de categorias utilizável.';
  function selector(parent, depth) {
    const options = children.get(parent);
    if (!options?.length) return;
    const label = node('label', depth ? 'Subcategoria · nível ' + (depth+1) : 'Grupo principal');
    const select=document.createElement('select');
    select.append(new Option('Selecione uma categoria',''),...options.map(item=>new Option(item.name,item.id)));
    select.onchange=()=>{
      while (label.nextElementSibling) label.nextElementSibling.remove();
      if (select.value && ![...el('fi-caminho').querySelectorAll('select')].slice(0,-1).some(p=>p.value===select.value)) selector(select.value,depth+1);
    };
    label.append(select);el('fi-caminho').append(label);
  }
  el('fi-caminho').replaceChildren();
  selector('',0);
}
function showCategories() {
  el('fi-categorias-ativas').textContent = activeCategories.length
    ? activeCategories.map(id=>categories.get(id)?.name ?? id).join(' · ') : 'Todas as categorias';
}
el('fi-categorias').onclick=action(async()=>{const data=await api('/categorias');technical(data);categoryTree(data);});
el('fi-atualizar').onclick=action(async()=>{const data=await api('/categorias?atualizar=true');technical(data);categoryTree(data);});
el('fi-usar').onclick=()=>{
  const path=[...el('fi-caminho').querySelectorAll('select')].map(x=>x.value).filter(Boolean);
  activeCategories=[...new Set([...selectedCategories,...path.slice(-1)])];
  showCategories();
};
el('fi-limpar-categorias').onclick=()=>{
  selectedCategories.clear();activeCategories=[];
  el('fi-arvore').querySelectorAll('input').forEach(input=>{input.checked=false;});
  const path=[...el('fi-caminho').querySelectorAll('select')];
  if(path.length){path[0].value='';path[0].onchange();}
  showCategories();
};

function indicators() {
  const values = {
    'Produtos encontrados': rows.length, 'Aprovados nesta consulta':rows.filter(row=>row.approved).length,
    'Rejeitados nesta consulta':rows.filter(row=>row.rejected).length,'Selecionados':rows.filter(row=>row.selected).length,
    'Processados':rows.filter(row=>row.source||row.rejected).length,
    'Importados / atualizados':rows.filter(row=>row.approved).length,
    'Aguardando tradução':rows.filter(row=>row.translationPending).length,
    'Aguardando Robô Copy':rows.filter(row=>row.copy==='processando').length,
    'Publicados':rows.filter(row=>row.registered?.produto_id).length,'Falhas':failures
  };
  el('fi-indicadores').replaceChildren(...Object.entries(values).map(([key,value])=>{
    const box=document.createElement('div');box.append(node('dt',key),node('dd',value));return box;
  }));
}
function available(row) {
  const stocks = row.skus.map(sku => sku.sku_available_stock ?? sku.ipm_sku_stock).filter(x=>x!=null&&Number.isFinite(Number(x)));
  return stocks.length ? stocks.some(x=>Number(x)>0) : row.disponivel;
}
function selectedCategoryIds() {
  const accepted=new Set(activeCategories);
  for(const item of categories.values()){
    const visited=new Set([item.id]);
    let parent=item.parent;
    while(parent && !visited.has(parent)){
      if(activeCategories.includes(parent)){ accepted.add(item.id); break; }
      visited.add(parent);
      parent=categories.get(parent)?.parent;
    }
  }
  return accepted;
}
function matches(row) {
  if (!lastFilter) return true;
  const {origem,disponibilidade,moeda,min,max,teto}=lastFilter;
  if (lastFilter.categories.size && !row.categorias?.some(id=>lastFilter.categories.has(id))) return false;
  if (origem && row.origem !== origem) return false;
  const availability=available(row);
  if (disponibilidade==='disponivel' && availability!==true || disponibilidade==='informada' && typeof availability!=='boolean') return false;
  const draft=row.preview?.product ?? row.registered?.revisao?.product ?? row.registered?.publicado;
  if (moeda && draft?.moedaFornecedor!==moeda) return false;
  if (min && !(draft?.custoOriginalFornecedor>=Number(min))) return false;
  if (max && !(draft?.custoOriginalFornecedor<=Number(max))) return false;
  return !teto || (row.preview?.price?.precoVitrine ?? row.registered?.revisao?.price?.precoVitrine) <= Number(teto);
}
function eligible(row) {
  return !!row.preview && !row.approved && !row.rejected && !row.registered?.produto_id && matches(row);
}
function appendCell(tr, value) {
  const cell=document.createElement('td');
  cell.append(value instanceof Node ? value : node('span',value));
  tr.append(cell);
}
function render() {
  const visible=rows.filter(row => !row.source && !row.registered ? true : matches(row));
  const pages=Math.max(1,Math.ceil(visible.length/25));
  page=Math.min(page,pages);
  el('fi-pagina').textContent='Página '+page+' de '+pages+' · '+visible.length+' em análise';
  el('fi-anterior').disabled=page<=1;
  el('fi-proxima').disabled=page>=pages && !more;
  results.replaceChildren();
  for (const row of visible.slice((page-1)*25,page*25)) {
    const tr=document.createElement('tr');
    const draft=row.preview?.product ?? row.registered?.revisao?.product ?? row.registered?.publicado;
    const price=row.preview?.price ?? row.registered?.revisao?.price;
    const check=Object.assign(document.createElement('input'),{type:'checkbox',checked:row.selected,disabled:!eligible(row)});
    check.setAttribute('aria-label','Selecionar '+row.nome);
    check.onchange=()=>{row.selected=check.checked;indicators();};
    const link=node('a','Abrir produto');
    link.href='https://www.aliexpress.com/item/'+encodeURIComponent(row.id)+'.html';link.target='_blank';link.rel='noopener noreferrer';
    const margin=Object.assign(document.createElement('input'),{type:'number',min:0,max:99999.99,step:0.01,
      value:row.input?.margem ?? draft?.margemMarkup ?? '', disabled:!!row.registered?.produto_id || row.approved});
    margin.setAttribute('aria-label','Margem individual de '+row.nome);
    margin.onchange=action(async()=>{
      row.margin=margin.value;
      if (row.input) await preview(row,{...row.input,margem:margin.value});
      else await details(row);
    });
    const approve=button('✓',action(async()=>{await approveRow(row);render();notice('Produto aprovado para revisão.');}));
    approve.className='fi-approve';approve.disabled=!eligible(row);approve.setAttribute('aria-label','Aprovar '+row.nome);
    const reject=button('✕',()=>{row.rejected=!row.rejected;row.selected=false;render();});
    reject.className='fi-reject';reject.disabled=row.approved||!!row.registered?.produto_id;
    reject.setAttribute('aria-label',(row.rejected?'Reabrir ':'Rejeitar ')+row.nome);
    const controls=document.createElement('div');
    controls.append(button('Detalhes e revisão',action(()=>details(row))));
    if (row.registered?.produto_id) controls.append(button('Robô Copy',action(async()=>{await enqueue(row);render();})));
    const stock=available(row);
    const availability=row.skus.map(sku=>sku.sku_available_stock ?? sku.ipm_sku_stock).filter(x=>x!=null&&Number.isFinite(Number(x)));
    let state='Consulte os detalhes';
    if (row.rejected) state='Rejeitado nesta consulta';
    else if (row.registered?.produto_id) state='Publicado';
    else if (row.approved) state='Aprovado para revisão';
    else if (row.preview) state='Prévia calculada';
    else if (row.source) state='Aguardando conferência';
    else if (lastFilter?.categories.size && !row.categorias?.length) state='Categoria a confirmar nos detalhes';
    const sku=row.skus.map(x=>x.sku_id ?? x.id).filter(Boolean).join(' · ');
    const country=row.origem ? new Intl.DisplayNames(['pt-BR'],{type:'region',fallback:'code'}).of(row.origem) : 'Não informada';
    for (const value of [check,image(draft?.imagem ?? row.imagem),row.nome,row.id,row.registered?.produto_id ?? 'Pendente',sku || null,link,
      [row.categoria,row.subcategoria].filter(Boolean).join(' › ') || null,country,
      stock===true?'Disponível'+(availability.length?' · SKUs: '+availability.join(' / '):''):stock===false?'Indisponível':'Não informado',
      draft?.moedaFornecedor,draft?.moedaFornecedor==='USD'?format(draft.custoOriginalFornecedor,usd):'—',
      draft?.moedaFornecedor && draft.moedaFornecedor!=='USD'?format(draft.custoOriginalFornecedor):'—',
      format(draft?.custoFornecedor),format(price?.custoBrutoOperacional),margin,format(price?.lucroComercialAntesComissoes),
      format(price?.comissaoDireta),format(price?.comissaoIndireta1),format(price?.comissaoIndireta2),
      format(price?.comissaoExtra),format(price?.lucroRealPrevistoEmpresa),format(row.registered?.publicado?.precoPor),
      format(price?.precoVitrine),state,approve,reject,controls]) appendCell(tr,value);
    results.append(tr);
  }
  if (!results.children.length) {
    const tr=document.createElement('tr');appendCell(tr,searched?'Nenhum produto corresponde à análise desta página.':'Consulte produtos para iniciar a análise.');
    tr.firstChild.colSpan=28;results.append(tr);
  }
  indicators();sync();
}
function refreshOrigins() {
  const select=form.elements.origem;
  for (const country of new Set(rows.map(row=>row.origem).filter(Boolean))) {
    if (![...select.options].some(option=>option.value===country)) {
      const name = new Intl.DisplayNames(['pt-BR'],{type:'region',fallback:'code'}).of(country);
      select.append(new Option(name,country));
    }
  }
}
async function search(filters, append=false) {
  if (!filters.termo.trim()) throw Error('A pesquisa disponível requer palavra-chave. A API ainda não confirmou busca somente por categoria.');
  if (filters.min && filters.max && Number(filters.min)>Number(filters.max)) throw Error('O custo mínimo precisa ser menor ou igual ao máximo.');
  const categoryIds=filters.categories??selectedCategoryIds();
  const {itens, recebidos, totalInformado, tamanhoRetornado}=await api('/pesquisa?'+query({
    termo:filters.termo,quantidade:filters.quantidade,pagina:filters.pagina,
    categorias:categoryIds.size<=100?[...categoryIds].join(','):'',destino:filters.destino
  }));
  technical({pagina:filters.pagina,totalInformado,itens});
  const persisted=new Map();
  for(let offset=0;offset<itens.length;offset+=50){
    const ids=itens.slice(offset,offset+50).map(item=>item.id).join(',');
    const registrations=await api('/curadoria/registrados?'+query({ids}));
    for(const item of registrations.itens) persisted.set(item.id_externo,item);
  }
  if(!append){rows=[];page=1;failures=0;}
  const seen=new Set(rows.map(row=>row.id));
  for (const item of itens) if (!seen.has(item.id)) {
    seen.add(item.id);
    const registered=persisted.get(item.id);
    rows.push({...item,skus:[],destino:filters.destino.toUpperCase(),registered,copy:registered?.copy,
      translationPending:registered?.revisao?.traducaoPendente});
  }
  searched=true;lastFilter={...filters,categories:categoryIds};
  const actualPageSize=tamanhoRetornado||Number(filters.quantidade);
  more=recebidos>=actualPageSize&&(!totalInformado||Number(filters.pagina)*actualPageSize<Number(totalInformado));
  refreshOrigins();render();
  notice(itens.length ? 'Confira custo recorrente, origem e disponibilidade nos detalhes. Os filtros comerciais só habilitam a aprovação com dados confirmados.'
    : recebidos ? 'A página da API não informou produtos nas categorias selecionadas.' : 'A AliExpress não retornou produtos nesta página.');
}
form.onsubmit=action(()=>search(Object.fromEntries(new FormData(form))));
form.onreset=()=>{
  el('fi-limpar-categorias').click();rows=[];more=false;searched=false;lastFilter=null;page=1;failures=0;notice('');render();
};
el('fi-anterior').onclick=()=>{--page;render();};
el('fi-proxima').onclick=action(async()=>{
  const pages=Math.ceil(rows.filter(row=>!row.source&&!row.registered||matches(row)).length/25);
  if (page<pages) {++page;render();return;}
  if (more) {
    const next=String(Number(lastFilter.pagina)+1);
    await search({...lastFilter,pagina:next},true);
    if (rows.length>pages*25) ++page;
    form.elements.pagina.value=next;render();
  }
});

async function details(row) {
  if (!row.source || Date.now()-row.loadedAt>25*60*1000) {
    row.source=await api('/produto?'+query({id:row.id,destino:row.destino,curadoria:'true'}));
    row.loadedAt=Date.now();
  }
  const raw=row.source.data;
  const base=raw.ae_item_base_info_dto ?? {};
  const category=String(base.category_id??'');
  if (/^\d{1,32}$/.test(category)) {
    row.categorias=[...new Set([...(row.categorias??[]),category])];
    if(!row.categoria) row.categoria=categories.get(category)?.name;
  }
  const multimedia=raw.ae_multimedia_info_dto ?? {};
  const skus=raw.ae_item_sku_info_dtos?.ae_item_sku_info_d_t_o ?? raw.ae_item_sku_info_dtos;
  row.skus=Array.isArray(skus)?skus:[];
  const sourceCountry=raw.logistics_info_dto?.ship_from_country;
  if (/^[A-Z]{2}$/.test(sourceCountry)) row.origem=sourceCountry;
  const photos=String(multimedia.image_urls??'').split(';').map(safeURL).filter(Boolean);
  row.imagem=photos[0]??row.imagem;
  const suppliedVideos=multimedia.ae_video_dtos?.ae_video_d_t_o ?? multimedia.ae_video_dtos;
  const links=Array.isArray(suppliedVideos)?suppliedVideos.flatMap((video)=>{
    const url=safeURL(video.video_url ?? video.media_url);
    if(video.media_status!=='approved'||!url)return [];
    const link=node('a','Abrir vídeo aprovado pelo fornecedor');
    Object.assign(link,{href:url,target:'_blank',rel:'noopener noreferrer'});
    return [link];
  }):[];
  el('fi-midia').replaceChildren(...[...new Set(photos)].map(image),...links);
  const info=raw.logistics_info_dto??{};
  const packaging=raw.package_info_dto??{};
  const attributes=raw.ae_item_properties?.ae_item_property??raw.ae_item_properties;
  const rowsOfDetails=[
    ['Loja do fornecedor',raw.ae_store_info?.store_name],
    ['Origem informada',row.origem],
    ['Destino consultado',row.destino],
    ['Prazo informado pela API',info.delivery_time!=null?String(info.delivery_time)+' dias':null],
    ['Peso bruto informado',packaging.gross_weight],
    ['Comprimento da embalagem',packaging.package_length],
    ['Largura da embalagem',packaging.package_width],
    ['Altura da embalagem',packaging.package_height],
    ...(Array.isArray(attributes)?attributes.map(item=>[item.attr_name,item.attr_value]).filter(([key,value])=>key&&value):[])
  ];
  el('fi-ficha').replaceChildren(...rowsOfDetails.flatMap(([key,value])=>[node('dt',key),node('dd',value)]));
  const template=document.createElement('template');
  template.innerHTML=String(base.detail??'');
  template.content.querySelectorAll('script,style,iframe,object').forEach(element=>element.remove());
  el('fi-descricao').textContent=template.content.textContent.trim()||'Descrição não informada.';
  el('fi-raw').textContent=JSON.stringify(raw,null,2);
  el('fi-produto').textContent=base.subject??row.nome;
  const editor=el('revisar').cloneNode(true);
  editor.removeAttribute('id');editor.reset();
  const fields=editor.elements;
  fields.nome.value=base.subject??row.nome??'';
  const options=row.skus.map(sku=>{
    const id=sku.sku_id??sku.id;
    const properties=sku.ae_sku_property_dtos?.ae_sku_property_d_t_o??sku.ae_sku_property_dtos;
    const labels=Array.isArray(properties)?properties.map(prop=>prop.property_value_definition_name??prop.sku_property_value).filter(Boolean):[];
    return id==null?null:new Option([id,...labels].join(' · '),id);
  }).filter(Boolean);
  fields.sku.replaceChildren(...options);
  const draft=row.registered?.publicado??row.registered?.revisao?.product;
  fields.categoria.value=draft?.categoria??'';
  fields.margem.value=row.margin??draft?.margemMarkup??'';
  fields.custo.value=draft?.custoOriginalFornecedor??'';
  fields.moeda.value=draft?.moedaFornecedor??'BRL';
  fields.frete.value=draft?.freteEstimado??'';
  fields.estoque.value=draft?.estoque??'';
  if(draft?.sku) fields.sku.value=draft.sku;
  for (const [key,value] of Object.entries(row.input??{})) if(fields[key] && key!=='confirmado') fields[key].value=value;
  fields.confirmado.checked=!!row.input?.confirmado;
  editor.querySelector('#traducao-conferida')?.remove();
  const translation=node('label','Marcar para revisão do texto em português');
  translation.className='confirmar';
  translation.prepend(Object.assign(document.createElement('input'),{type:'checkbox',name:'traducaoPendente',checked:row.input?.traducaoPendente==='on'}));
  editor.querySelector('[type="submit"]').before(translation);
  editor.querySelector('[type="submit"]').textContent='Calcular prévia financeira';
  const status=node('p','');
  status.setAttribute('role','status');
  const variantStatus=node('p','');
  function updateVariant() {
    const sku=row.skus.find(s=>String(s.sku_id??s.id)===fields.sku.value);
    const price=sku?.sku_price;
    const stock=sku?.sku_available_stock??sku?.ipm_sku_stock;
    variantStatus.textContent=[price!=null?'Preço informado pela API: '+price+' '+(sku.currency_code??''):'Preço do SKU não informado',
      stock!=null?'Estoque informado: '+stock:'Estoque não informado'].join(' · ');
  }
  fields.sku.onchange=updateVariant;updateVariant();
  editor.prepend(variantStatus);
  editor.onsubmit=async event=>{
    event.preventDefault();
    const submit=event.submitter??editor.querySelector('[type="submit"]');submit.disabled=true;status.textContent='Calculando…';
    try {
      const input=Object.fromEntries(new FormData(editor));
      await preview(row,{...input,confirmado:fields.confirmado.checked});
      dialog.close();
    } catch(error){++failures;status.textContent=error.message;indicators();}
    finally{submit.disabled=false;}
  };
  el('fi-revisao-form').replaceChildren(...(row.registered?.produto_id||row.approved ? [] : [editor,status]));
  refreshOrigins();render();dialog.showModal();
}
async function preview(row,input) {
  row.preview=null;row.selected=false;row.input=input;row.margin=input.margem;
  try { row.preview=await api('/curadoria/'+row.id+'/previsao',{...input,ticket:row.source.ticket}); }
  finally {render();}
  notice(matches(row)?'Prévia calculada. Confira a linha antes de aprovar.':'Prévia calculada. O produto ficou fora dos filtros comerciais.');
}
async function approveRow(row) {
  if(!eligible(row)) throw Error('Calcule uma prévia válida antes de aprovar.');
  row.registered=await api('/curadoria/'+row.id+'/aprovar',{...row.input,ticket:row.source.ticket});
  row.approved=true;row.selected=false;row.translationPending=row.input.traducaoPendente==='on';
  el('listar').click();
}
async function enqueue(row) {
  const status=await api('/importados/'+row.id+'/robo-copy',{});
  row.copy=status.status;
  notice('Robô Copy: '+status.status);
}
el('fi-todos').onclick=()=>{rows.filter(eligible).forEach(row=>{row.selected=true;});render();};
el('fi-limpar').onclick=()=>{rows.forEach(row=>{row.selected=false;});render();};
el('fi-aprovar-selecao').onclick=action(async()=>{
  const batch=rows.filter(row=>row.selected&&eligible(row));
  if(!batch.length) throw Error('Selecione produtos com prévia válida.');
  let approved=0;
  const errors=[];
  for(const row of batch){
    try { await approveRow(row);++approved; }
    catch(error){++failures;errors.push(row.id+' · '+error.message);}
  }
  render();notice(approved+' produto(s) aprovado(s) para revisão. '+errors.join(' | '));
});
el('fi-copy').onclick=action(async()=>{
  const products=rows.filter(row=>row.registered?.produto_id);
  if(!products.length) throw Error('A fila atual do Robô Copy requer a página de um produto publicado. Use o botão após a publicação.');
  for(const row of products) await enqueue(row);
  render();
});
el('fi-tradutor').onclick=()=>notice('O tradutor integrado à Central Cronjob usa a fila CJ. Para AliExpress, solicite PT na API ou revise o texto em português antes de publicar.');
el('fi-fechar').onclick=()=>dialog.close();
const sync=bindAliScroll({viewport:el('fi-rolagem'),slider:el('fi-barra'),dock:el('fi-dock'),
  left:el('fi-esquerda'),right:el('fi-direita'),enabled:()=>searched});
render();