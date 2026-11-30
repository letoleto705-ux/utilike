'use strict';
(async () => {
  const $ = id => document.getElementById(id);
  const money = value => UK.money(value);
  const formatDate = value => {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? date.toLocaleString('pt-BR', { timeZone: 'America/Recife' }) : String(value);
  };
  try {
    await UK.ready;
    const user = UK.auth()?.user;
    if (!user || !['afiliado', 'admin'].includes(user.perfil)) {
      location.replace('login.html?retorno=afiliados');
      return;
    }
    const params = new URLSearchParams(location.search);
    const type = params.get('tipo') === 'rede' ? 'rede' : 'direta';
    $('directSection').hidden = type !== 'direta';
    $('networkSection').hidden = type !== 'rede';
    $('detailTitle').textContent = type === 'rede' ? 'Detalhes das comissões da rede' : 'Detalhes das comissões diretas';

    const performance = await UK.api('/api/afiliados-finance/desempenho');
    $('detailCycle').textContent = `Período vigente: ${formatDate(performance.ciclo.inicio)} a ${formatDate(performance.ciclo.fim)}`;

    if (type === 'direta') {
      let situation = 'concluidas', page = 1, query = '';
      const renderOrders = data => {
        const target = $('directOrders');
        target.replaceChildren();
        if (!data.registros?.length) {
          const empty = situation === 'pendentes' ? 'Você ainda não possui comissões pendentes neste período.'
            : situation === 'canceladas' ? 'Nenhuma comissão cancelada encontrada.'
            : 'Você ainda não possui comissões concluídas neste período.';
          target.append(UK.el('p', 'muted', empty));
        }
        for (const item of data.registros || []) {
          const card = UK.el('article', 'commission-order-card');
          if (item.imagem) {
            const image = document.createElement('img');
            image.src = item.imagem;
            image.alt = '';
            image.loading = 'lazy';
            card.append(image);
          } else {
            card.append(UK.el('div', 'commission-order-placeholder', 'Sem imagem'));
          }
          const info = UK.el('div');
          info.append(UK.el('h3', '', item.produtoNome || 'Produto não identificado'));
          info.append(UK.el('span', 'tiny muted', `Pedido ${item.pedidoId || 'não informado'} · Quantidade deste item ${item.quantidade || 1} · Total do pedido ${item.quantidadeTotalPedido || 1}`));
          info.append(document.createElement('br'));
          info.append(UK.el('span', 'tiny muted', `Pedido realizado em ${formatDate(item.dataPedido)}`));
          const value = UK.el('div', 'commission-order-value');
          value.append(UK.el('strong', '', money(item.valorComissao)));
          value.append(UK.el('span', 'tiny muted', situation === 'canceladas' ? 'Situação cancelada' : String(item.situacao || 'Não informado')));
          card.append(info, value);
          target.append(card);
        }
        const total = Number(data.total || 0), pages = Math.max(1, Math.ceil(total / 25));
        const pagination = $('directPagination');
        pagination.replaceChildren();
        const previous = UK.el('button', 'alt', 'Anterior'), next = UK.el('button', 'alt', 'Próxima');
        previous.disabled = page <= 1; next.disabled = page >= pages;
        previous.onclick = () => { page--; load(); }; next.onclick = () => { page++; load(); };
        pagination.append(previous, UK.el('span', 'tiny muted', `Página ${page} de ${pages} · ${total} registros · ${total ? (((page - 1) * 25) + 1) : 0}–${Math.min(page * 25, total)}`), next);
      };
      const load = async () => {
        $('directOrders').replaceChildren(UK.el('p', 'muted', 'Consultando comissões diretas...'));
        try {
          const data = await UK.api(`/api/afiliados-finance/diretas?situacao=${encodeURIComponent(situation)}&q=${encodeURIComponent(query)}&page=${page}&limit=25&periodo=${encodeURIComponent(performance.ciclo.chave)}`);
          renderOrders(data);
        } catch (error) { $('directOrders').replaceChildren(UK.el('p', 'muted', 'Não foi possível consultar estas comissões.')); }
      };
      document.querySelectorAll('[data-situation]').forEach(button => button.onclick = () => {
        situation = button.dataset.situation; page = 1;
        document.querySelectorAll('[data-situation]').forEach(b => b.setAttribute('aria-selected', String(b === button)));
        load();
      });
      $('directSearchButton').onclick = () => { query = $('directSearch').value.trim(); page = 1; load(); };
      await load();
    } else {
      let level = 1, page = 1, query = '', requestId = 0;
      const renderNetwork = data => {
        $('networkRows').replaceChildren();
        if (!data.afiliados?.length) $('networkRows').append(UK.el('p', 'muted', level === 1 ? 'Nenhum filho encontrado neste nível.' : 'Nenhum neto encontrado neste nível.'));
        for (const item of data.afiliados || []) {
          const row = UK.el('article', 'entry commission-network-row');
          row.append(UK.el('div', '', `${item.nome || item.usuario} · @${item.usuario}`));
          const values = UK.el('div', 'commission-network-values');
          values.append(UK.el('strong', '', `Comissão gerada: ${money(item.comissaoApta || item.comissaoGerada || 0)}`));
          if (Number(item.comissaoAcumulada || 0) > 0) values.append(UK.el('span', 'tiny muted', `Aguardando Meta B: ${money(item.comissaoAcumulada)}`));
          row.append(values); $('networkRows').append(row);
        }
        const totals = data.subtotais || {};
        $('networkTotals').replaceChildren(
          UK.el('div', 'entry', `Subtotal nível ${level}: ${money(level === 1 ? totals.aptas : totals.aptas)}`),
          UK.el('div', 'entry', `Aguardando liberação: ${money(totals.acumuladas || 0)}`),
          UK.el('div', 'entry', `Total geral da rede no período: ${money((totals.aptas || 0) + (totals.acumuladas || 0))}`)
        );
        const total = Number(data.total || 0), pages = Math.max(1, Math.ceil(total / 25));
        $('networkPagination').replaceChildren();
        const previous = UK.el('button', 'alt', 'Anterior'), next = UK.el('button', 'alt', 'Próxima');
        previous.disabled = page <= 1; next.disabled = page >= pages;
        previous.onclick = () => { page--; loadNetwork(); }; next.onclick = () => { page++; loadNetwork(); };
        $('networkPagination').append(previous, UK.el('span', 'tiny muted', `Página ${page} de ${pages} · ${total} registros · ${total ? (((page - 1) * 25) + 1) : 0}–${Math.min(page * 25, total)}`), next);
      };
      const loadNetwork = async () => {
        const current = ++requestId;
        $('networkRows').replaceChildren(UK.el('p', 'muted', 'Consultando esta parte da rede...'));
        try {
          const data = await UK.api(`/api/afiliados-finance/rede?nivel=${level}&q=${encodeURIComponent(query)}&page=${page}&limit=25&periodo=${encodeURIComponent(performance.ciclo.chave)}`);
          if (current === requestId) renderNetwork(data);
        } catch (_) { if (current === requestId) $('networkRows').replaceChildren(UK.el('p', 'muted', 'Não foi possível consultar esta parte da rede.')); }
      };
      document.querySelectorAll('[data-level]').forEach(button => button.onclick = () => {
        level = Number(button.dataset.level); page = 1;
        document.querySelectorAll('[data-level]').forEach(b => b.setAttribute('aria-selected', String(b === button)));
        loadNetwork();
      });
      $('networkSearchButton').onclick = () => { query = $('networkSearch').value.trim(); page = 1; loadNetwork(); };
      await loadNetwork();
    }
    $('detailFeedback').replaceChildren();
  } catch (error) {
    $('detailFeedback').textContent = 'Não foi possível abrir os detalhes das comissões.';
  }
})();
