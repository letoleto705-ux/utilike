(function (global) {
  'use strict';
  const store = global.UtiLikeCampanhas;
  if (!store || !global.document) return;
  const doc = global.document;
  const $ = (id) => doc.getElementById(id);
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const validUrl = (value) => /^\/assets\//i.test(value) || /^https:\/\/[^\s/@]+(?:\/[^\s]*)?$/i.test(value);
  const bannersOf = (value) => String(value || '').split(/[;,\n]/).map((x) => x.trim()).filter(Boolean).filter(validUrl).filter((x, i, a) => a.indexOf(x) === i);
  const hex = (value, fallback) => /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  const contrast = (a, b) => {
    const lum = (value) => { const rgb = value.slice(1).match(/.{2}/g).map((x) => parseInt(x, 16) / 255).map((x) => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2]; };
    const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
  };
  let editingId = null;
  let campaigns = [];
  let activeAudience = 'public';
  let dirty = false;
  let managerModal = null;
  let managerReturnFocus = null;
  let managerScrollY = 0;
  const message = (text, error) => { const node = $('campaignMessage'); if (node) { node.textContent = text; node.style.color = error ? '#a61b1b' : '#0758b9'; } };
  const field = (label, input) => { const wrap = doc.createElement('label'); wrap.className = 'campaign-runtime-field'; wrap.innerHTML = `<span>${label}</span>`; wrap.append(input); return wrap; };
  const input = (id, type, value) => { const el = doc.createElement('input'); el.id = id; el.type = type; if (value != null) el.value = value; return el; };
  function ensureFields() {
    const form = $('campaignForm'); if (!form || $('campaignAudience')) return form;
    const anchor = $('campaignPriceLabel')?.parentElement || form.lastElementChild;
    const audience = doc.createElement('select'); audience.id = 'campaignAudience'; audience.innerHTML = '<option value="public">Campanha promocional</option><option value="affiliate">Campanha para afiliados</option>';
    const banners = doc.createElement('textarea'); banners.id = 'campaignBanners'; banners.rows = 3; banners.placeholder = 'Uma URL por linha, vírgula ou ponto e vírgula';
    const timer = input('campaignTimer', 'number', '6'); timer.min = '2'; timer.max = '120'; timer.step = '1';
    const bg = input('campaignButtonBg', 'color', '#0758b9'); const text = input('campaignButtonText', 'color', '#ffffff');
    const messageInput = doc.createElement('textarea'); messageInput.id = 'campaignAudienceMessage'; messageInput.rows = 3; messageInput.placeholder = 'Mensagem opcional para afiliados';
    const extra = doc.createElement('div'); extra.className = 'campaign-runtime-fields';
    extra.append(field('Mensagem da campanha', messageInput));
    extra.append(field('Tipo', audience), field('Banners por URL', banners), field('Timer (segundos)', timer), field('Fundo do botão', bg), field('Texto do botão', text));
    form.insertBefore(extra, anchor || null);
    const preview = doc.createElement('div'); preview.id = 'campaignButtonPreview'; preview.className = 'campaign-button-preview'; form.insertBefore(preview, anchor || null);
    form.addEventListener('input', updateButtonPreview);
    return form;
  }
  function ensureTabs() {
    const form = $('campaignForm'); if (!form || $('campaignTabs')) return;
    const tabs = doc.createElement('div'); tabs.id = 'campaignTabs'; tabs.className = 'campaign-tabs'; tabs.setAttribute('role', 'tablist');
    tabs.innerHTML = '<button type="button" role="tab" aria-selected="true" class="active" data-campaign-tab="public">Campanhas de Clientes</button><button type="button" role="tab" aria-selected="false" data-campaign-tab="affiliate">Campanhas de Afiliados</button><button type="button" class="campaign-vitrine-button">Edição da Vitrine</button>';
    form.parentElement.insertBefore(tabs, form);
    tabs.addEventListener('click', (event) => { const button = event.target.closest('[data-campaign-tab]'); if (button) setAudience(button.dataset.campaignTab); if (event.target.closest('.campaign-vitrine-button')) global.location.href = 'edicao-vitrine.html'; });
  }
  function ensureMoreButton() {
    const section = doc.querySelector('.campaign-list');
    const title = section?.querySelector('h2');
    if (!section || !title || $('campaignMoreButton')) return;
    const heading = doc.createElement('div');
    heading.className = 'campaign-list-heading';
    title.parentNode.insertBefore(heading, title);
    heading.append(title);
    const button = doc.createElement('button');
    button.id = 'campaignMoreButton';
    button.type = 'button';
    button.className = 'campaign-more-button';
    button.textContent = 'Ver mais';
    button.addEventListener('click', openManager);
    heading.append(button);
  }
  function managerTitle() { return activeAudience === 'affiliate' ? 'Todas as campanhas de afiliados' : 'Todas as campanhas de clientes'; }
  function renderCampaignRows(list) {
    if (!list) return;
    list.innerHTML = '';
    campaigns.forEach((item) => {
      const row = doc.createElement('article');
      row.className = 'campaign-runtime-card campaign-manager-card';
      const today = new Date().toISOString().slice(0, 10);
      const validity = item.endDate < today ? 'Encerrada' : item.startDate > today ? 'Agendada' : item.active ? 'Vigente' : 'Fora de publicação';
      row.innerHTML = `<div class="campaign-manager-copy"><h3>${esc(item.name)}</h3><p><b>${item.audience === 'affiliate' ? 'Afiliado' : 'Cliente'}</b> · ${item.active ? 'Ativa' : 'Desativada'} · ${esc(validity)} · ${esc(item.startDate)} até ${esc(item.endDate)}</p><small>${item.banners.length} banner(s) · timer ${item.timerSeconds}s · <span class="campaign-color-dot" style="background:${esc(item.buttonBg)}" title="Fundo"></span><span class="campaign-color-dot" style="background:${esc(item.buttonText)}" title="Texto"></span> · ${esc(store.rangeLabel(item))}</small></div><div class="campaign-runtime-actions"><button data-campaign-action="preview" data-id="${esc(item.id)}">Prévia</button><button data-campaign-action="edit" data-id="${esc(item.id)}">Editar</button><button data-campaign-action="toggle" data-id="${esc(item.id)}">${item.active ? 'Desativar' : 'Ativar'}</button><button data-campaign-action="delete" data-id="${esc(item.id)}">Excluir</button></div>`;
      list.append(row);
    });
    if (!campaigns.length) list.innerHTML = '<p class="campaign-runtime-empty">Nenhuma campanha cadastrada neste ambiente.</p>';
  }
  function renderManager() {
    if (!managerModal) return;
    const title = managerModal.querySelector('[data-campaign-manager-title]');
    const count = managerModal.querySelector('[data-campaign-manager-count]');
    const list = managerModal.querySelector('[data-campaign-manager-list]');
    if (title) title.textContent = managerTitle();
    if (count) count.textContent = `${campaigns.length} campanha(s) cadastrada(s)`;
    renderCampaignRows(list);
  }
  function closeManager() {
    if (!managerModal) return;
    managerModal.remove(); managerModal = null;
    doc.body.classList.remove('campaign-modal-open');
    global.scrollTo(0, managerScrollY);
    if (managerReturnFocus?.focus) managerReturnFocus.focus();
    managerReturnFocus = null;
  }
  function openManager() {
    if (managerModal) { renderManager(); return; }
    managerReturnFocus = $('campaignMoreButton');
    managerScrollY = global.scrollY || 0;
    managerModal = doc.createElement('div');
    managerModal.className = 'campaign-manager-overlay';
    managerModal.innerHTML = `<section class="campaign-manager-modal" role="dialog" aria-modal="true" aria-labelledby="campaignManagerTitle"><header class="campaign-manager-header"><div><h2 id="campaignManagerTitle" data-campaign-manager-title></h2><p data-campaign-manager-count></p></div><button type="button" class="campaign-manager-close" aria-label="Fechar janela">×</button></header><div class="campaign-manager-list" data-campaign-manager-list tabindex="0"></div></section>`;
    managerModal.addEventListener('click', (event) => { if (event.target === managerModal || event.target.closest('.campaign-manager-close')) closeManager(); });
    managerModal.addEventListener('keydown', (event) => { if (event.key === 'Escape') { event.preventDefault(); closeManager(); } });
    doc.body.append(managerModal); doc.body.classList.add('campaign-modal-open'); renderManager();
    managerModal.querySelector('.campaign-manager-close')?.focus();
  }
  function setAudience(audience, force = false) {
    const next = audience === 'affiliate' ? 'affiliate' : 'public';
    if (!force && next !== activeAudience && dirty && !global.confirm('Existem alterações não salvas. Trocar de aba e descartá-las?')) return;
    activeAudience = next; editingId = null; dirty = false;
    const form = $('campaignForm'); if (form) form.reset();
    if ($('campaignAudience')) $('campaignAudience').value = next;
    if ($('campaignActive')) $('campaignActive').value = 'false';
    if ($('campaignTimer')) $('campaignTimer').value = 6;
    if ($('campaignButtonBg')) $('campaignButtonBg').value = '#0758b9';
    if ($('campaignButtonText')) $('campaignButtonText').value = '#ffffff';
    ['campaignLabel', 'campaignMin', 'campaignMax', 'campaignQuantity'].forEach((id) => { const node = $(id); if (node?.parentElement) node.parentElement.hidden = next === 'affiliate'; });
    if ($('campaignAudienceMessage')?.parentElement) $('campaignAudienceMessage').parentElement.hidden = next !== 'affiliate';
    doc.querySelectorAll('[data-campaign-tab]').forEach((button) => { const selected = button.dataset.campaignTab === next; button.classList.toggle('active', selected); button.setAttribute('aria-selected', String(selected)); });
    const submit = form?.querySelector('button[type="submit"]'); if (submit) submit.textContent = next === 'affiliate' ? 'Adicionar campanha de afiliados' : 'Adicionar campanha de clientes';
    updateButtonPreview(); load();
  }
  function updateButtonPreview() {
    const node = $('campaignButtonPreview'); if (!node) return;
    const bg = hex($('campaignButtonBg')?.value, '#0758b9'); const color = hex($('campaignButtonText')?.value, '#ffffff');
    node.innerHTML = `<small>Prévia do botão</small><button type="button" style="background:${bg};color:${color}">${($('campaignName')?.value || 'Nome da campanha').slice(0, 40)}</button>`;
    node.title = contrast(bg, color) < 4.5 ? 'Contraste abaixo do recomendado' : 'Contraste adequado';
    node.dataset.badContrast = contrast(bg, color) < 4.5 ? 'true' : 'false';
  }
  function payload() {
    const banners = bannersOf($('campaignBanners')?.value); const start = $('campaignStart')?.value || ''; const end = $('campaignEnd')?.value || '';
    const bg = hex($('campaignButtonBg')?.value, '#0758b9'); const text = hex($('campaignButtonText')?.value, '#ffffff');
    if (!$('campaignName')?.value.trim()) throw Error('Informe o nome da campanha.');
    if (!banners.length) throw Error('Cadastre pelo menos um banner HTTPS válido ou um caminho /assets/.');
    if (!start || !end || end < start) throw Error('Informe um período válido para a campanha.');
    const timer = Number($('campaignTimer')?.value); if (!Number.isInteger(timer) || timer < 2 || timer > 120) throw Error('O timer deve estar entre 2 e 120 segundos.');
    if (contrast(bg, text) < 4.5) throw Error('A combinação de cores precisa de mais contraste entre fundo e texto.');
    const audience = $('campaignAudience')?.value === 'affiliate' ? 'affiliate' : 'public';
    return { nome: $('campaignName').value.trim(), titulo: $('campaignName').value.trim(), audience, ativo: $('campaignActive')?.value === 'true', inicioEm: start, fimEm: end, minPrice: audience === 'affiliate' ? null : ($('campaignMin')?.value || null), maxPrice: audience === 'affiliate' ? null : ($('campaignMax')?.value || null), priceLabel: audience === 'affiliate' ? '' : ($('campaignLabel')?.value || ''), quantity: audience === 'affiliate' ? 1 : ($('campaignQuantity')?.value || 8), message: audience === 'affiliate' ? ($('campaignAudienceMessage')?.value || '') : '', banners, timerSeconds: timer, buttonBg: bg, buttonText: text, destino: audience === 'affiliate' ? '/comissoes.html' : '/promocao.html' };
  }
  function fill(item) {
    setAudience(item.audience, true);
    if ($('campaignAudienceMessage')) $('campaignAudienceMessage').value = item.message || '';
    editingId = item.id; $('campaignName').value = item.name; $('campaignActive').value = String(item.active); $('campaignStart').value = item.startDate; $('campaignEnd').value = item.endDate; $('campaignMin').value = item.minPrice ?? ''; $('campaignMax').value = item.maxPrice ?? ''; $('campaignLabel').value = item.priceLabel || ''; $('campaignQuantity').value = item.quantity; $('campaignAudience').value = item.audience; $('campaignBanners').value = item.banners.join('\n'); $('campaignTimer').value = item.timerSeconds; $('campaignButtonBg').value = item.buttonBg; $('campaignButtonText').value = item.buttonText; const submit = $('campaignForm')?.querySelector('button[type="submit"]'); if (submit) submit.textContent = 'Salvar alterações'; updateButtonPreview(); global.scrollTo({ top: 0, behavior: 'smooth' }); }
  function reset() { editingId = null; $('campaignForm')?.reset(); if ($('campaignActive')) $('campaignActive').value = 'false'; if ($('campaignTimer')) $('campaignTimer').value = 6; if ($('campaignButtonBg')) $('campaignButtonBg').value = '#0758b9'; if ($('campaignButtonText')) $('campaignButtonText').value = '#ffffff'; const submit = $('campaignForm')?.querySelector('button[type="submit"]'); if (submit) submit.textContent = '＋ Adicionar campanha'; updateButtonPreview(); }
  function preview(item) {
    const overlay = doc.createElement('div'); overlay.className = 'campaign-preview-overlay'; overlay.innerHTML = `<div class="campaign-preview-modal" role="dialog" aria-modal="true"><button class="campaign-preview-close" type="button" aria-label="Fechar">×</button><h2>${esc(item.name)}</h2><p>${item.audience === 'affiliate' ? 'Campanha exclusiva para afiliados' : 'Campanha pública da vitrine'} · ${item.timerSeconds}s</p><div class="campaign-preview-viewports"><div class="campaign-preview-viewport desktop"><strong>Desktop</strong><img src="${esc(item.banners[0])}" alt="Banner da campanha"><button style="background:${esc(item.buttonBg)};color:${esc(item.buttonText)}">${esc(item.name)}</button></div><div class="campaign-preview-viewport mobile"><strong>Mobile</strong><img src="${esc(item.banners[0])}" alt="Banner da campanha"><button style="background:${esc(item.buttonBg)};color:${esc(item.buttonText)}">${esc(item.name)}</button></div></div><small>${item.banners.length} banner(s) cadastrado(s). A campanha está ${item.active ? 'ativa' : 'desativada'}.</small></div>`;
    overlay.addEventListener('click', (event) => { if (event.target === overlay || event.target.closest('.campaign-preview-close')) overlay.remove(); }); doc.body.append(overlay);
  }
  function render() {
    const list = $('campaignItems'); if (!list) return; list.innerHTML = '';
    renderCampaignRows(list);
  }
  async function load() { ensureFields(); ensureTabs(); ensureMoreButton(); try { campaigns = (await store.remoteAdmin()).filter((item) => item.audience === activeAudience); render(); renderManager(); message('Campanhas sincronizadas com o PostgreSQL local.'); const intro = doc.querySelector('.campaign-intro'); if (intro) intro.textContent = 'Central administrativa compartilhada: clientes e afiliados ficam separados no backend local.'; } catch (error) { campaigns = []; render(); renderManager(); message(error.message, true); } updateButtonPreview(); }
  function boot() {
    const form = ensureFields(); if (!form) return;
    if ($('campaignActive')) $('campaignActive').value = 'false';
    const verifySession = async () => { try { const response = await fetch('/api/uk/sessao', { credentials: 'same-origin', cache: 'no-store' }); const session = response.ok ? await response.json() : null; if (session?.user?.perfil !== 'admin') global.location.replace('/login.html?retorno=campanhas'); } catch (_) { global.location.replace('/login.html?retorno=campanhas'); } };
    verifySession(); global.setInterval(verifySession, 30000);
    form.addEventListener('input', () => { dirty = true; updateButtonPreview(); });
    form.addEventListener('submit', async (event) => { event.preventDefault(); event.stopImmediatePropagation(); try { const data = payload(); const wasEditing = Boolean(editingId); if (wasEditing) await store.remoteEdit(editingId, data); else await store.remoteCreate(data); dirty = false; reset(); await load(); message(wasEditing ? 'Campanha atualizada.' : 'Campanha salva como desativada até ativação manual.'); } catch (error) { message(error.message, true); } }, true);
    const campaignAction = async (event) => { const button = event.target.closest('[data-campaign-action]'); if (!button) return; event.preventDefault(); event.stopImmediatePropagation(); const item = campaigns.find((x) => x.id === button.dataset.id); if (!item) return; try { if (button.dataset.campaignAction === 'preview') return preview(item); if (button.dataset.campaignAction === 'edit') { closeManager(); return fill(item); } if (button.dataset.campaignAction === 'toggle') await store.remoteToggle(item.id, !item.active); if (button.dataset.campaignAction === 'delete') { if (!global.confirm('Excluir esta campanha e seus banners cadastrados?')) return; await store.remoteRemove(item.id); } await load(); } catch (error) { message(error.message, true); } };
    $('campaignItems')?.addEventListener('click', campaignAction, true);
    doc.addEventListener('click', (event) => { if (managerModal && event.target.closest('.campaign-manager-modal') && event.target.closest('[data-campaign-action]')) campaignAction(event); }, true);
    setAudience('public', true);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot, { once: true }); else boot();
}(window));
