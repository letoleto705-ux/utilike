'use strict';
(async () => {
  try {
    await UK.ready;
    if (UK.auth()?.user?.perfil !== 'admin') return;
    const root = document.getElementById('paymentCentral');
    if (!root) return;
    let page = 1, limit = 25, cycle = '', query = '', state = '';
    const money = n => UK.money(n);
    const esc = value => String(value ?? '');
    const load = async () => {
      const params = new URLSearchParams({ page, limit, q: query, situacao: state });
      if (cycle) params.set('ciclo', cycle);
      const data = await UK.api('/api/afiliados-finance/admin/central?' + params);
      root.replaceChildren();
      if (!data.ciclo) { root.append(UK.el('p', 'muted', 'Nenhum ciclo financeiro foi aberto.')); return; }
      const heading = UK.el('h2', '', 'Central de Pagamentos');
      const info = UK.el('p', 'tiny muted', `Ciclo: ${data.ciclo.inicio} a ${data.ciclo.fim} · Situação: ${data.ciclo.estado} · Prazo: ${data.ciclo.pagamentoPrevisto || 'não definido'}`);
      const filters = document.createElement('div'); filters.className = 'grid';
      const search = document.createElement('input'); search.placeholder = 'Buscar por nome, @usuário ou ID'; search.value = query;
      const status = document.createElement('select'); [['', 'Todas as situações'], ['AGUARDANDO_PAGAMENTO', 'Aguardando pagamento'], ['PAGO', 'Pagos']].forEach(([value, label]) => { const o = document.createElement('option'); o.value = value; o.textContent = label; o.selected = value === state; status.append(o); });
      const apply = UK.el('button', 'alt', 'Filtrar'); apply.type = 'button';
      apply.onclick = () => { query = search.value.trim(); state = status.value; page = 1; load().catch(showError); };
      filters.append(UK.el('label', '', 'Pesquisa'), search, UK.el('label', '', 'Situação'), status, apply);
      const kpis = document.createElement('div'); kpis.className = 'rows'; const summary = data.resumo || {};
      [['Afiliados aptos', summary.quantidade], ['Aguardando pagamento', summary.aguardando], ['Valor ainda não pago', money(summary.valor_aguardando)], ['Pagamentos confirmados', summary.confirmados], ['Total registrado como pago', money(summary.valor_pago)]].forEach(([label, value]) => kpis.append(UK.el('div', 'entry', `${label}: ${value ?? 0}`)));
      const list = document.createElement('div'); list.className = 'rows';
      for (const row of data.pagamentos || []) {
        const item = UK.el('article', 'entry'); item.classList.toggle('payment-confirmed', row.situacao === 'PAGO');
        const title = UK.el('strong', '', `${row.nome} · @${row.usuario}`);
        const details = UK.el('span', 'tiny muted', `Ciclo ${row.cicloChave} · Direta ${money(row.direta)} · Indireta ${money(row.indireta)} · Extra ${money(row.extra)} · Total ${money(row.total)}`);
        item.append(title, details);
        if (row.pix) { const pix = document.createElement('div'); pix.className = 'tiny'; pix.textContent = `Chave Pix: ${esc(row.pix)}`; const copy = UK.el('button', 'alt', 'Copiar chave Pix'); copy.type = 'button'; copy.onclick = async () => { await navigator.clipboard.writeText(row.pix); copy.textContent = 'Chave copiada'; }; pix.append(' ', copy); item.append(pix); }
        if (row.situacao === 'PAGO') item.append(UK.el('span', 'status success', '✓ Pago — confirmado pela Central'));
        else if (row.pagamentoId) { const confirmButton = UK.el('button', '', 'Pagamento efetuado'); confirmButton.type = 'button'; confirmButton.onclick = async () => { if (!window.confirm(`Confirmar pagamento Pix de ${money(row.total)} para ${row.nome}?`)) return; try { await UK.api('/api/afiliados-finance/admin/pagamentos/' + encodeURIComponent(row.pagamentoId) + '/confirmar', { method: 'POST', body: JSON.stringify({}) }); await load(); } catch (error) { showError(error); } }; item.append(confirmButton); }
        else { const prepare = UK.el('button', 'alt', 'Preparar pagamento'); prepare.type = 'button'; prepare.onclick = async () => { try { await UK.api('/api/afiliados-finance/admin/pagamentos', { method: 'POST', body: JSON.stringify({ afiliadoUsuario: row.usuario, cicloChave: row.cicloChave }) }); await load(); } catch (error) { showError(error); } }; item.append(prepare); }
        list.append(item);
      }
      const pagination = document.createElement('div'); pagination.className = 'links';
      const previous = UK.el('button', 'alt', 'Anterior'); previous.disabled = page <= 1; previous.onclick = () => { page--; load().catch(showError); };
      const next = UK.el('button', 'alt', 'Próxima'); next.disabled = page * limit >= Number(data.total || 0); next.onclick = () => { page++; load().catch(showError); };
      pagination.append(previous, UK.el('span', 'tiny muted', `Página ${page} · ${data.total || 0} registros`), next);
      root.append(heading, info, filters, kpis, list, pagination);
    };
    const showError = error => { root.replaceChildren(UK.el('p', 'status error', 'Central indisponível: ' + error.message)); };
    document.querySelector('[data-admin-panel="admin-panel-pagamentos"]')?.addEventListener('click', () => load().catch(showError), { once: true });
    await load();
  } catch (error) { console.warn('Central de pagamentos indisponível', error); }
})();
