'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const money = value => Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const text = value => String(value ?? '');
  const setStatus = (message, error = false) => {
    const target = $('operationStatus');
    if (target) { target.textContent = message; target.style.color = error ? '#b42318' : ''; }
  };
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const currentTestItems = () => (window.UK?.sacola?.() || []).filter(item => window.UK.ehProdutoTeste(item.produtoId));

  function renderPanel() {
    let panel = $('simulationControls');
    if (!panel) {
      panel = document.createElement('section');
      panel.id = 'simulationControls';
      panel.className = 'simulation-controls';
      const host = document.querySelector('.summary-panel .panel-content');
      if (host) host.append(panel);
    }
    if (!panel) return null;
    panel.hidden = false;
    panel.innerHTML = '';
    const title = document.createElement('strong');
    title.textContent = 'COMPRA SIMULADA — UTI LIKE';
    const note = document.createElement('p');
    note.textContent = 'Produto Teste validado pelo servidor. Nenhum pagamento, pedido operacional ou comissão financeira será criado.';
    const rates = document.createElement('div');
    rates.className = 'simulation-rates';
    rates.innerHTML = '<label>Percentual hipotético — vendedor direto <input id="testRate1" type="number" min="0" max="100" step="0.01" inputmode="decimal"></label>'
      + '<label>Percentual hipotético — patrocinador <input id="testRate2" type="number" min="0" max="100" step="0.01" inputmode="decimal"></label>'
      + '<label>Percentual hipotético — segundo patrocinador <input id="testRate3" type="number" min="0" max="100" step="0.01" inputmode="decimal"></label>';
    const help = document.createElement('small');
    help.textContent = 'Deixe os percentuais vazios para testar somente a identificação da rede. Valores informados são apenas desta simulação.';
    const result = document.createElement('pre');
    result.id = 'testSimulationResult';
    result.style.cssText = 'white-space:pre-wrap;overflow:auto';
    panel.append(title, note, rates, help, result);
    return panel;
  }

  function showResult(data) {
    const modal = $('demoModal');
    if (!modal) return;
    const heading = modal.querySelector('h2');
    const paragraph = modal.querySelector('p');
    if (heading) heading.textContent = 'Pagamento simulado aprovado — ambiente de teste';
    if (paragraph) paragraph.textContent = 'Esta é uma compra de teste da Uti Like. Nenhum pagamento real foi realizado.';
    const receipt = $('modalReceipt');
    if (receipt) {
      receipt.textContent = [
        `Simulação: ${text(data.id)}`,
        `Evento: ${text(data.event)}`,
        `Produto: Produto Teste · ${data.produto?.quantidade || 0} unidade(s)`,
        `Total: ${money(data.produto?.total)}`,
        `Afiliado identificado: ${text(data.atribuicao?.afiliado || 'admin')}`,
        `Cadeia reconhecida: ${(data.atribuicao?.cadeia || []).map(item => item.usuario).join(' → ') || 'Central'}`,
        data.comissoesTeste ? `Comissões hipotéticas: ${JSON.stringify(data.comissoesTeste.resultado)}` : 'Comissões não configuradas; somente a rede foi identificada.'
      ].join('\n');
    }
    modal.classList.add('open');
    const result = $('testSimulationResult');
    if (result) result.textContent = JSON.stringify(data, null, 2);
  }

  async function runSimulation() {
    const items = currentTestItems();
    if (!items.length) return setStatus('Adicione o Produto Teste à sacola antes de finalizar.', true);
    const values = [1, 2, 3].map(level => $(`testRate${level}`)?.value.trim() || '');
    const hasRates = values.some(Boolean);
    let taxasHipoteticas;
    if (hasRates) {
      if (values.some(value => value === '')) return setStatus('Preencha os três percentuais hipotéticos ou deixe todos vazios.', true);
      const numbers = values.map(Number);
      if (numbers.some(value => !Number.isFinite(value) || value < 0 || value > 100) || numbers.reduce((sum, value) => sum + value, 0) > 100) return setStatus('Os percentuais hipotéticos são inválidos.', true);
      taxasHipoteticas = { taxaComissao: numbers[0], taxaPatrocinador: numbers[1], taxaAvo: numbers[2] };
    }
    const buttons = [$('finishBtn'), $('mobileFinish')].filter(Boolean);
    buttons.forEach(button => { button.disabled = true; });
    try {
      const response = await fetch('/api/checkout-uk/simulacao', {
        method: 'POST', credentials: 'same-origin', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itens: [{ produtoId: 'produto-teste', quantidade: items.reduce((sum, item) => sum + Number(item.quantidade || 0), 0) }],
          chaveIdempotencia: uuid(),
          ref: window.UK.tracking().get('ref') || '',
          afiliado: window.UK.tracking().get('afiliado') || '',
          ...(taxasHipoteticas ? { taxasHipoteticas } : {})
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.erro || `Falha HTTP ${response.status}`);
      setStatus(data.mensagem);
      showResult(data);
    } catch (error) {
      setStatus(error.message, true);
    } finally {
      buttons.forEach(button => { button.disabled = false; });
    }
  }

  async function init() {
    await window.UK?.ready;
    const profile = await fetch('/api/checkout-uk/perfil', { credentials: 'same-origin', cache: 'no-store' }).then(response => response.ok ? response.json() : null).catch(() => null);
    const authorized = profile?.modoTeste === true && profile?.perfil?.perfil === 'admin' && currentTestItems().length > 0;
    const panel = $('simulationControls');
    if (!authorized) {
      if (panel) panel.hidden = true;
      return;
    }
    renderPanel();
    [$('finishBtn'), $('mobileFinish')].filter(Boolean).forEach(button => {
      button.disabled = false;
      button.onclick = runSimulation;
    });
    setStatus('Compra simulada autorizada no ambiente local. Confira os dados antes de finalizar.');
  }

  function ensureLegacyPanel() {
    if ($('simulationControls')) return;
    const host = document.querySelector('.summary-panel .panel-content');
    if (!host) return;
    const panel = document.createElement('section');
    panel.id = 'simulationControls';
    panel.className = 'simulation-controls';
    panel.hidden = true;
    panel.innerHTML = '<input id="testLevel1"><input id="testRate1"><input id="testRate2"><input id="testRate3"><button id="authorizeTestPayment" type="button">Preparar simulação</button><pre id="testSimulationResult"></pre>';
    host.append(panel);
  }

  ensureLegacyPanel();
  document.addEventListener('DOMContentLoaded', () => setTimeout(() => init().catch(error => setStatus(error.message, true)), 0));
})();
