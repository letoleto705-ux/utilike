'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const money = n => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

  async function api(path, options = {}) {
    const response = await fetch(path, {
      ...options,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
    });
    let data = {};
    try { data = await response.json(); } catch (_) {}
    if (!response.ok) throw new Error(data.erro || `Erro HTTP ${response.status}`);
    return data;
  }

  function status(id, message, error = false) {
    const node = $(id);
    if (node) {
      node.textContent = message;
      node.style.color = error ? '#b42318' : '#08764f';
    }
  }

  document.querySelectorAll('[data-tab]').forEach(button => {
    button.addEventListener('click', () => {
      document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b === button));
      document.querySelectorAll('.coupon-panel').forEach(panel => {
        const active = panel.id === `tab-${button.dataset.tab}`;
        panel.hidden = !active;
        panel.classList.toggle('active', active);
      });
      if (button.dataset.tab === 'cadastrados') loadCoupons();
      if (button.dataset.tab === 'distribuir') loadDistribution();
    });
  });

  const syncBenefitFields = () => {
    const type = $('tipoBeneficio').value;
    const percentage = type === 'frete_percentual' || type === 'produto_percentual';
    const fixed = type === 'frete_valor' || type === 'frete_reduzido' || type === 'produto_valor';
    $('percentLabel').hidden = !percentage;
    $('valorLabel').hidden = percentage || (!fixed);
  };
  $('tipoBeneficio').addEventListener('change', syncBenefitFields);
  syncBenefitFields();

  $('fretesForm').addEventListener('submit', async event => {
    event.preventDefault();
    try {
      await api('/api/cupons/fretes/configurar', {
        method: 'POST',
        body: JSON.stringify({ modalidades:[{
          modalidade:$('freteModalidade').value,
          nome:$('freteNome').value,
          ativo:$('freteAtivo').checked,
          referencia:Number($('freteReferencia').value || 0),
          subsidio:Number($('freteSubsidio').value || 0),
          custoInterno:$('freteCusto').value === '' ? null : Number($('freteCusto').value),
          observacao:$('freteObservacao').value
        }] })
      });
      status('fretesStatus', 'Modalidade de frete salva.');
    } catch (error) { status('fretesStatus', error.message, true); }
  });

  $('couponForm').addEventListener('submit', async event => {
    event.preventDefault();
    try {
      const type = $('tipoBeneficio').value;
      const generated = $('codigoCupom').value.trim() === '';
      await api('/api/cupons/admin/campanhas', {
        method: 'POST',
        body: JSON.stringify({
          nomeCampanha:$('nomeCampanha').value,
          nomeComercial:$('nomeComercial').value,
          codigo:$('codigoCupom').value,
          gerarCodigo:generated,
          tipoBeneficio:type,
          valor:type === 'frete_valor' || type === 'frete_reduzido' || type === 'produto_valor' ? Number($('valorBeneficio').value) : null,
          percentual:type === 'frete_percentual' || type === 'produto_percentual' ? Number($('percentualBeneficio').value) : null,
          compraMinima:Number($('compraMinima').value || 0),
          descontoMaximo:$('descontoMaximo').value === '' ? null : Number($('descontoMaximo').value),
          quantidadeTotal:$('quantidadeTotal').value === '' ? null : Number($('quantidadeTotal').value),
          limitePorCliente:Number($('limitePorCliente').value || 0),
          limiteUtilizacoesCliente:Number($('limiteUsos').value || 0),
          publicoBeneficiado:$('publico').value,
          distribuicao:$('distribuicao').value,
          status:$('status').value,
          orcamentoMaximo:$('orcamento').value === '' ? null : Number($('orcamento').value),
          inicioEm:$('dataInicio').value ? new Date($('dataInicio').value).toISOString() : null,
          terminoEm:$('dataTermino').value ? new Date($('dataTermino').value).toISOString() : null,
          vigenciaIndeterminada:$('vigenciaIndeterminada').checked,
          acumula:$('acumula').checked,
          quantidadeCompras:$('quantidadeCompras').value === '' ? null : Number($('quantidadeCompras').value),
          diasInatividade:$('diasInatividade').value === '' ? null : Number($('diasInatividade').value),
          descricao:$('descricao').value,
          condicoes:$('condicoes').value
        })
      });
      status('criarStatus', 'Campanha salva.');
      event.target.reset();
      syncBenefitFields();
      loadCoupons();
    } catch (error) { status('criarStatus', error.message, true); }
  });

  let campaigns = [];
  async function loadCoupons() {
    try {
      const data = await api(`/api/cupons/admin/campanhas?busca=${encodeURIComponent($('buscaCupom').value || '')}&limit=25`);
      campaigns = data.itens || [];
      $('couponList').innerHTML = campaigns.length ? campaigns.map(c => `
        <article class="coupon-card">
          <div><h3>${esc(c.nome_comercial)}</h3><p><strong>${esc(c.codigo)}</strong> · ${esc(c.tipo_beneficio)} · ${esc(c.publicacao_status)}</p><p>Concedidos: ${Number(c.concedido || 0)} · Reservados: ${Number(c.reservado || 0)} · Utilizados: ${Number(c.utilizado || 0)}</p></div>
          <div class="coupon-actions">
            <button type="button" data-coupon-action="publish" data-id="${esc(c.id)}">${c.publicacao_status === 'ativo' ? 'Desativar' : 'Publicar'}</button>
            <button type="button" data-coupon-action="archive" data-id="${esc(c.id)}">Arquivar</button>
            <button type="button" data-coupon-action="duplicate" data-id="${esc(c.id)}">Duplicar</button>
          </div>
        </article>`).join('') : '<p>Nenhuma campanha cadastrada.</p>';
      await loadDistribution();
    } catch (error) {
      $('couponList').innerHTML = `<p class="status" style="color:#b42318">${esc(error.message)}</p>`;
    }
  }

  $('buscarCupom').addEventListener('click', loadCoupons);
  $('couponList').addEventListener('click', async event => {
    const button = event.target.closest('[data-coupon-action]');
    if (!button) return;
    const campaign = campaigns.find(c => c.id === button.dataset.id);
    if (!campaign) return;
    try {
      if (button.dataset.couponAction === 'publish') {
        await api(`/api/cupons/admin/campanhas/${encodeURIComponent(campaign.id)}`, { method:'PATCH', body:JSON.stringify({ status:campaign.publicacao_status === 'ativo' ? 'desativado' : 'ativo' }) });
      } else if (button.dataset.couponAction === 'archive') {
        await api(`/api/cupons/admin/campanhas/${encodeURIComponent(campaign.id)}`, { method:'PATCH', body:JSON.stringify({ status:'arquivado' }) });
      } else if (button.dataset.couponAction === 'duplicate') {
        const copy = { ...campaign,
          nomeCampanha:`${campaign.nome_campanha} - cópia`,
          nomeComercial:`${campaign.nome_comercial} - cópia`,
          codigo:'',
          gerarCodigo:true,
          tipoBeneficio:campaign.tipo_beneficio,
          status:'rascunho',
          distribuicao:campaign.distribuicao,
          valor:campaign.valor_cents == null ? null : Number(campaign.valor_cents)/100,
          percentual:campaign.percentual == null ? null : Number(campaign.percentual),
          compraMinima:Number(campaign.compra_minima_cents||0)/100
        };
        await api('/api/cupons/admin/campanhas', { method:'POST', body:JSON.stringify(copy) });
      }
      await loadCoupons();
    } catch (error) { status('criarStatus', error.message, true); }
  });

  async function loadDistribution() {
    try {
      if (!campaigns.length) {
        const data = await api('/api/cupons/admin/campanhas?limit=100');
        campaigns = data.itens || [];
      }
      $('distributionCampaign').innerHTML = campaigns.length
        ? campaigns.map(c => `<option value="${esc(c.id)}">${esc(c.nome_comercial)} (${esc(c.codigo)})</option>`).join('')
        : '<option value="">Nenhuma campanha cadastrada</option>';
    } catch (error) { status('distributionStatus', error.message, true); }
  }

  $('distributionForm').addEventListener('submit', async event => {
    event.preventDefault();
    const users = $('distributionUsers').value.split(/\r?\n/).map(v => v.trim()).filter(Boolean).map(usuario => ({ usuario, perfil:'cliente' }));
    try {
      const r = await api(`/api/cupons/admin/campanhas/${encodeURIComponent($('distributionCampaign').value)}/distribuir`, { method:'POST', body:JSON.stringify({ usuarios:users }) });
      status('distributionStatus', `${r.concedidos} benefício(s) distribuído(s).`);
    } catch (error) { status('distributionStatus', error.message, true); }
  });

  loadCoupons();
})();
