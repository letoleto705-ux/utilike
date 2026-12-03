import {bindAliScroll} from './aliexpress-scroll.js';

const el=id=>document.getElementById(id);
const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:String(text??'—')});
const button=(text,handler)=>Object.assign(node('button',text),{type:'button',onclick:handler});
const currency=unit=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:unit});
const brl=currency('BRL'), usd=currency('USD');
const format=(value,unit=brl)=>value==null?'—':unit.format(value);
const jobs=['custos','catalogo'];
const keys={publicados:'Produtos publicados',consultados:'Custos consultados',risco:'Custo acima da venda',
  aumentaram:'Custos aumentaram',diminuiram:'Custos diminuíram',iguais:'Sem alteração de custo',pendentes:'Aguardando aprovação',
  atualizados:'Atualizados',falhas:'Falhas de consulta',indisponiveis:'Indisponíveis'};
const labels={aguardando:'Sem consulta',proposta:'Aguardando aprovação',atualizado:'Atualizado',igual:'Sem alteração',
  rejeitado:'Rejeitado',falha:'Falha na consulta',indisponivel:'Indisponível'};
const filter=el('filtros');
const manual=el('consultar');
const selected=new Set();
const previews=new Map();
let page=1;
let items=[];
let resultCount=0;
let settingsReady=false;
let busy=false;
let pollTimer;

let requestNumber=0;

function message(text){el('mensagem').textContent=text;}
async function api(path,method='GET',body){
  const response=await fetch('/api/admin/aliexpress/reprecificacao'+path,{method,cache:'no-store',
    headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
  const data=await response.json().catch(()=>({}));
  if (!response.ok) {
    const missing=response.status===404 && (!data.erro || /rota/i.test(data.erro));
    if(missing)throw Error('A rota de reprecificação não está registrada no servidor em execução. Reinicie o backend local atualizado.');
    throw Error(data.erro||'Falha ao consultar a Reprecificação AliExpress.');
  }
  return data;
}
function protectedAction(handler){
  return async event=>{
    event?.preventDefault();
    if(busy)return;
    busy=true;
    try{await handler();}
    catch(error){message(error.message);}
    finally{busy=false;}
  };
}
function date(value){return value?new Date(value).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'—';}
function displayMetrics(data){
  el('indicadores').replaceChildren(...Object.entries(keys).map(([key,label])=>{
    const box=document.createElement('div');box.append(node('dt',label),node('dd',data?.[key]??0));return box;
  }));
}
function image(item){
  const wrap=document.createElement('div');wrap.className='produto-reprecificacao';
  try{
    const url=new URL(item.imagem);
    if(url.protocol==='https:'&&!url.username&&!url.password){
      const picture=Object.assign(document.createElement('img'),{src:url.href,alt:'',loading:'lazy',referrerPolicy:'no-referrer'});
      picture.onerror=()=>picture.remove();
      wrap.append(picture);
    }
  }catch{}
  wrap.append(node('strong',item.nome));
  return wrap;
}
function appendCell(row,value){
  const td=document.createElement('td');
  td.append(value instanceof Node?value:node('span',value));
  row.append(td);
}
function updateSelection(){
  el('selecao').textContent=selected.size+' selecionado(s)';
  const qty=manual.elements.quantidade;
  qty.disabled=selected.size>0||manual.elements.todos.checked;
  const count=selected.size||(manual.elements.todos.checked?resultCount:Math.min(resultCount,Number(qty.value)||0));
  el('estimativa').textContent='Até '+count+' chamada(s) de detalhe neste lote. A cota é definida pela AliExpress.';
}
function render(){
  const body=el('lista');body.replaceChildren();
  if(!items.length){
    const tr=document.createElement('tr');appendCell(tr,'Nenhum produto AliExpress publicado neste filtro.');
    tr.firstChild.colSpan=24;body.append(tr);
  }
  for(const item of items){
    const tr=document.createElement('tr');
    const previous=item.evento?.detalhes;
    const proposal=previews.get(item.id_externo);
    const output=proposal?.evento===item.evento?.id ? proposal.data : previous;
    const price=output?.financeiro;
    const check=Object.assign(document.createElement('input'),{type:'checkbox',checked:selected.has(item.id_externo)});
    check.setAttribute('aria-label','Selecionar '+item.nome);
    check.onchange=()=>{if(check.checked)selected.add(item.id_externo);else selected.delete(item.id_externo);updateSelection();};
    const link=node('a','Abrir produto');
    Object.assign(link,{href:'https://www.aliexpress.com/item/'+encodeURIComponent(item.id_externo)+'.html',target:'_blank',rel:'noopener noreferrer'});
    const margin=Object.assign(document.createElement('input'),{type:'number',min:0,max:99999.99,step:.01,value:output?.margem??item.margem??'',disabled:item.status!=='proposta'});
    margin.setAttribute('aria-label','Margem de '+item.nome);
    const approve=button('✓',protectedAction(async()=>{
      if(!margin.reportValidity()||margin.value==='')throw Error('Informe uma margem válida.');
      const input={evento:item.evento.id,margem:margin.value};
      const review=await api('/produtos/'+item.id_externo+'/previsao','POST',input);
      if(!confirm('Republicar '+item.nome+' por '+format(review.financeiro.precoVitrine)+'?'))return;
      await api('/produtos/'+item.id_externo+'/aprovar','POST',{...input,confirmado:true,precoPrevisto:review.financeiro.precoVitrine});
      previews.delete(item.id_externo);
      await loadProducts();message('Proposta publicada.');
    }));
    approve.className='republicar';approve.disabled=item.status!=='proposta';
    approve.setAttribute('aria-label','Republicar '+item.nome);
    margin.onchange=protectedAction(async()=>{
      if(!margin.reportValidity()||margin.value==='')throw Error('Informe uma margem válida.');
      const data=await api('/produtos/'+item.id_externo+'/previsao','POST',{evento:item.evento.id,margem:margin.value});
      previews.set(item.id_externo,{evento:item.evento.id,data});
      render();
    });
    const reject=button('Rejeitar',protectedAction(async()=>{
      await api('/produtos/'+item.id_externo+'/rejeitar','POST',{evento:item.evento.id,margem:margin.value});
      previews.delete(item.id_externo);await loadProducts();message('Proposta rejeitada.');
    }));
    reject.className='rejeitar';reject.disabled=item.status!=='proposta';
    const actions=document.createElement('div');
    actions.append(button('Histórico',protectedAction(()=>history('custos',item.id_externo))),reject,
      button('Dados do catálogo',protectedAction(()=>catalogDetails(item.id_externo))));
    const priceCurrency=output?.moeda??item.moeda;
    const cost=output?.custo??item.custoOriginal;
    const stock=output?.estoque??item.estoque;
    const origin=output?.origem??item.origem;
    const situation=document.createElement('div');situation.append(node('strong',labels[item.status]??item.status));
    if(previous?.erro)situation.append(node('p',previous.erro));
    const cells=[check,image(item),item.produto_id,item.id_externo,item.sku,link,
      (stock??'Estoque não informado')+' · '+(origin??'Origem não informada'),format(output?.frete??item.frete),priceCurrency,
      priceCurrency==='USD'?format(cost,usd):'—',format(output?.custoBRL??item.custoBRL),format(price?.custoBrutoOperacional),
      margin,format(price?.lucroComercialAntesComissoes),format(price?.comissaoDireta),format(price?.comissaoIndireta1),
      format(price?.comissaoIndireta2),format(price?.comissaoExtra),format(price?.lucroRealPrevistoEmpresa),
      format(price?.precoVitrine),format(item.precoAtual),situation,approve,actions];
    cells.forEach(value=>appendCell(tr,value));body.append(tr);
  }
  updateSelection();
  sync();
}
function filterValues(){return Object.fromEntries(new FormData(filter));}
async function loadProducts(){
  const turn=++requestNumber;
  const query=new URLSearchParams({...filterValues(),pagina:String(page)});
  const data=await api('/produtos?'+query);
  if(turn!==requestNumber)return;
  page=data.pagina;items=data.itens;resultCount=data.total;
  const select=filter.elements.categoria;
  const previous=select.value;
  select.replaceChildren(new Option('Todas',''),...data.categorias.map(category=>new Option(category,category)));
  select.value=previous;
  el('pagina').textContent='Página '+page+' de '+data.paginas+' · '+data.total+' produto(s)';
  el('anterior').disabled=page<=1;el('proxima').disabled=page>=data.paginas;
  displayMetrics(data.indicadores);render();
}
function renderAgenda(mode,agenda,run){
  const form=el('agenda-'+mode);
  if(!settingsReady){
    for(const field of ['periodo','horas','horario'])form.elements[field].value=agenda[field];
    form.elements.ativo.checked=agenda.ativo;
    if(mode==='custos')form.elements.republicar.checked=agenda.republicar;
  }
  const status=el('status-'+mode);
  const values={'Monitoramento':agenda.ativo?'Ativo':'Desativado','Próxima execução':date(agenda.proximaEm),
    'Última execução':date(run?.fim??run?.inicio),'Resultado':run?.estado?.replaceAll('_',' '),
    'Processados':run?.processados??0,'Pendentes':Math.max(0,(run?.total??0)-(run?.processados??0)),
    'Falhas':run?.falhas??0,'Última falha':run?.ultimoErro};
  status.replaceChildren(...Object.entries(values).flatMap(([key,value])=>[node('dt',key),node('dd',value)]));
}
async function loadStatus(){
  const data=await api('/status');

  for(const mode of jobs)renderAgenda(mode,data.agendas[mode],data.execucoes[mode]);
  settingsReady=true;
  const run=data.execucoes.custos;
  el('progresso').textContent=run?run.processados+' de '+run.total+' processado(s) · '+(run.falhas||0)+' falha(s)':
    data.integracaoAtiva?'Nenhum lote de custos registrado.':'A consulta ao catálogo local está disponível. A conexão externa está desativada.';
  return jobs.some(mode=>data.execucoes[mode]?.estado==='executando');
}
function poll(remaining=3){
  clearTimeout(pollTimer);
  pollTimer=setTimeout(async()=>{
    try{const running=await loadStatus();await loadProducts();if(running||remaining>0)poll(remaining-1);}
    catch(error){message(error.message);}
  },1250);
}
async function run(mode,body){
  const result=await api('/lotes/'+mode,'POST',body);
  message(result.iniciado?'Lote iniciado para '+result.total+' produto(s).':'Nenhum produto elegível neste filtro.');
  if(result.iniciado)poll();
}
async function history(mode,id){
  const data=await api('/historico?'+new URLSearchParams({modo:mode,...(id?{id}:{})}));
  el('historico-titulo').textContent=mode==='catalogo'?'Histórico do catálogo':'Histórico de custos';
  el('eventos').replaceChildren(...data.itens.map(item=>{
    const details=item.detalhes??{};
    return node('li',[date(item.criado_em),item.id_externo,item.acao.replaceAll('_',' '),details.erro,
      details.financeiro?.precoVitrine==null?null:format(details.financeiro.precoVitrine)].filter(Boolean).join(' · '));
  }));
  if(!data.itens.length)el('eventos').append(node('li','Nenhum evento registrado.'));
  el('historico').showModal();
}
async function catalogDetails(id){
  const data=await api('/produtos/'+id+'/catalogo');
  el('historico-titulo').textContent='Dados do catálogo · '+id;
  const line=document.createElement('li');
  line.append(node('pre',JSON.stringify(data,null,2)));
  el('eventos').replaceChildren(line);el('historico').showModal();
}
for(const mode of jobs){
  const form=el('agenda-'+mode);
  form.onsubmit=protectedAction(async()=>{
    const fields=form.elements;
    await api('/agenda/'+mode,'PUT',{ativo:fields.ativo.checked,horas:fields.horas.value,periodo:fields.periodo.value,
      horario:fields.horario.value,republicar:fields.republicar?.checked===true});
    settingsReady=false;
    const running=await loadStatus();if(running)poll();
    message('Agendamento '+(fields.ativo.checked?'ativado.':'desativado.'));
  });
  el('historico-'+mode).onclick=protectedAction(()=>history(mode));
}
filter.onsubmit=protectedAction(async()=>{page=1;selected.clear();await loadProducts();});
for(const name of ['modo','categoria','situacao'])filter.elements[name].onchange=()=>filter.requestSubmit();
el('atualizar').onclick=protectedAction(async()=>{await loadStatus();await loadProducts();});
el('anterior').onclick=protectedAction(async()=>{--page;await loadProducts();});
el('proxima').onclick=protectedAction(async()=>{++page;await loadProducts();});
el('selecionar').onclick=()=>{items.forEach(item=>selected.add(item.id_externo));render();};
el('limpar').onclick=()=>{selected.clear();render();};
manual.elements.todos.onchange=updateSelection;
manual.elements.quantidade.oninput=updateSelection;
manual.onsubmit=protectedAction(()=>run('custos',selected.size?{ids:[...selected]}:{...filterValues(),todos:manual.elements.todos.checked,
  quantidade:manual.elements.quantidade.value}));
el('atualizar-catalogo').onclick=protectedAction(()=>run('catalogo',selected.size?{ids:[...selected]}:{...filterValues(),todos:true}));
const sync=bindAliScroll({viewport:el('tabela-area'),slider:el('barra'),dock:el('dock'),left:el('esquerda'),right:el('direita')});
displayMetrics();
Promise.all([loadProducts(),loadStatus()]).then(([,running])=>{if(running)poll();}).catch(error=>message(error.message));
