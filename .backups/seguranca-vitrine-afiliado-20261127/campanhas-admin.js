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
    const extra = doc.createElement('div'); extra.className = 'campaign-runtime-fields';
    extra.append(field('Tipo', audience), field('Banners por URL', banners), field('Timer (segundos)', timer), field('Fundo do botão', bg), field('Texto do botão', text));
    form.insertBefore(extra, anchor || null);
    const preview = doc.createElement('div'); preview.id = 'campaignButtonPreview'; preview.className = 'campaign-button-preview'; form.insertBefore(preview, anchor || null);
    form.addEventListener('input', updateButtonPreview);
    return form;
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
    return { nome: $('campaignName').value.trim(), titulo: $('campaignName').value.trim(), audience, ativo: $('campaignActive')?.value === 'true', inicioEm: start, fimEm: end, minPrice: $('campaignMin')?.value || null, maxPrice: $('campaignMax')?.value || null, priceLabel: $('campaignLabel')?.value || '', quantity: $('campaignQuantity')?.value || 8, banners, timerSeconds: timer, buttonBg: bg, buttonText: text, destino: audience === 'affiliate' ? '/afiliados.html' : '/promocao.html' };
  }
  function fill(item) {
    editingId = item.id; $('campaignName').value = item.name; $('campaignActive').value = String(item.active); $('campaignStart').value = item.startDate; $('campaignEnd').value = item.endDate; $('campaignMin').value = item.minPrice ?? ''; $('campaignMax').value = item.maxPrice ?? ''; $('campaignLabel').value = item.priceLabel || ''; $('campaignQuantity').value = item.quantity; $('campaignAudience').value = item.audience; $('campaignBanners').value = item.banners.join('\n'); $('campaignTimer').value = item.timerSeconds; $('campaignButtonBg').value = item.buttonBg; $('campaignButtonText').value = item.buttonText; const submit = $('campaignForm')?.querySelector('button[type="submit"]'); if (submit) submit.textContent = 'Salvar alterações'; updateButtonPreview(); global.scrollTo({ top: 0, behavior: 'smooth' }); }
  function reset() { editingId = null; $('campaignForm')?.reset(); if ($('campaignActive')) $('campaignActive').value = 'false'; if ($('campaignTimer')) $('campaignTimer').value = 6; if ($('campaignButtonBg')) $('campaignButtonBg').value = '#0758b9'; if ($('campaignButtonText')) $('campaignButtonText').value = '#ffffff'; const submit = $('campaignForm')?.querySelector('button[type="submit"]'); if (submit) submit.textContent = '＋ Adicionar campanha'; updateButtonPreview(); }
  function preview(item) {
    const overlay = doc.createElement('div'); overlay.className = 'campaign-preview-overlay'; overlay.innerHTML = `<div class="campaign-preview-modal" role="dialog" aria-modal="true"><button class="campaign-preview-close" type="button" aria-label="Fechar">×</button><h2>${esc(item.name)}</h2><p>${item.audience === 'affiliate' ? 'Campanha exclusiva para afiliados' : 'Campanha pública da vitrine'} · ${item.timerSeconds}s</p><div class="campaign-preview-viewports"><div class="campaign-preview-viewport desktop"><strong>Desktop</strong><img src="${esc(item.banners[0])}" alt="Banner da campanha"><button style="background:${esc(item.buttonBg)};color:${esc(item.buttonText)}">${esc(item.name)}</button></div><div class="campaign-preview-viewport mobile"><strong>Mobile</strong><img src="${esc(item.banners[0])}" alt="Banner da campanha"><button style="background:${esc(item.buttonBg)};color:${esc(item.buttonText)}">${esc(item.name)}</button></div></div><small>${item.banners.length} banner(s) cadastrado(s). A campanha está ${item.active ? 'ativa' : 'desativada'}.</small></div>`;
    overlay.addEventListener('click', (event) => { if (event.target === overlay || event.target.closest('.campaign-preview-close')) overlay.remove(); }); doc.body.append(overlay);
  }
  function render() {
    const list = $('campaignItems'); if (!list) return; list.innerHTML = '';
    campaigns.forEach((item) => { const row = doc.createElement('article'); row.className = 'campaign-runtime-card'; row.innerHTML = `<div><h3>${esc(item.name)}</h3><p><b>${item.audience === 'affiliate' ? 'Afiliados' : 'Promocional'}</b> · ${item.active ? 'Ativa' : 'Desativada'} · ${esc(item.startDate)} até ${esc(item.endDate)}</p><small>${item.banners.length} banner(s) · timer ${item.timerSeconds}s · ${esc(store.rangeLabel(item))}</small></div><div class="campaign-runtime-actions"><button data-campaign-action="preview" data-id="${esc(item.id)}">Prévia</button><button data-campaign-action="edit" data-id="${esc(item.id)}">Editar</button><button data-campaign-action="toggle" data-id="${esc(item.id)}">${item.active ? 'Desativar' : 'Ativar'}</button><button data-campaign-action="delete" data-id="${esc(item.id)}">Excluir</button></div>`; list.append(row); });
    if (!campaigns.length) list.innerHTML = '<p class="campaign-runtime-empty">Nenhuma campanha cadastrada neste ambiente.</p>';
  }
  async function load() { ensureFields(); try { campaigns = await store.remoteAdmin(); render(); message('Campanhas sincronizadas com o backend local.'); } catch (error) { campaigns = []; render(); message(error.message, true); } updateButtonPreview(); }
  function boot() {
    const form = ensureFields(); if (!form) return;
    if ($('campaignActive')) $('campaignActive').value = 'false';
    const verifySession = async () => { try { const response = await fetch('/api/uk/sessao', { credentials: 'same-origin', cache: 'no-store' }); const session = response.ok ? await response.json() : null; if (session?.user?.perfil !== 'admin') global.location.replace('/login.html?retorno=campanhas'); } catch (_) { global.location.replace('/login.html?retorno=campanhas'); } };
    verifySession(); global.setInterval(verifySession, 30000);
    form.addEventListener('submit', async (event) => { event.preventDefault(); event.stopImmediatePropagation(); try { const data = payload(); const wasEditing = Boolean(editingId); if (wasEditing) await store.remoteEdit(editingId, data); else await store.remoteCreate(data); reset(); await load(); message(wasEditing ? 'Campanha atualizada.' : 'Campanha salva como desativada até ativação manual.'); } catch (error) { message(error.message, true); } }, true);
    $('campaignItems')?.addEventListener('click', async (event) => { const button = event.target.closest('[data-campaign-action]'); if (!button) return; event.preventDefault(); event.stopImmediatePropagation(); const item = campaigns.find((x) => x.id === button.dataset.id); if (!item) return; try { if (button.dataset.campaignAction === 'preview') return preview(item); if (button.dataset.campaignAction === 'edit') return fill(item); if (button.dataset.campaignAction === 'toggle') await store.remoteToggle(item.id, !item.active); if (button.dataset.campaignAction === 'delete' && global.confirm('Excluir esta campanha e seus banners cadastrados?')) await store.remoteRemove(item.id); await load(); } catch (error) { message(error.message, true); } }, true);
    load();
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot, { once: true }); else boot();
}(window));
