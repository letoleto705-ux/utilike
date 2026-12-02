'use strict';

(() => {
 const $=id=>document.getElementById(id);
 let items=[], selected=new Set(), initialized=false, ready=false, busy=false;
 let mirrorProducts, mirrorLoading, mirrorFilter;
 document.body.classList.add('internal-blue-header');

 function status(message,error=false){
  $('feedback').textContent=message;
  $('feedback').className=error?'error':'note';
 }
 function selectedItems(){
  return items.filter(item=>item.disponivel&&selected.has(item.id));
 }
 function totals(){
  const available=items.filter(item=>item.disponivel);
  const savedQuantity=items.reduce((sum,item)=>sum+item.quantidade,0);
  if(ready){
   for(const badge of document.querySelectorAll('[data-cart-count]')){
    badge.textContent=savedQuantity>99?'99+':String(savedQuantity);
    badge.hidden=!savedQuantity;
   }
  }
  const chosen=ready?selectedItems():[];
  const quantity=chosen.reduce((sum,item)=>sum+item.quantidade,0);
  const cents=chosen.reduce((sum,item)=>sum+Math.round(Number(item.produto.preco)*item.quantidade*100),0);
  $('selected').textContent=ready?quantity+' item(ns)':'—';
  $('subtotal').textContent=$('total').textContent=ready?UK.money(cents/100):'—';
  $('quantity').textContent=ready?savedQuantity+' item(ns) guardado(s)':'';
  $('selectAll').checked=ready&&available.length>0&&chosen.length===available.length;
  $('selectAll').indeterminate=ready&&chosen.length>0&&chosen.length<available.length;
  $('selectAll').disabled=!ready||busy||!available.length;
  $('goCheckoutBtn').disabled=busy||!chosen.length;
  $('refresh').disabled=busy;
 }
 function link(label,target){
  const anchor=UK.el('a','btn btn-blue',label);
  anchor.href=UK.contextHref(target);
  return anchor;
 }
 function render(){
  const root=$('cartRows');
  root.replaceChildren();
  root.className='';
  if(!items.length){
   root.append(UK.el('p','note','Seu Carrinho UK está vazio. Guarde produtos da vitrine para comprar quando quiser.'),
    link('Continuar comprando','index.html'));
   return;
  }
  for(const item of items){
   const title=item.produto?.nome||'Produto temporariamente indisponível';
   const row=UK.el('article','cart-row'+(item.disponivel?'':' unavailable'));
   const check=UK.el('input');
   check.type='checkbox';
   check.checked=item.disponivel&&selected.has(item.id);
   check.disabled=busy||!item.disponivel;
   check.setAttribute('aria-label','Selecionar '+title);
   check.onchange=()=>{
    if(check.checked)selected.add(item.id);else selected.delete(item.id);
    totals();
   };

   const detail='produto.html?id='+encodeURIComponent(item.produtoId)+
     (item.variacaoId?'&variacaoId='+encodeURIComponent(item.variacaoId):'');
   const media=UK.el('div','cart-media');
   const photo=UK.el('a');
   photo.href=UK.contextHref(detail);
   photo.setAttribute('aria-label','Abrir '+title);
   const url=UK.image(item.produto?.imagem);
   if(url){
    const image=UK.el('img','cart-image');
    image.src=url;image.alt=title;image.loading='lazy';image.referrerPolicy='no-referrer';
    photo.append(image);
   }else photo.append(UK.el('span','cart-image muted','Sem foto'));
   media.append(photo);
   if(item.disponivel)media.append(UK.el('span','cart-price',UK.money(item.produto.preco)));

   const info=UK.el('div');
   const name=UK.el('a','cart-title',title);
   name.href=photo.href;
   info.append(name);
   if(item.variacaoId)info.append(UK.el('div','note','Variação: '+item.variacaoId));
   if(!item.disponivel)info.append(UK.el('div','note','Esgotado ou indisponível. O produto permanece guardado.'));

   const actions=UK.el('div','cart-actions-cell');
   const step=UK.el('div','stepper');
   for(const [symbol,delta,label] of [['−',-1,'Diminuir'],['+',1,'Aumentar']]){
    const quantity=item.quantidade+delta;
    const button=UK.el('button','',symbol);
    button.type='button';
    button.disabled=busy||quantity<1||quantity>99;
    button.setAttribute('aria-label',label+' quantidade de '+title);
    button.onclick=()=>update(item,'PATCH',{quantidade:quantity});
    if(delta>0)step.append(UK.el('strong','',item.quantidade));
    step.append(button);
   }
   const remove=UK.el('button','cart-remove','Remover');
   remove.type='button';
   remove.disabled=busy;
   remove.onclick=()=>{
    if(confirm('Remover este produto do Carrinho UK?'))return update(item,'DELETE');
   };
   actions.append(step,remove);
   row.append(check,media,info,actions);
   root.append(row);
  }
 }

 function applyResponse(response){
  if(!Array.isArray(response?.itens))throw new Error('Resposta do carrinho sem lista de itens.');
  items=response.itens.filter(item=>String(item.produtoId)!=='produto-teste');
  const available=items.filter(item=>item.disponivel).map(item=>item.id);
  selected=new Set(initialized?available.filter(id=>selected.has(id)):available);
  initialized=true;
  ready=true;
 }

 function showLogin(){
  ready=false;
  $('cartRows').replaceChildren(UK.el('p','note','Entre com sua conta para consultar os produtos guardados.'),
   link('Entrar ou cadastrar','login.html?retorno=carrinho'));
  status('Entre na sua conta para acessar o Carrinho UK.');
 }
 function showFailure(error,action){
  console.warn('Carrinho UK:',action,error);
  if(error.status===401||error.status===403){
   showLogin();
   status('Sua sessão expirou ou não permite acessar o carrinho. Entre novamente.',true);
   return;
  }
  const message=!error.status?'Não foi possível concluir a consulta. Verifique a conexão e tente novamente.'
   :'Não foi possível atualizar o carrinho agora. Tente novamente.';
  if(action==='carregar'){
   ready=false;
   $('cartRows').replaceChildren(UK.el('p','note','Os produtos guardados não puderam ser carregados.'));
  }
  status(message,true);
 }
 async function load(){
  if(busy)return;
  if(!UK.auth()){
   showLogin();
   totals();
   refreshMirror();
   return;
  }
  busy=true;
  if(ready)render();
  else $('cartRows').replaceChildren(UK.el('p','loading','Consultando seus produtos...'));
  totals();
  try{
   applyResponse(await UK.api('/api/vitrine/carrinho'));
   status(items.some(item=>!item.disponivel)?'Produtos indisponíveis continuam guardados no seu carrinho.':'');
  }catch(error){showFailure(error,'carregar')}
  finally{
   busy=false;
   if(ready)render();
   totals();
  }
  refreshMirror();
 }
 async function update(item,method,payload){
  if(busy||!ready)return;
  busy=true;
  render();
  totals();
  try{
   applyResponse(await UK.api('/api/vitrine/carrinho/itens/'+encodeURIComponent(item.id),
    {method,...(payload?{body:JSON.stringify(payload)}:{})}));
   status(method==='DELETE'?'Produto removido do carrinho.':'Quantidade atualizada.');
  }catch(error){showFailure(error,'alterar')}
  finally{
   busy=false;
   if(ready)render();
   totals();
  }
  refreshMirror();
 }

 function refreshMirror(){
  if(mirrorLoading)return;
  const grid=$('cartRecommendations');
  mirrorLoading=(async()=>{
   try{
    mirrorProducts??=await UK.catalogoCompleto();
    const saved=new Set(items.map(item=>String(item.produtoId)));
    const filter=JSON.stringify([...saved].sort());
    if(mirrorFilter===filter)return;
    const previousScroll=grid.scrollTop;
    const cards=mirrorProducts.filter(p=>!saved.has(String(p.id))&&String(p.id)!=='produto-teste').map(p=>{
     const card=UK.card(p);
     card.dataset.category=String(p.categoria??p.category??'');
     return card;
    });
    grid.replaceChildren(...(cards.length?cards:[UK.el('p','note','Nenhuma sugestão disponível no momento.')]));
    grid.scrollTop=previousScroll;
    mirrorFilter=filter;
   }catch(error){
    console.warn('Sugestões do carrinho:',error);
    grid.replaceChildren(UK.el('p','note','Não foi possível carregar as sugestões agora.'));
   }
  })().finally(()=>{mirrorLoading=null});
 }

 $('selectAll').onchange=event=>{
  selected=new Set(event.target.checked?items.filter(item=>item.disponivel).map(item=>item.id):[]);
  render();
  totals();
 };
 $('goCheckoutBtn').onclick=()=>{
  const ids=selectedItems().map(item=>item.id);
  const user=UK.auth()?.user;
  if(!ready||busy||!user||!ids.length)return;
  try{
   sessionStorage.setItem('uk_checkout_selecao_itens',JSON.stringify({usuario:user.usuario,perfil:user.perfil,ids}));
   location.href=UK.contextHref('checkout.html?origem=carrinho');
  }catch(error){
   console.warn('Seleção do carrinho:',error);
   status('Não foi possível preparar a seleção. Tente novamente.',true);
  }
 };
 $('refresh').onclick=load;
 UK.bottom('carrinho.html');
 UK.ready.then(load).catch(error=>{showFailure(error,'carregar');totals()});
})();
