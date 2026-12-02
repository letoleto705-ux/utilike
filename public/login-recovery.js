'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const panel = $('recoveryPanel');
  const request = $('recoveryRequestForm');
  const verify = $('recoveryVerifyForm');
  const reset = $('recoveryForm');
  const cancel = $('recoveryCancel');
  const restart = $('recoveryRestart');
  const enter = $('recoveryLogin');
  const status = $('recoveryStatus');
  const messages = {
    inicial: '',
    aguardando: 'Sua solicitação está em análise. Aguarde a Administração da Uti Like autorizar a recuperação de acesso.',
    autorizada: 'Informe o código recebido pelo canal verificado.',
    validada: 'Código validado com sucesso.',
    concluida: 'Senha redefinida com sucesso! Você já pode acessar sua conta utilizando a nova senha.',
    rejeitada: 'A solicitação foi encerrada pela Administração.',
    expirada: 'A solicitação expirou. Solicite uma nova recuperação.',
    cancelada: 'A solicitação foi cancelada.'
  };
  let timer, busy = false, current = 'inicial';

  function message(value, error = false) {
    status.textContent = value;
    status.classList.toggle('error', error);
  }
  function showForm(form, enabled) {
    if (!enabled && !form.hidden) form.reset();
    form.hidden = !enabled;
    for (const control of form.querySelectorAll('input, button, fieldset')) control.disabled = !enabled;
  }
  function render(data) {
    if (!(data.estado in messages)) return;
    current = data.estado;
    showForm(request,current==='inicial');
    showForm(verify,current==='autorizada');
    showForm(reset,current==='validada');
    $('recoveryUser').value = current==='autorizada' ? data.usuario || '' : '';
    cancel.hidden = !['aguardando','autorizada','validada'].includes(current);
    restart.hidden = !['rejeitada','expirada','cancelada'].includes(current);
    enter.hidden = current!=='concluida';
    if (current==='concluida') $('loginForm').reset();
    message(data.mensagem || messages[current]);
  }
  function schedule() {
    clearTimeout(timer);
    if (!panel.hidden && !document.hidden && !['inicial','concluida','rejeitada','expirada','cancelada'].includes(current)) {
      timer=setTimeout(refresh,15000);
    }
  }
  async function refresh() {
    if (panel.hidden || document.hidden || busy) return;
    busy=true;
    try {
      const data=await UK.api('/api/uk/recuperacao/estado');
      if (data.estado!==current) render(data);
    } catch (error) { message(error.message,true); }
    finally { busy=false; schedule(); }
  }
  async function operate(route,payload,button) {
    if (busy) return;
    busy=true;
    button.disabled=true;
    try {
      const data=await UK.api('/api/uk/recuperacao/'+route,{method:'POST',body:JSON.stringify(payload)});
      render(data);
    } catch (error) {
      if (route==='verificar') {
        verify.reset();
        try { render(await UK.api('/api/uk/recuperacao/estado')); } catch {}
      }
      message(error.message,true);
    } finally {
      button.disabled=button.closest('form')?.hidden === true;
      busy=false;
      schedule();
    }
  }
  for (const [form,route] of [[request,'solicitar'],[verify,'verificar'],[reset,'trocar']]) {
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const payload=Object.fromEntries(new FormData(form));
      if (route==='trocar' && payload.novaSenha!==payload.confirmacaoSenha) {
        message('As senhas precisam ser iguais.',true);
        return;
      }
      operate(route,payload,form.querySelector('button[type="submit"]'));
    });
  }
  for (const button of [cancel,restart]) button.onclick=()=>operate('cancelar',{},button);
  enter.onclick=()=>{
    panel.hidden=true;
    $('loginForm').querySelector('[name="identificador"]').focus();
  };
  document.addEventListener('visibilitychange',()=>{clearTimeout(timer);refresh()});
  window.UtiLikeRecovery={open:refresh};
})();
