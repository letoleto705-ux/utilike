'use strict';
(async () => {
  try {
    await UK.ready;
    if (!['afiliado', 'admin'].includes(UK.auth()?.user?.perfil)) return;
    const target = document.getElementById('network'), children = document.getElementById('networkChildren'), grandchildren = document.getElementById('networkGrandchildren'), pagination = document.getElementById('networkPagination');
    if (!target || !children || !grandchildren) return;
    let level = 1, page = 1, total = 0, requestId = 0;
    const render = data => {
      total = Number(data.total || 0); target.replaceChildren();
      if (!data.afiliados?.length) { target.append(UK.el('p', 'muted', level === 1 ? 'Nenhum filho direto.' : 'Nenhum neto encontrado.')); }
      for (const item of data.afiliados || []) { const row = UK.el('div', 'entry'); const relative = level === 1 ? '1º nível' : '2º nível'; const sponsor = item.patrocinador_nome || item.patrocinador_usuario || 'não informado'; row.append(UK.el('strong', '', item.nome || item.usuario), UK.el('span', 'tiny muted', relative + ' · @' + item.usuario + ' · ID: ' + item.id + ' · Indicado por: ' + sponsor + ' · Estado: ' + (item.status || 'não informado'))); target.append(row); }
      pagination.replaceChildren(); const previous = UK.el('button', 'alt', 'Anterior'); previous.disabled = page <= 1; previous.onclick = () => { page--; load(); }; const next = UK.el('button', 'alt', 'Próxima'); next.disabled = page * 25 >= total; next.onclick = () => { page++; load(); }; pagination.append(previous, UK.el('span', 'tiny muted', `Página ${page} · ${total} registros`), next);
    };
    const load = async () => { const current = ++requestId; target.replaceChildren(UK.el('p', 'muted', 'Consultando sua rede...')); pagination.replaceChildren(); try { const data = await UK.api(`/api/afiliados-finance/rede?nivel=${level}&page=${page}&limit=25`); if (current === requestId) render(data); } catch (error) { if (current !== requestId) return; total = 0; target.replaceChildren(UK.el('p', 'muted', 'Não foi possível consultar este nível da rede.')); pagination.replaceChildren(); } };
    const select = nextLevel => { level = nextLevel; page = 1; children.setAttribute('aria-selected', String(level === 1)); grandchildren.setAttribute('aria-selected', String(level === 2)); children.classList.toggle('alt', level !== 1); grandchildren.classList.toggle('alt', level !== 2); load(); };
    children.onclick = () => select(1); grandchildren.onclick = () => select(2); await load();
  } catch (error) { console.warn('Rede de dois níveis indisponível', error); }
})();
