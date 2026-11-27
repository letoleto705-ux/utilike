(function (global) {
  'use strict';
  const store = global.UtiLikeCampanhas; const doc = global.document; if (!store || !doc) return;
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let campaigns = []; let selected = null; let index = 0; let timer = null;
  const contextHref = (href) => global.UK && typeof global.UK.contextHref === 'function' ? global.UK.contextHref(href) : href;
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  function start() { stop(); if (!selected || selected.banners.length < 2) return; timer = setInterval(() => { index = (index + 1) % selected.banners.length; renderSlide(); }, selected.timerSeconds * 1000); }
  function renderSlide() { const host = doc.querySelector('#promoCampaignSlides'); if (!host || !selected) return; host.innerHTML = `<img src="${esc(selected.banners[index])}" alt="Banner da campanha ${esc(selected.name)}"><div class="promo-campaign-dots">${selected.banners.map((_, i) => `<button type="button" class="${i === index ? 'active' : ''}" data-slide="${i}" aria-label="Banner ${i + 1}"></button>`).join('')}</div>`; host.querySelectorAll('[data-slide]').forEach((button) => button.addEventListener('click', () => { index = Number(button.dataset.slide); renderSlide(); start(); })); }
  function render() { const host = doc.querySelector('#promoCampaignHero'); if (!host || !selected) return; host.style.setProperty('--campaign-bg', selected.buttonBg); host.style.setProperty('--campaign-text', selected.buttonText); host.innerHTML = `<div class="promo-campaign-copy"><span>Campanha vigente</span><h2>${esc(selected.name)}</h2><p>${esc(store.rangeLabel(selected))}</p><a class="promo-campaign-button" href="${esc(contextHref(`promocao.html?campanha=${encodeURIComponent(selected.id)}`))}">${esc(selected.name)}</a></div><div id="promoCampaignSlides" class="promo-campaign-slides"></div>`; renderSlide(); start(); }
  function select(id) { selected = campaigns.find((item) => item.id === String(id)) || campaigns[0] || null; index = 0; render(); }
  async function boot() {
    const filters = doc.querySelector('.promo-filters'); if (!filters) return;
    const adminLink = doc.querySelector('#campaignAdminLink');
    if (adminLink) {
      try { const session = await fetch('/api/uk/sessao', { credentials: 'same-origin', cache: 'no-store' }).then((response) => response.ok ? response.json() : null); adminLink.hidden = session?.user?.perfil !== 'admin'; } catch (_) { adminLink.hidden = true; }
    }
    const host = doc.createElement('section'); host.id = 'promoCampaignHero'; host.className = 'promo-campaign-hero'; filters.parentNode.insertBefore(host, filters);
    try { campaigns = await store.remoteActive(); } catch (_) { campaigns = []; }
    const selectNode = doc.querySelector('#promoCampaign'); const requested = new URLSearchParams(global.location.search).get('campanha');
    if (selectNode) { const existing = new Set(Array.from(selectNode.options).map((option) => option.value)); campaigns.forEach((item) => { if (!existing.has(item.id)) selectNode.append(new Option(item.name, item.id)); }); selectNode.addEventListener('change', () => select(selectNode.value)); }
    if (!campaigns.length) { host.innerHTML = '<div class="promo-campaign-empty">Nenhuma campanha promocional está vigente no momento.</div>'; return; }
    select(requested || campaigns[0].id); if (selectNode) selectNode.value = selected.id;
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot, { once: true }); else boot();
}(window));
