'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const money = n => Number(n || 0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  async function api(path, options={}) {
    const r = await fetch(path,{...options,credentials:'same-origin',headers:{'Content-Type':'application/json',...(options.headers||{})}});
    let d={};try{d=await r.json()}catch(_){}
    if(!r.ok)throw new Error(d.erro||`Erro HTTP ${r.status}`);
    return d;
  }
  function benefit(c) {
    if(c.tipo_beneficio==='frete_integral')return 'FRETE GRÁTIS';
    if(c.tipo_beneficio==='frete_percentual'||c.tipo_beneficio==='produto_percentual')return `${Number(c.percentual||0)}% OFF`;
    if(c.tipo_beneficio==='frete_valor'||c.tipo_beneficio==='produto_valor'||c.tipo_beneficio==='frete_reduzido')return `${money((Number(c.valor_cents||0))/100)} OFF`;
    return c.nome_comercial;
  }
  async function boot() {
    try {
      const data=await api('/api/cupons/publicos');
      const items=data.itens||[];
      $('couponStatus').textContent=items.length?`${items.length} benefício(s) disponível(is).`:'Nenhum benefício público vigente no momento.';
      $('publicCoupons').innerHTML=items.map(c=>`<article class="coupon-ticket"><div class="coupon-ticket-head"><span>UTI LIKE · ${esc(c.tipo_beneficio.replaceAll('_',' ').toUpperCase())}</span><h2>${esc(c.nome_comercial)}</h2></div><div class="coupon-ticket-body"><strong>${esc(benefit(c))}</strong><p>Compra mínima: ${money(Number(c.compra_minima_cents||0)/100)}${c.desconto_maximo_cents!=null?` · Limite: ${money(Number(c.desconto_maximo_cents)/100)}`:''}</p><p>${esc(c.condicoes||c.descricao||'Consulte as condições no checkout.')}</p><button type="button" data-code="${esc(c.codigo)}">Resgatar</button></div></article>`).join('');
    } catch(error){$('couponStatus').textContent=error.message}
  }
  $('publicCoupons').addEventListener('click',async event=>{
    const button=event.target.closest('[data-code]');if(!button)return;
    try{
      await api('/api/cupons/resgatar',{method:'POST',body:JSON.stringify({codigo:button.dataset.code})});
      button.textContent='Resgatado';button.disabled=true;
    }catch(error){
      if(error.message.includes('Faça login')||error.message.includes('sess')) location.href=`login.html?retorno=${encodeURIComponent(location.pathname+location.search)}`;
      else $('couponStatus').textContent=error.message;
    }
  });
  boot();
})();
