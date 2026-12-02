'use strict';

(() => {
 const ZONE='America/Recife';
 const $=id=>document.getElementById(id);
 const nav=$('financeNav'),content=$('financeContent'),filters=$('financeFilters');
 const areas={
  visao:'Visão geral',metas:'Gestão de metas',historico:'Histórico de vendas',fluxo:'Fluxo de caixa',
  despesas:'Custos e despesas',afiliados:'Afiliados',acessos:'Clientes e acessos',cupons:'Fretes e cupons',
  produtos:'Desempenho de produtos',fornecedores:'Fornecedores',relatorios:'Relatórios',config:'Configurações'
 };
 const names={
  pedidos:'Pedidos registrados',pedidosPendentes:'Pedidos aguardando pagamento',pedidosCancelados:'Pedidos cancelados',
  pedidosReembolsados:'Pedidos reembolsados',pedidosPagos:'Pedidos pagos',produtosVendidos:'Produtos vendidos',
  faturamento:'Faturamento bruto de produtos',receitaDosPedidos:'Valor contratado após descontos',
  compradores:'Compradores',ticketMedio:'Ticket médio bruto',despesas:'Despesas administrativas por competência',custoPrevisto:'Custo de aquisição previsto',
  recebido:'Efetivamente recebido',custoAquisicao:'Custo de aquisição',custoLogistico:'Custo logístico',
  taxas:'Taxas financeiras',tributos:'Tributos',lucro:'Lucro ou prejuízo gerencial',contribuicao:'Margem de contribuição',
  novosClientes:'Novos clientes',novosAfiliados:'Novos afiliados',comissoes:'Comissões constituídas',
  comissaoPagaRegistrada:'Comissões com baixa registrada',clientesCadastrados:'Total de clientes cadastrados',
  descontosCupons:'Descontos registrados em cupons utilizados',visualizacoes:'Visualizações',
  visualizacoesProduto:'Visualizações de produto',sessoes:'Sessões iniciadas identificáveis',
  visitantes:'Navegadores únicos estimados',recorrentes:'Navegadores recorrentes estimados',
  autenticados:'Navegadores com acesso autenticado',anonimos:'Navegadores anônimos identificáveis',
  checkouts:'Acessos ao checkout',adicoesSacola:'Adições à sacola',adicoesCarrinho:'Adições ao carrinho',
  conversao:'Conversão de visitantes em compradores',periodo:'Período',realizado:'Realizado',
  atingimento:'Atingimento (%)',restante:'Restante',excedente:'Excedente',diasRestantes:'Dias restantes',
  mediaNecessaria:'Média diária necessária',valor_centavos:'Valor na moeda original',brl_centavos:'Valor em reais',
  despesasPagasRegistradas:'Despesas com baixa registrada',despesasPendentesComVencimento:'Despesas pendentes com vencimento no período',
  contasAVencerNoIntervalo:'Obrigações pendentes com vencimento no período',entradasRecebidas:'Entradas conciliadas',
  contasAReceber:'Contas a receber conciliadas',saldoBancario:'Saldo bancário',saldoProjetado:'Saldo projetado'
 };
 const currency=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
 const cash=new Set(['faturamento','receitaDosPedidos','ticketMedio','despesas','recebido','custoAquisicao','custoLogistico','taxas','tributos','lucro','contribuicao','comissoes','comissao','descontosCupons','desconto','despesasPagasRegistradas','despesasPendentesComVencimento','entradasRecebidas','contasAReceber','saldoBancario','saldoProjetado','comissaoPagaRegistrada','descontoMedio','orcamentoAutorizado','faturamentoAtual','faturamentoAnterior','ticketPorComprador','custoPrevisto']);
 const dateFormat=new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'});
 let area='visao',page=1,group='mes',reportArea='visao',generation=0, editing=null;
 function el(tag,value,cls){
  const node=document.createElement(tag);
  if(value!==undefined)node.textContent=value;
  if(cls)node.className=cls;
  return node;
 }
 function makeButton(title,handler,klass='btn btn-soft'){
  const button=el('button',title,klass);button.type='button';button.onclick=handler;return button;
 }
 function message(text,bad=false){const status=$('financeStatus');status.textContent=text;status.classList.toggle('error',bad);}
 async function api(path,options){
  const response=await fetch('/api/financeiro/'+path,{...options,headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'same-origin'});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(data.erro||'Falha de comunicação com a Central Financeira.');
  return data;
 }
 const mutation=(path,method,body)=>api(path,{method,body:JSON.stringify(body)});
 const selectedPeriod=()=>Object.fromEntries(new FormData(filters));
 function query(){
  return new URLSearchParams({...selectedPeriod(),pagina:String(page),grupo:group,comparar:'1'});
 }
 function fillPreset(){
  const value=$('financePreset').value;
  if(value==='custom')return;
  const date=new Date(dateFormat.format(new Date())+'T00:00:00Z');
  const start=new Date(date),end=new Date(date);
  const endPreviousMonth=()=>{end.setUTCDate(0);start.setUTCDate(1);start.setUTCMonth(start.getUTCMonth()-1);};
  if(value==='ontem'){start.setUTCDate(start.getUTCDate()-1);end.setUTCDate(end.getUTCDate()-1);}
  if(value==='semana')start.setUTCDate(start.getUTCDate()-((start.getUTCDay()+6)%7));
  if(['7','30'].includes(value))start.setUTCDate(start.getUTCDate()-Number(value)+1);
  if(value==='mes')start.setUTCDate(1);
  if(value==='anterior')endPreviousMonth();
  if(value==='ano')start.setUTCMonth(0,1);
  if(value==='anoAnterior'){start.setUTCFullYear(date.getUTCFullYear()-1,0,1);end.setUTCFullYear(date.getUTCFullYear()-1,11,31);}
  filters.elements.inicio.value=start.toISOString().slice(0,10);
  filters.elements.fim.value=end.toISOString().slice(0,10);
 }
 function label(key){return names[key]||key.replaceAll('_',' ');}
 function format(key,value){
  if(value===null||value===undefined)return 'Dados indisponíveis';
  if(cash.has(key))return currency.format(Number(value));
  if(['atingimento','conversao'].includes(key))return Number(value).toLocaleString('pt-BR')+'%';
  if(key==='crescimentoPercentual')return Number(value).toLocaleString('pt-BR')+'%';
  if(key==='valor_centavos'||key==='brl_centavos')return (Number(value)/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
  if(typeof value==='number')return value.toLocaleString('pt-BR');
  return String(value);
 }
 function table(data,keys=Object.keys(data[0]||{}),actions){
  if(!data.length)return el('p','Nenhum registro no período.','note');
  const wrap=el('div',undefined,'finance-table');wrap.tabIndex=0;
  const node=el('table'),head=el('thead'),body=el('tbody'),titles=el('tr');
  for(const key of keys){const th=el('th',label(key));th.scope='col';titles.append(th);}
  if(actions)titles.append(el('th','Ações'));
  head.append(titles);
  for(const entry of data){
   const row=el('tr');
   for(const key of keys)row.append(el('td',format(key,entry[key])));
   if(actions){const td=el('td');td.append(actions(entry));row.append(td);}
   body.append(row);
  }
  node.append(head,body);wrap.append(node);return wrap;
 }
 function metrics(summary){
  const group=el('dl',undefined,'finance-metrics');
  for(const [key,value] of Object.entries(summary||{})){
   const card=el('div',undefined,'section-card');
   card.append(el('dt',label(key)),el('dd',format(key,value)));
   group.append(card);
  }
  return group;
 }
 function chart(rows,value,category,title){
  content.append(el('h3',title));
  const points=rows.filter(row=>row[value]!=null);
  if(!points.some(row=>Number(row[value])!==0)){content.append(el('p','Sem histórico para desenhar o gráfico.','note'));return}
  const peak=Math.max(1,...points.map(row=>Math.abs(Number(row[value]))));
  const list=el('ul',undefined,'finance-chart');
  for(const row of points){
   const point=el('li'),details=el('details'),summary=el('summary',row[category]+' · '+format(value,row[value]));
   const bar=el('span',undefined,'finance-bar');
   bar.style.width=Math.abs(Number(row[value]))/peak*100+'%';
   bar.setAttribute('aria-hidden','true');
   details.append(summary,el('p',label(value)+': '+format(value,row[value])));point.append(details,bar);list.append(point);
  }
  content.append(list);
 }
 function formField(form,title,name,type='text',choices){
  const label=el('label',title),control=el(choices?'select':'input');
  control.name=name;
  if(choices)for(const [value,option] of Object.entries(choices)){const node=el('option',option);node.value=value;control.append(node);}
  else control.type=type;
  label.append(control);form.append(label);return control;
 }
 function setupForm(view){
  const goal=view==='metas';
  const form=el('form',undefined,'finance-form');
  const indicator={faturamento:'Faturamento',lucro:'Lucro',pedidosPagos:'Pedidos pagos',produtosVendidos:'Produtos vendidos',novosClientes:'Novos clientes',novosAfiliados:'Novos afiliados',conversao:'Conversão (%)'};
  const field=(title,key,...opts)=>formField(form,title,key,...opts);
  if(goal){
   field('Nome','nome').required=true;field('Indicador','indicador','',indicator);
   field('Valor da meta','valor').inputMode='decimal';
   field('Início','inicio','date').required=true;field('Fim','fim','date').required=true;
   field('Periodicidade','periodicidade','',{mensal:'Mensal',diaria:'Diária',semanal:'Semanal',trimestral:'Trimestral',anual:'Anual',personalizada:'Personalizada'});
   field('Situação','status','',{ativa:'Ativa',cancelada:'Cancelada'});
  }else{
   field('Descrição','descricao').required=true;field('Categoria','categoria').required=true;
   field('Valor original','valor').inputMode='decimal';field('Moeda','moeda').value='BRL';
   field('Valor convertido em R$','valorBrl').inputMode='decimal';
   field('Competência','competencia','date');field('Vencimento','vencimento','date');
   field('Forma de pagamento','forma');field('Prestador','prestador');field('Referência do comprovante','referencia');
   field('Recorrência','recorrencia','',{nenhuma:'Nenhuma',mensal:'Mensal'});
  }
  field('Observação','observacao');
  if(editing){
   for(const [key,val] of Object.entries(editing))if(form.elements.namedItem(key)&&val!=null)form.elements.namedItem(key).value=val;
   if(!goal){
    form.elements.valor.value=(Number(editing.valor_centavos)/100).toFixed(2);
    form.elements.valorBrl.value=editing.brl_centavos==null?'':(Number(editing.brl_centavos)/100).toFixed(2);
   }
  }
  const submit=el('button',editing?'Salvar revisão':goal?'Cadastrar meta':'Cadastrar despesa','btn btn-blue');
  form.append(submit);
  if(editing)form.append(makeButton('Cancelar edição',()=>{editing=null;load()}));
  form.onsubmit=async event=>{
   event.preventDefault();submit.disabled=true;
   try{
    const payload=Object.fromEntries(new FormData(form));
    await mutation(editing?view+'/'+editing.id:view,editing?'PATCH':'POST',editing?{...payload,versao:editing.versao,acao:'editar'}:payload);
    editing=null;await load();
   }catch(error){message(error.message,true);}
   finally{submit.disabled=false;}
  };
  return form;
 }
 function editableActions(view,row){
  const group=el('div',undefined,'finance-actions');
  const viewIsGoal=view==='metas';
  async function act(action,extra={}){
   try{await mutation(view+'/'+row.id,'PATCH',{versao:row.versao,acao:action,...extra});await load();}
   catch(error){message(error.message,true);}
  }
  if(row.status!=='cancelada'&&row.status!=='paga'&&(!viewIsGoal||row.fim>=dateFormat.format(new Date()))){
   group.append(makeButton('Editar',()=>{editing=row;load()}),makeButton('Cancelar',()=>{
    if(confirm('Confirma o cancelamento deste registro?'))act('cancelar');
   }));
   if(!viewIsGoal)group.append(makeButton('Registrar baixa',()=>{
    const pagamento=prompt('Data do pagamento já realizado (AAAA-MM-DD)',dateFormat.format(new Date()));
    if(pagamento)act('pagar',{pagamento,forma:row.forma});
   }));
  }
  if(!viewIsGoal&&row.recorrencia==='mensal'&&row.status!=='cancelada'){
   group.append(makeButton('Programar próxima',async()=>{
    try{await mutation('despesas/'+row.id+'/recorrer','POST',{});await load();}catch(error){message(error.message,true);}
   }));
  }
  return group;
 }
 function toolbar(title){
  const top=el('div',undefined,'finance-toolbar'),heading=el('h2',title);
  heading.id='financeTitle';top.append(heading);content.append(top);return top;
 }
 async function load(){
  const revision=++generation;
  const view=area==='relatorios'?reportArea:area;
  content.replaceChildren();
  content.setAttribute('aria-busy','true');
  message('Consultando a Central Financeira…');
  toolbar(areas[area]);
  $('financePagination').hidden=true;
  try{
   const data=await api(view==='config'?'operacao':'consulta/'+view+'?'+query());
   if(revision!==generation)return;
   $('financeEnvironment').textContent=data.ambiente==='oficial'?'Operação oficial':'Homologação';
   message((data.operacao?.inicio?'Marco: '+new Date(data.operacao.inicio).toLocaleString('pt-BR',{timeZone:ZONE}):'Marco da operação ainda não configurado.')+
    (data.atualizadoEm?' · Consultado em '+new Date(data.atualizadoEm).toLocaleString('pt-BR',{timeZone:ZONE}):''));
   if(view==='config'){
    const form=el('form',undefined,'finance-form');
    const input=formField(form,'Data e hora em America/Recife','inicio','datetime-local');input.required=true;
    const button=el('button','Salvar marco','btn btn-blue');
    form.append(button);
    if(data.operacao&&new Date(data.operacao.inicio)<=new Date()){
     button.disabled=input.disabled=true;content.append(el('p','O marco vigente está bloqueado para preservar o histórico.','note'));
    }
    form.onsubmit=async event=>{
     event.preventDefault();if(!confirm('Confirma o marco de início da operação?'))return;
     button.disabled=true;
     try{await mutation('operacao','PUT',{inicio:input.value});await load();}
     catch(error){message(error.message,true);button.disabled=false;}
    };
    content.append(form);return;
   }
   if(area==='relatorios'){
    const bar=el('div',undefined,'finance-toolbar finance-actions');
    const input=formField(bar,'Relatório','area','',Object.fromEntries(Object.entries(areas).filter(([key])=>key!=='relatorios'&&key!=='config')));
    input.value=reportArea;input.onchange=()=>{reportArea=input.value;page=1;load();};
    const download=el('a','Exportar CSV','btn btn-blue');download.href='/api/financeiro/relatorios/'+view+'.csv?'+query();
    if(!data.indisponivel)bar.append(download,makeButton('Imprimir ou salvar PDF',()=>print()));
    content.append(bar,el('p',selectedPeriod().inicio+' a '+selectedPeriod().fim+' · '+data.zona,'note'));
   }
   if(data.indisponivel){content.append(el('p',data.indisponivel,'note'));return;}
   if(view==='visao'){
    content.append(el('p','Vendas pelo horário da confirmação registrada pelo gateway. Despesas pela competência. Resultado provisório — custos pendentes de apuração.','note'));
   }
   if(['produtos','fornecedores'].includes(view))content.append(el('p','Valores históricos da venda. O custo previsto, quando registrado, não representa custo realizado.','note'));
   if(view==='fluxo')content.append(el('p','Fluxo gerencial. O saldo bancário depende de conciliação e os registros não iniciam transferências.','note'));
   if(data.resumo)content.append(metrics(data.resumo));
   if(view==='afiliados'&&data.cadastros) {
    content.append(el('h3','Afiliados cadastrados por situação'),table(data.cadastros),el('h3','Comissões por situação'));
    if(data.comissoes)content.append(table(data.comissoes));
    else content.append(el('p','Ledger indisponível neste ambiente.','note'));
    content.append(el('h3','Vendas por afiliado diretamente atribuído'));
   }
   if(view==='historico'){
    const choice=el('div',undefined,'finance-actions');
    const select=formField(choice,'Agrupar por','grupo','',{dia:'Dia',semana:'Semana',mes:'Mês',trimestre:'Trimestre',semestre:'Semestre',ano:'Ano'});
    select.value=group;select.onchange=()=>{group=select.value;load();};
    content.append(choice);
    if(data.comparacao){
     content.append(el('h3','Comparação com intervalo anterior de mesma duração'));
     content.append(table([data.comparacao]));
     if(data.comparacao.crescimentoPercentual===null)content.append(el('p','Sem base percentual válida no período anterior.','note'));
    }
    chart(data.linhas||[],'faturamento','periodo','Evolução do faturamento');
   }
   if(view==='acessos'){
    content.append(el('p','Sessões e visitantes são estimativas de navegadores com permissão. As visualizações incluem acessos agregados. Conversão aguarda associação confiável ao pagamento.','note'));
    chart(data.historico||[],'visualizacoes','periodo','Visualizações por dia');
    content.append(table(data.distribuicao||[]),table(data.horarios||[]));
   }
   if(view==='metas'||view==='despesas'){
    if(area!=='relatorios')content.append(setupForm(view));
    if(data.porCategoria)chart(data.porCategoria,'despesas','categoria','Despesas por categoria');
    const keys=view==='metas'?['nome','indicador','valor','inicio','fim','periodicidade','status','realizado','atingimento','restante','excedente','diasRestantes','mediaNecessaria']
      :['descricao','categoria','moeda','valor_centavos','brl_centavos','competencia','vencimento','pagamento','status','recorrencia'];
    if(!data.linhas.length&&view==='metas')content.append(el('p','Nenhuma meta configurada para este período.','note'));
    else content.append(table(data.linhas,keys,area==='relatorios'?undefined:row=>editableActions(view,row)));
   }else if(data.linhas&&view!=='acessos')content.append(table(data.linhas));
   if((page>1||data.mais)&&view!=='historico'){
    $('financePagination').hidden=false;$('financePage').textContent='Página '+page;
    $('financePrev').disabled=page<=1;$('financeNext').disabled=!data.mais;
   }
  }catch(error){
   if(revision===generation)message(error.message,true);
  }finally{if(revision===generation)content.setAttribute('aria-busy','false');}
 }
 for(const [key,title] of Object.entries(areas)){
  const button=makeButton(title,()=>{
   area=key;page=1;editing=null;
   for(const link of nav.children)link.removeAttribute('aria-current');
   button.setAttribute('aria-current','page');load();
  },'');
  if(key===area)button.setAttribute('aria-current','page');
  nav.append(button);
 }
 $('financePreset').onchange=fillPreset;
 for(const name of ['inicio','fim'])filters.elements[name].onchange=()=>{$('financePreset').value='custom';};
 filters.onsubmit=event=>{event.preventDefault();page=1;load();};
 $('financePrev').onclick=()=>{if(page>1){page--;load();}};
 $('financeNext').onclick=()=>{page++;load();};
 fillPreset();load();
})();
