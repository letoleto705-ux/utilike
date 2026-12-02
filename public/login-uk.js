'use strict';
(async()=>{
 const cleanInvite=UK.normalizeContextUrl?UK.normalizeContextUrl(location.href):location.href;if(cleanInvite!==location.href)history.replaceState(history.state,'',cleanInvite);
 const $=id=>document.getElementById(id),query=new URLSearchParams(location.search),invite=query.has('cad')||query.get('modo')==='afiliado'||(query.get('ref')==='afiliado'&&query.has('afiliado'));
 if(invite){const form=$('loginForm');form.reset();form.autocomplete='off';form.querySelectorAll('input').forEach(input=>{input.autocomplete='off';input.value=''})}
 let modoAfiliado=query.get('modo')==='afiliado'||!!query.get('cad')||(query.get('ref')==='afiliado'&&query.has('afiliado')),user=null;
 function termsData(){try{return JSON.parse(sessionStorage.getItem('uk_affiliate_terms_read_v1')||'null')||{}}catch{return {}}}
 function requireRead(d){const t=termsData();if(d.termosAceitos!=='true')throw Error('Confirme a leitura do regulamento oficial.');if(!t.token||!t.numeroVersao||!t.hash)throw Error('Abra o regulamento oficial, confirme a leitura e retorne ao formulário.');return {termosLeituraToken:t.token,termosNumeroVersao:t.numeroVersao,termosHash:t.hash}}
 function ensureAffiliateTerms(){const box=$('affiliateFields');if(!box)return null;box.hidden=false;box.innerHTML='<label>Chave Pix para receber comissões<input name="pix" required minlength="3"></label><p><a href="termos.html?retorno=afiliado">Ler o regulamento oficial</a></p><label><input type="checkbox" name="termosAceitos" value="true" required> Confirmo a leitura e a declaração eletrônica do regulamento oficial.</label>';return box}
 document.addEventListener('submit',event=>{if(!modoAfiliado||!['signupForm','upgradeForm'].includes(event.target?.id))return;const data=termsData();for(const [name,value] of Object.entries({termosLeituraToken:data.token||'',termosNumeroVersao:data.numeroVersao||'',termosHash:data.hash||''})){let input=event.target.querySelector(`[name="${name}"]`);if(!input){input=document.createElement('input');input.type='hidden';input.name=name;event.target.append(input)}input.value=value}},true);
 const status=(id,msg,err=false)=>{const e=$(id);e.textContent=msg;e.className='status'+(err?' error':'')};
 const button=(f,run)=>{f.addEventListener('submit',async ev=>{ev.preventDefault();const b=f.querySelector('button[type=submit],button:not([type])');b.disabled=true;try{await run(Object.fromEntries(new FormData(f).entries()))}catch(e){const el=f.parentElement.querySelector('.status');if(el)status(el.id,e.message,true)}finally{b.disabled=false}})};
 const show=id=>{for(const x of ['signupPanel','upgradePanel','recoveryPanel'])$(x).hidden=x!==id};
 function next(){const dest=query.get('retorno')||'index';const list={checkout:'checkout.html?origem=sacola',sacola:'sacola.html',carrinho:'carrinho.html','minha-conta':'minha-conta.html',afiliados:'afiliados.html',comissoes:'comissoes.html',campanhas:'campanhas.html',admin:'admin.html',index:'index.html'};location.href=UK.contextHref(list[dest]||'index.html')}
 async function requireAffiliateLogin(user,message){UK.setUser(user||null);try{sessionStorage.setItem('uk_cadastro_notice_v1',message)}catch{};await UK.sincronizarSacola().catch(()=>{});next()}
 if(query.has('cad')){try{const x=await UK.api('/api/uk/convite',{method:'POST',body:JSON.stringify({indicador:query.get('cad')})});$('refInfo').textContent='Convite de rede: '+x.patrocinador;$('refInfo').hidden=false}catch(e){status('signupMsg','Convite inválido: '+e.message,true)}}
 function pendingFavorites(){try{return JSON.parse(localStorage.getItem('uk_favoritos_pendentes_v1')||'[]')}catch{return []}}
 async function syncPendingFavorites(){if(!UK.auth())return;const ids=pendingFavorites(),rest=[];for(const id of ids){try{await UK.api('/api/vitrine/favoritos',{method:'POST',body:JSON.stringify({produtoId:id})})}catch{rest.push(id)}}try{rest.length?localStorage.setItem('uk_favoritos_pendentes_v1',JSON.stringify(rest)):localStorage.removeItem('uk_favoritos_pendentes_v1')}catch{}}
 async function loadLoginShowcase() {
  const grid = $('loginShowcaseGrid');
  try {
   const products = await UK.catalogoCompleto();
   const cards = document.createDocumentFragment();
   for (const product of products) {
    const card = UK.card(product);
    card.dataset.category = String(product.categoria ?? product.category ?? '');
    const sales = Number(product.vendidos ?? product.totalVendas);
    if (Number.isSafeInteger(sales) && sales > 0) {
     const label = sales === 1 ? ' vendido' : ' vendidos';
     card.querySelector('.recommend-details').append(UK.el('span', 'login-product-sales', sales.toLocaleString('pt-BR') + label));
    }
    cards.append(card);
   }
   grid.replaceChildren(cards);
   if (!products.length) grid.textContent = 'Nenhum produto disponível.';
  } catch (error) {
   grid.textContent = 'Não foi possível carregar a vitrine: ' + error.message;
  }
 }
 if(query.has('afiliado')||query.has('ref'))try{await UK.api('/api/uk/referencia',{method:'POST',body:JSON.stringify({ref:query.get('ref')||'',afiliado:query.get('afiliado')||'admin',origem:'loja'})})}catch(e){console.warn(e.message)}
 await UK.ready;user=UK.auth()?.user||null;window.addEventListener('uk:conta-autenticada',syncPendingFavorites);await syncPendingFavorites();loadLoginShowcase();
 const notice=query.get('cadastro')==='afiliado-ok'?(sessionStorage.getItem('uk_cadastro_notice_v1')||'Afiliado cadastrado com sucesso. Entre com seu próprio usuário e senha.'):'';if(notice){status('loginMsg',notice);try{sessionStorage.removeItem('uk_cadastro_notice_v1')}catch{}}
 if(user)$('currentProfile').textContent='Você está conectado como '+user.usuario+' ('+user.perfil+').';
 if(modoAfiliado&&user?.perfil==='afiliado'){location.href='afiliados.html';return}
 if(modoAfiliado){if(user&&user.perfil==='cliente'){show('upgradePanel');try{const s=await UK.api('/api/uk/afiliar/status');if(s.afiliacao?.status==='EM_ANALISE')status('upgradeMsg','Sua solicitação já está em análise pela Administração.')}catch{}}else show('signupPanel');$('signupTitle').textContent='Solicitar cadastro de afiliado';ensureAffiliateTerms()}
 if(query.get('modo')==='recuperar')show('recoveryPanel');
 $('toggleCadastro').onclick=()=>{modoAfiliado=false;show('signupPanel');$('signupTitle').textContent='Criar conta de cliente';$('affiliateFields').hidden=true;$('affiliateFields').replaceChildren()};
 $('toggleAfiliado').onclick=()=>{modoAfiliado=true;show(user&&user.perfil==='cliente'?'upgradePanel':'signupPanel');$('signupTitle').textContent='Solicitar cadastro de afiliado';ensureAffiliateTerms()};
 $('toggleRecuperar').onclick=()=>show('recoveryPanel');
 const cep=$('signupForm')?.querySelector('[name="cep"]');cep?.addEventListener('blur',async()=>{const value=cep.value.replace(/\D/g,'');if(!/^\d{8}$/.test(value))return;try{const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),4000);const r=await fetch('https://viacep.com.br/ws/'+value+'/json/',{signal:ctrl.signal});clearTimeout(timer);const d=await r.json();if(d.erro)return;for(const [name,value] of [['logradouro',d.logradouro],['bairro',d.bairro],['cidade',d.localidade],['uf',d.uf]]){const input=$('signupForm').querySelector('[name="'+name+'"]');if(input&&value&&!input.value)input.value=value}}catch{}});
 button($('loginForm'),async d=>{const r=await UK.api('/api/login',{method:'POST',body:JSON.stringify({...d,ref:query.get('ref')||'',afiliado:query.get('afiliado')||''})});if(r.trocarSenha){show('recoveryPanel');throw Error('Esta conta exige troca de senha; entre em contato com o suporte.')}UK.setUser(r.user);await UK.sincronizarSacola();if(r.user?.perfil==='afiliado'){try{sessionStorage.setItem('uk_ref_context_v2',JSON.stringify({ref:'',afiliado:r.user.usuario,expiraEm:Date.now()+15*86400000}))}catch{};const own=new URL('afiliados.html',location.href);own.searchParams.set('afiliado',r.user.usuario);location.href=UK.normalizeContextUrl(own.href);return}await UK.captureTracking();if(query.get('guardar'))await UK.guardarCarrinho(query.get('guardar'),'',1).catch(e=>{throw Error('Login realizado, mas o produto não foi guardado: '+e.message)});next()});
 button($('signupForm'),async d=>{if(modoAfiliado&&!d.pix)throw Error('Chave Pix obrigatória para afiliados.');if(modoAfiliado&&d.termosAceitos!=='true')throw Error('Aceite os termos do programa de afiliados.');d.perfil=modoAfiliado?'afiliado':'cliente';const r=await UK.api('/api/registrar',{method:'POST',body:JSON.stringify({...d,ref:query.get('ref')||'',afiliado:query.get('afiliado')||'',termosAceitos:d.termosAceitos==='true'})});if(modoAfiliado){await requireAffiliateLogin(r.user,'Cadastro realizado com sucesso. Sua solicitação está em análise pela Central. Entre após a decisão administrativa.');return}UK.setUser(r.user);await UK.captureTracking();await UK.sincronizarSacola();location.href=UK.contextHref('minha-conta.html')});
 button($('upgradeForm'),async d=>{const r=await UK.api('/api/uk/afiliar',{method:'POST',body:JSON.stringify({...d,ref:query.get('ref')||'',afiliado:query.get('afiliado')||'',termosAceitos:true})});await requireAffiliateLogin(r.user,'Cadastro recebido. Sua solicitação está em análise pela Central.');return});
 button($('recoveryRequestForm'),async d=>{
  const result=await UK.api('/api/uk/recuperacao/solicitar',{method:'POST',body:JSON.stringify(d)});
  status('recoveryRequestMsg',result.mensagem);
 });
 button($('recoveryForm'),async d=>{await UK.api('/api/uk/recuperacao/trocar',{method:'POST',body:JSON.stringify(d)});status('loginMsg','Senha alterada. Entre novamente com sua nova senha.');$('recoveryForm').reset();$('loginForm').querySelector('[name=identificador]').value=d.usuario;show('')});
})();
