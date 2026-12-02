'use strict';

(() => {
 if (window.UKVisitas || navigator.webdriver || /bot|crawler|spider|headless/i.test(navigator.userAgent)) return;
 const page=location.pathname.toLowerCase().split('/').pop().replace('.html','');
 const area=page==='status_compra'?'status':page||'index';
 if(!['index','produto','sacola','carrinho','login','cupons','checkout','promocao','status'].includes(area))return;
 const CONSENT='uk_audiencia_aceite',VISITOR='uk_audiencia_id',SESSION='uk_audiencia_sessao';
 const DAY=86400000;
 const buffer=[];
 let timer;
 let enabled=false;
 const removeIds=()=>{localStorage.removeItem(VISITOR);sessionStorage.removeItem(SESSION);};
 function preference(enabledNow,persist=true){
  enabled=enabledNow;
  try{
   if(persist)localStorage.setItem(CONSENT,enabled?'sim':'nao');
   if(!enabled)removeIds();
  }catch{}
  if(!enabled)for(const entry of buffer){
   delete entry.sessao;delete entry.navegador;delete entry.inicio;entry.consentimento=false;
  }
 }
 try{enabled=localStorage.getItem(CONSENT)==='sim'}catch{}
 const p=new URLSearchParams(location.search);
 function source(){
  const medium=(p.get('utm_medium')||'').toLowerCase();
  const campaignSource=(p.get('utm_source')||'').toLowerCase();
  if(p.has('afiliado'))return 'afiliado';
  if((campaignSource==='google'&&['cpc','paid','ads'].includes(medium))||p.has('gclid'))return 'google_ads';
  if(campaignSource==='youtube')return 'youtube';
  if(campaignSource==='whatsapp')return 'whatsapp';
  if(['social','paid_social'].includes(medium))return 'social';
  if(medium==='organic')return 'organico';
  if(p.has('utm_campaign'))return 'campanha';
  try{
   const host=new URL(document.referrer).hostname;
   if(/(^|\.)youtube\.com$/.test(host))return 'youtube';
   if(/(^|\.)(instagram|facebook|tiktok)\.com$/.test(host))return 'social';
   if(/(^|\.)whatsapp\.com$/.test(host)||host==='wa.me')return 'whatsapp';
   if(/(^|\.)(google\.com(\.br)?|bing\.com)$/.test(host))return 'organico';
  }catch{}
  return 'desconhecida';
 }
 const origin=source();
 const device=()=>matchMedia('(max-width: 599px)').matches?'celular':matchMedia('(max-width: 1023px)').matches?'tablet':'desktop';
 function identification(){
  if(!enabled)return {};
  try{
   const now=Date.now();
   let visitor=JSON.parse(localStorage.getItem(VISITOR)||'null');
   if(!visitor||visitor.expires<=now){
    visitor={id:crypto.randomUUID(),expires:now+90*DAY};
    localStorage.setItem(VISITOR,JSON.stringify(visitor));
   }
   let session=JSON.parse(sessionStorage.getItem(SESSION)||'null');
   const start=!session||session.visitor!==visitor.id||now-session.last>=1800000;
   if(start)session={id:crypto.randomUUID(),visitor:visitor.id};
   session.last=now;
   sessionStorage.setItem(SESSION,JSON.stringify(session));
   return {navegador:visitor.id,sessao:session.id,inicio:start,consentimento:true};
  }catch{return {}}
 }
 function flush(){
  clearTimeout(timer);timer=undefined;
  if(!buffer.length)return;
  const eventos=buffer.splice(0,20);
  fetch('/api/financeiro/catraca/eventos',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({eventos}),keepalive:true,credentials:'same-origin',referrerPolicy:'no-referrer'}).catch(()=>{});
  if(buffer.length)timer=setTimeout(flush,2000);
 }
 function register(evento){
  try{
   buffer.push({id:crypto.randomUUID(),evento,area,origem:origin,dispositivo:device(),...identification()});
   if(buffer.length>=20)flush();else timer??=setTimeout(flush,2000);
  }catch{}
 }
 window.UKVisitas={registrar:register};
 register('pagina');
 if(area==='produto')register('produto');
 if(area==='checkout')register('checkout');
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
 window.addEventListener('pagehide',flush);
 document.addEventListener('click',event=>{
  if(event.target.closest('#toggleCadastro, #toggleAfiliado')&&area==='login')register('cadastro');
 });
 if(area==='index'){
  const searchInputs=document.querySelectorAll('input[type="search"], #searchInput, #search');
  for(const input of searchInputs)input.addEventListener('change',()=>{if(input.value.trim())register('pesquisa')});
 }
 // Preferência explícita, aplicada independentemente da sessão de compra.
 const footer=document.querySelector('footer')||document.querySelector('main');
 if(footer){
  const box=document.createElement('details');
  box.className='audience-preferences';
  const title=document.createElement('summary');
  title.textContent='Preferências de audiência';
  const label=document.createElement('label'),toggle=document.createElement('input');
  toggle.type='checkbox';toggle.checked=enabled;
  label.append(toggle,' Permitir medição pseudonimizada de sessões e visitas recorrentes');
  toggle.onchange=()=>preference(toggle.checked);
  window.addEventListener('storage',event=>{
   if(event.key===CONSENT){preference(event.newValue==='sim',false);toggle.checked=enabled;}
  });
  box.append(title,label);footer.append(box);
 }
})();
