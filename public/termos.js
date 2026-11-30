'use strict';
(async()=>{
  const $=id=>document.getElementById(id), error=$('error');
  try {
    const data=await UK.api('/api/afiliados-governanca/regulamento/publico');
    const r=data.regulamento;
    $('title').textContent=r.titulo||'Regulamento do Programa de Afiliados';
    $('meta').textContent=`Versão ${r.numeroVersao} · Vigência ${r.inicioVigencia?new Date(r.inicioVigencia).toLocaleDateString('pt-BR'):'a partir da publicação'} · Publicado em ${r.publicadoEm?new Date(r.publicadoEm).toLocaleDateString('pt-BR'):'data não informada'}`;
    $('content').textContent=r.conteudo;
    $('read').disabled=false;
    $('read').onchange=()=>{$('confirm').disabled=!$('read').checked};
    $('confirm').onclick=async()=>{
      $('confirm').disabled=true; error.textContent='';
      try {
        const accepted=await UK.api('/api/afiliados-governanca/regulamento/publico/leitura',{method:'POST',body:JSON.stringify({numeroVersao:r.numeroVersao,hash:r.hash,checkboxSelecionado:true})});
        sessionStorage.setItem('uk_affiliate_terms_read_v1',JSON.stringify({token:accepted.leituraToken,numeroVersao:accepted.numeroVersao,hash:accepted.hash,at:Date.now()}));
        const back=new URL('login.html',location.href);back.searchParams.set('modo','afiliado');back.searchParams.set('termos','confirmado');location.href=UK.contextHref(back.pathname.split('/').pop()+back.search);
      } catch(e){error.textContent=e.message;$('confirm').disabled=false}
    };
  } catch(e){$('content').textContent='';error.textContent=e.message;}
})();
