'use strict';
/* CHECKOUT UTI LIKE — todos os itens da SACOLA ATUAL, nunca a lista inteira de favoritos.
   Valores calculados pelo catálogo público no servidor. NÃO processa cobranças. */
(()=>{
 const $=id=>document.getElementById(id),money=n=>UK.money(n),params=new URLSearchParams(location.search);
 let quote=null,profile=null,method='pix',loadingPromise=null,checkoutSelection=null;
 let couponCode='', quoteRevision=0;
 let recPage=0,recMore=true,recBusy=false,recOrder=UK.novaOrdem(),observer=null,recSeen=new Set(),recLoadEpoch=0;
 const fmtQty=items=>items.reduce((n,x)=>n+Number(x.quantidade||0),0);
 function node(tag,cls,txt){return UK.el(tag,cls,txt)}
 function set(id,v){const e=$(id);if(e)e.textContent=String(v??'')}
 function status(s,err=false){set('operationStatus',s);const box=$('operationStatus');if(box)box.style.color=err?'#b42318':''}
 function toast(s,err=false){const e=$('toast');if(!e)return;e.textContent=s;e.className='toast show'+(err?' error':'');clearTimeout(toast.timer);toast.timer=setTimeout(()=>e.className='toast',3300)}
 function showEmpty(message){const wrap=$('cartItems');wrap.replaceChildren(node('p','cart-loading',message));set('itemCount','('+UK.sacola().length+' item(ns) na sacola)');set('subtotalLabel','Subtotal');}
 function organizarMobile(){const grid=$('checkoutGrid');if(!grid||grid.querySelector('.uk-mobile-sequence'))return;const [left,mid,right]=grid.children;
  const sections={experience:$('experience-panel'),recommend:$('recommend-panel'),cart:$('cart-panel'),coupon:$('coupons-panel'),summary:right.querySelector('.summary-panel'),delivery:$('delivery-panel'),payment:$('payment-panel'),assurances:$('assurances-panel'),preparation:$('preparation-panel'),testInfo:$('testInfo')};
  const mobile=node('section','uk-mobile-sequence stack');mobile.setAttribute('aria-label','Etapas do checkout');grid.prepend(mobile);
  const desktop=[[left,['cart','coupon','summary','payment']],[mid,['recommend','delivery','experience','assurances','preparation','testInfo']],[right,[]]];
  const mobileSequence=['cart','coupon','delivery','summary','payment','recommend','experience','assurances','preparation','testInfo'];
  const media=window.matchMedia('(max-width:800px)');function sync(){if(media.matches){for(const k of mobileSequence)if(sections[k])mobile.append(sections[k])}else{for(const [dest,keys] of desktop)for(const k of keys)if(sections[k])dest.append(sections[k])}}
  const desktopStyle=document.createElement('style');desktopStyle.id='uk-checkout-desktop-flow';desktopStyle.textContent='@media(min-width:801px){.checkout-grid{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.checkout-grid>.summary-col{display:none}.checkout-grid>.stack:nth-child(2){display:grid}}';document.head.append(desktopStyle);
  sync();if(media.addEventListener)media.addEventListener('change',sync);else media.addListener(sync);
 }
 function currentItems(){const all=UK.sacola().map(x=>({...x}));return checkoutSelection?all.filter(x=>checkoutSelection.has(String(x.produtoId))):all}
 function referencePayload(){const t=UK.tracking();return {ref:t.get('ref')||'',afiliado:t.get('afiliado')||(t.get('ref')==='admin'?'admin':'')}}
 function renderCart(){const wrap=$('cartItems');wrap.replaceChildren();
  if(!quote?.itens?.length){showEmpty('Sua sacola está vazia. Escolha produtos na vitrine ou no Carrinho UK.');return}
  for(const p of quote.itens){const item=node('article','product uk-checkout-item'+(p.disponivel?'':' uk-unavailable'));item.addEventListener('click',e=>{if(e.target.closest('a,button,input'))return;location.href=UK.contextHref('produto.html?id='+encodeURIComponent(p.produtoId))});const photo=node('div','product-visual'),url=UK.image(p.imagem);
   if(url){const img=node('img');img.loading='lazy';img.alt=p.nome;img.referrerPolicy='no-referrer';img.src=url;photo.append(img)}else photo.append(node('span','missing','Sem foto'));
    const content=node('div','product-main'),link=node('a','product-name',p.nome);link.href=UK.contextHref('produto.html?id='+encodeURIComponent(p.produtoId));content.append(link);if(p.descricao)content.append(node('div','product-description',String(p.descricao).replace(/\s+/g,' ').trim().slice(0,180)));
   if(p.variacaoId)content.append(node('div','product-attr','Variação: '+p.variacaoId));
   if(!p.disponivel)content.append(node('div','uk-item-alert',p.indisponivelMotivo||'Produto indisponível no momento.'));
   else content.append(node('div','product-footer',p.quantidade+' × '+money(p.precoUnitario)+' = '+money(p.totalItem)));
   const controls=node('div','uk-item-actions');const minus=node('button','uk-mini-btn','−'),count=node('strong','',String(p.quantidade)),plus=node('button','uk-mini-btn','+'),remove=node('button','uk-remove-btn','Remover');
   minus.type=plus.type=remove.type='button';minus.disabled=p.quantidade<=1;plus.disabled=p.quantidade>=99;
   minus.setAttribute('aria-label','Diminuir quantidade de '+p.nome);plus.setAttribute('aria-label','Aumentar quantidade de '+p.nome);
   minus.onclick=()=>updateQty(p,p.quantidade-1);plus.onclick=()=>updateQty(p,p.quantidade+1);
   remove.onclick=async()=>{try{await UK.removerSacola(p.produtoId,p.variacaoId);await reload(true)}catch(e){toast(e.message,true)}};
   controls.append(minus,count,plus,remove);content.append(controls);item.append(photo,content);wrap.append(item);
  }
  const count=fmtQty(quote.itens);set('itemCount','('+count+' itens)');set('subtotalLabel','Subtotal ('+count+' itens)');
 }
 function updateAmounts(){renderCart();const subtotal=quote?.subtotal||0;set('subtotal',money(subtotal));set('mobileTotal',quote?.total!=null?money(quote.total):money(subtotal));
  set('total',quote?.total!=null?money(quote.total):'A confirmar');
  if(quote?.frete!=null){set('shipping',money(quote.frete));if($('shippingQualifier'))set('shippingQualifier',quote.descontoFrete?'(desconto aplicado)':'(cotado)')}
  if(quote?.cupom){const desconto=Number(quote.descontoProduto||0)+Number(quote.descontoFrete||0);if($('couponRow')){$('couponRow').hidden=false;$('couponDiscount').textContent='− '+money(desconto)}}
  if($('totalNotice'))set('totalNotice','Subtotal dos produtos: '+money(subtotal)+'. Frete, descontos e total final serão confirmados antes da cobrança.');
  // Gateway real ainda não conectado: nunca liberar botão com registro de teste.
  const enabled=false;
  for(const b of ['finishBtn','mobileFinish'])if($(b))$(b).disabled=!enabled;
 }
 async function updateQty(p,quantity){try{await UK.atualizarSacola(p.produtoId,p.variacaoId,quantity);await reload(true)}catch(e){toast(e.message,true)}}
 async function carregarCotacao(){const items=currentItems();
  const revision=++quoteRevision, code=couponCode;
  if(!items.length){quote=null;updateAmounts();status('Sacola vazia. Adicione produtos para preparar a compra.');return}
  set('itemCount','(verificando)');
  const payload={adicionais:items,...referencePayload()};
  try {
   let result;
   if(code){
    try{
     result=await UK.api('/api/checkout-uk/cotacao-cupom',{method:'POST',body:JSON.stringify({...payload,codigo:code})});
     if(revision===quoteRevision)set('couponInfo',result.cupom.nome+' aplicado aos produtos elegíveis.');
    }catch(error){
     if(revision!==quoteRevision)return;
     couponCode='';
     set('couponInfo',error.message);
    }
   }
   if(!result)result=await UK.api('/api/checkout-uk/cotacao',{method:'POST',body:JSON.stringify(payload)});
   if(revision!==quoteRevision)return;
   quote=result;
   updateAmounts();
   status(quote.indisponiveis?'Confira os itens indisponíveis na sacola.':'Produtos atualizados. O pagamento aguarda integração.');
  }catch(error){
   if(revision!==quoteRevision)return;
   quote=null;
   updateAmounts();
   status(error.message,true);
  }
 }
 async function transferirOrigemLegada(){
  // Compatibilidade com URLs antigas, sem transformar compra direta em compra isolada.
  const direct=params.get('produto')||params.get('produtoId')||params.get('product');
   if(direct&&direct!=='produto-teste'){const id=String(direct),q=Math.max(1,Math.min(99,Number(params.get('quantidade'))||1)),v=params.get('variacaoId')||params.get('variacao')||'';
   const key='uk:direto:'+id+':'+v+':'+q;if(!sessionStorage.getItem(key)){await UK.adicionarSacola(id,v,q);sessionStorage.setItem(key,'1')}
  }
  if(params.get('origem')==='carrinho'&&UK.auth()){
   let chosen=[];try{const x=JSON.parse(sessionStorage.getItem('uk_checkout_selecao_itens')||'[]');chosen=Array.isArray(x)?x.map(String):[]}catch{}
    if(chosen.length){checkoutSelection=new Set(chosen);const result=await UK.api('/api/vitrine/carrinho');const selected=(result.itens||[]).filter(x=>x.disponivel&&(chosen.includes(String(x.id))||chosen.includes(String(x.produtoId))));
    for(const x of selected)await UK.adicionarSacola(x.produtoId,x.variacaoId,x.quantidade);
    sessionStorage.removeItem('uk_checkout_selecao_itens');
   }
  }
  if(direct||params.get('origem')==='carrinho')history.replaceState(null,'',UK.contextHref('checkout.html?origem=sacola'));
 }
 function renderRecommend(p){const card=node('article','rec'),photo=node('div','rec-img'),url=UK.image(p.imagem);
  if(url){const img=node('img');img.src=url;img.alt=p.nome;img.referrerPolicy='no-referrer';img.loading='lazy';img.decoding='async';photo.append(img)}else photo.append(node('span','missing','Sem foto'));
  card.addEventListener('click',e=>{if(e.target.closest('a,button'))return;location.href=UK.contextHref('produto.html?id='+encodeURIComponent(p.id))});const name=node('a','rec-name',p.nome);name.href=UK.contextHref('produto.html?id='+encodeURIComponent(p.id));
  const price=node('span','rec-price',money(p.precoPor));const btn=node('button','rec-btn',p.temVariantes?'Escolher variação':'+ Sacola');btn.type='button';
  btn.onclick=async()=>{if(p.temVariantes){location.href='produto.html?id='+encodeURIComponent(p.id);return}
   try{await UK.adicionarSacola(p.id,'',1);btn.textContent='Adicionado ✓';toast('Produto incluído na sacola');await reload(true)}catch(e){toast(e.message,true)}
  };
  card.append(photo,name,price,btn);return card;
 }
 async function sugestoes(reset=false){if(recBusy)return;if(reset){recPage=0;recMore=true;recBusy=false;recSeen.clear();recOrder=UK.novaOrdem();recLoadEpoch++;$('recommendations').replaceChildren();}
  if(!recMore)return;recBusy=true;const epoch=recLoadEpoch,root=$('recommendations');
  try{const d=await UK.api('/api/checkout-uk/sugestoes',{method:'POST',body:JSON.stringify({adicionais:currentItems(),...referencePayload(),pagina:recPage+1,limite:18,ordem:recOrder})});
   if(epoch!==recLoadEpoch)return;
   for(const p of d.itens||[]){const id=String(p.id);if(recSeen.has(id))continue;recSeen.add(id);root.append(renderRecommend(p))}
   recPage=d.pagina;recMore=d.temMais===true;
   set('suggestionsStatus',recMore?'Role dentro deste quadro para ver mais sugestões.':'Todas as sugestões disponíveis já foram apresentadas.');
   const b=$('suggestionsMore');if(b)b.hidden=!recMore;
   if(!recSeen.size)root.append(node('p','cart-loading','Ainda não há recomendações disponíveis para estas categorias.'));
  }catch(e){set('suggestionsStatus','Não foi possível carregar mais sugestões: '+e.message);const b=$('suggestionsMore');if(b)b.hidden=false}
  finally{recBusy=false}
 }
 async function reload(resetRec=false){if(loadingPromise)return;loadingPromise=(async()=>{try{await carregarCotacao();if(resetRec){recPage=0;recMore=true;recBusy=false;recSeen.clear();recOrder=UK.novaOrdem();recLoadEpoch++;$('recommendations').replaceChildren()}await sugestoes()}finally{loadingPromise=null}})();return loadingPromise}
 function initSuggestionScroll(){const list=$('recommendations');list.addEventListener('scroll',()=>{if(recMore&&!recBusy&&list.scrollTop+list.clientHeight>=list.scrollHeight-180)sugestoes()},{passive:true});
  if($('suggestionsMore'))$('suggestionsMore').onclick=()=>sugestoes();
 }
 async function carregarPerfil(){const a=UK.auth();if(!a){set('profileMessage','Entre na Uti Like para registrar um pedido. Os produtos continuam visíveis na sacola.');set('operationStatus','Confira os produtos; faça login antes de registrar o pedido.');if($('checkoutLoginLink'))$('checkoutLoginLink').hidden=false;return}
   try{const d=await UK.api('/api/checkout-uk/perfil');profile=d.perfil;
   const p=d.perfil||{},address=d.endereco||{};
   for(const id of ['destinatario','cep','logradouro','numero','complemento','bairro','cidade','uf'])if($(id)&&!$(id).value)$(id).value=address[id]||(id==='destinatario'?p.nome:'')||'';
   for(const [id,val] of [['contatoNome',p.nome],['contatoEmail',p.email],['contatoTelefone',p.telefone]])if($(id)&&!$(id).value)$(id).value=val||'';
   set('profileMessage','Conta conectada: '+(p.nome||p.usuario)+' ('+(p.perfil||'comprador')+'). Confira o endereço e contato.');
  }catch(e){set('profileMessage','Conta identificada, mas dados do perfil indisponíveis: '+e.message);status('Verifique a migration 009 e a rota de perfil: '+e.message,true)}
   updateAmounts();
 }
 function eventos(){document.querySelectorAll('[data-method]').forEach(btn=>btn.addEventListener('click',()=>{method=btn.dataset.method;document.querySelectorAll('[data-method]').forEach(el=>{const active=el===btn;el.classList.toggle('active',active);el.setAttribute('aria-selected',String(active))});set('paymentView',method==='pix'?'Pix selecionado. Pagamento em preparação.':method==='credito'?'Cartão de crédito selecionado. Parcelamento será informado pelo gateway em etapa própria.':'Débito selecionado. Dados de cartão serão coletados pelo provedor seguro.')}));
  const apply=$('applyCoupon'),coupon=$('coupon');
  if(apply&&coupon){
   $('checkoutWallet').addEventListener('change',event=>{if(event.target.value)coupon.value=event.target.value});
   apply.addEventListener('click',async()=>{
    const code=coupon.value.trim();
    if(!code){set('couponInfo','Informe o código do cupom.');return}
    couponCode=code;
    await carregarCotacao();
   });
  }
  if($('removeCoupon'))$('removeCoupon').onclick=()=>{couponCode='';coupon.value='';set('couponInfo','Cupom removido.');carregarCotacao()};
  const finish=$('finishBtn'),mobileFinish=$('mobileFinish');if(finish)finish.onclick=()=>status('Pagamento indisponível até integrar o gateway e validar o webhook.');if(mobileFinish)mobileFinish.onclick=()=>status('Pagamento indisponível até integrar o gateway e validar o webhook.');
  $('cep').addEventListener('input',e=>{const s=e.target.value.replace(/\D/g,'').slice(0,8);e.target.value=s.length>5?s.slice(0,5)+'-'+s.slice(5):s});$('uf').addEventListener('input',e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,2));
  window.addEventListener('uk:sacola-alterada',()=>reload(true));
  window.addEventListener('storage',e=>{if(e.key?.startsWith('uk_sacola_atual_v2:'))reload(true)});
 }
 async function init(){await UK.ready;await UK.sincronizarSacola();organizarMobile();initSuggestionScroll();eventos();
  try{await transferirOrigemLegada()}catch(e){status('Não foi possível transferir itens do carrinho: '+e.message,true)}
  await reload(true);await carregarPerfil();updateAmounts();
  if(UK.auth()){
   try{
    const wallet=await UK.api('/api/cupons/carteira');
    for(const benefit of wallet.itens || []){
     if(Number(benefit.quantidade_disponivel)>0){
      const option=node('option','',benefit.nome_comercial);
      option.value=benefit.codigo;
      $('checkoutWallet').append(option);
     }
    }
   }catch(error){set('couponInfo',error.message)}
  }
 }
 init().catch(e=>{showEmpty('Falha ao iniciar: '+e.message);status(e.message,true)});
})();
