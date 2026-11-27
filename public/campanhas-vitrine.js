(function () {
  'use strict';
  const store = window.UtiLikeCampanhas;
  if (!store) return;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const money = value => Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  function contextHref(href) { return window.UK && typeof window.UK.contextHref === 'function' ? window.UK.contextHref(href) : href; }
  async function renderShortcuts() {
    const section = document.querySelector('#campaignShortcuts');
    if (!section) return;
    let campaigns;
    try { campaigns = await store.remoteActive(); } catch (_) { section.hidden = true; return; }
    if (!campaigns.length) { section.hidden = true; return; }
    section.hidden = false;
    section.innerHTML = `<div class="campaign-shortcuts-heading"><strong>Campanhas em destaque</strong><a href="${esc(contextHref('promocao.html'))}">Ver todas</a></div><div class="campaign-shortcuts-list">${campaigns.map(campaign => `<a class="campaign-shortcut" style="--campaign-bg:${esc(campaign.buttonBg)};--campaign-text:${esc(campaign.buttonText)}" href="${esc(contextHref(`promocao.html?campanha=${encodeURIComponent(campaign.id)}`))}"><span>${esc(campaign.name)}</span><small>${esc(store.rangeLabel(campaign))}</small></a>`).join('')}</div>`;
  }
  document.querySelectorAll('[data-hero-action="offers"]').forEach(element => {
    element.dataset.heroAction = 'promotion';
    element.addEventListener('click', () => { window.location.href = contextHref('promocao.html'); });
  });
  renderShortcuts();
}());
