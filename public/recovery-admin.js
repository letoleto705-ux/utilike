'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const labels = {
    aguardando: 'Aguardando análise', autorizada: 'Código emitido',
    validada: 'Código validado', concluida: 'Senha redefinida',
    rejeitada: 'Rejeitada', expirada: 'Expirada', cancelada: 'Cancelada'
  };
  const list = $('recoveryAdminList');
  const panel = $('admin-panel-recuperacao');
  const status = $('recoveryAdminStatus');
  let busy = false;

  function clearCode() {
    $('secretCode').textContent='';
    $('issuedCode').hidden=true;
  }
  function report(message,error=false) {
    status.textContent=message;
    status.classList.toggle('error',error);
  }
  function button(label, action) {
    const control=UK.el('button','alt',label);
    control.type='button';
    control.onclick=action;
    return control;
  }
  async function load() {
    const {solicitacoes}=await UK.api('/api/uk/recuperacao/solicitacoes');
    list.replaceChildren();
    if (!solicitacoes.length) list.textContent='Nenhuma solicitação registrada.';
    for (const item of solicitacoes) {
      const row=UK.el('article','entry');
      const date=new Date(item.data).toLocaleString('pt-BR');
      row.append(UK.el('strong','',item.usuario+' · '+item.perfil+' · '+labels[item.estado]),
        UK.el('p','tiny','Solicitação '+item.id+' · '+date));
      if (['aguardando','autorizada'].includes(item.estado)) {
        const details=UK.el('div','entry');
        details.hidden=true;
        details.append(UK.el('p','', 'E-mail: '+item.email+' · Telefone: '+item.telefone),
          button(item.estado==='autorizada'?'Invalidar e emitir outro código':'Autorizar e gerar código',()=>decide(item,'autorizar')),
          button('Rejeitar solicitação',()=>decide(item,'rejeitar')));
        row.append(button('Analisar',async()=>{
          if (busy) return;
          try {
            busy=true;
            clearCode();
            await UK.api('/api/uk/recuperacao/decidir',{method:'POST',body:JSON.stringify({id:item.id,acao:'analisar'})});
            details.hidden=false;
          } catch(error) { report(error.message,true); }
          finally { busy=false; }
        }),details);
      }
      const history=UK.el('details');
      history.append(UK.el('summary','','Histórico'));
      const events=UK.el('ul');
      for (const entry of item.historico || []) {
        events.append(UK.el('li','tiny',entry.acao.replaceAll('_',' ')+' · '+new Date(entry.em).toLocaleString('pt-BR')+
          (entry.administrador?' · '+entry.administrador:'')));
      }
      history.append(events);
      row.append(history);
      list.append(row);
    }
  }

  async function decide(item,acao) {
    if (busy) return;
    const confirmed=confirm(acao==='autorizar'
      ? 'Você confirmou a identidade do titular usando um contato cadastrado anteriormente?'
      : 'Confirma a rejeição desta solicitação?');
    if (!confirmed) return;
    busy=true;
    clearCode();
    try {
      const result=await UK.api('/api/uk/recuperacao/decidir',{method:'POST',body:JSON.stringify({
        id:item.id,acao,identidadeConfirmada:acao==='autorizar'
      })});
      if (result.codigo) {
        $('secretCode').textContent=result.codigo;
        $('issuedCode').hidden=false;
      }
      report(acao==='autorizar'?'Código emitido. Entregue pelo canal verificado.':'Solicitação rejeitada.');
      await load();
    } catch(error) { report(error.message,true); }
    finally { busy=false; }
  }

  function refresh() {
    clearCode();
    load().catch(error=>report(error.message,true));
  }
  $('recoveryCodeDismiss').onclick=clearCode;
  $('recoveryAdminRefresh').onclick=refresh;
  new MutationObserver(()=>{
    if(panel.hidden)clearCode();
    else refresh();
  }).observe(panel,{attributes:true,attributeFilter:['hidden']});
  if (!panel.hidden) refresh();
})();
