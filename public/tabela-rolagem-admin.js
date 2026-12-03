'use strict';

for (const viewport of document.querySelectorAll('[data-rolagem-colunas], .scroll:has(.fi-table)')) {
  const table = viewport.querySelector('table');
  const control = document.createElement('label');
  const range = document.createElement('input');
  control.textContent = 'Colunas da tabela ';
  range.type = 'range';
  range.min = '0';
  range.max = '1000';
  range.style.width = 'min(24rem, 100%)';
  control.append(range);
  viewport.before(control);
  viewport.tabIndex = 0;
  const max = () => Math.max(0, viewport.scrollWidth - viewport.clientWidth);
  function sync() {
    const overflow = max();
    control.hidden = overflow <= 1;
    range.value = String(overflow ? Math.round(1000 * viewport.scrollLeft / overflow) : 0);
  }
  viewport.addEventListener('scroll', sync, {passive: true});
  range.addEventListener('input', () => { viewport.scrollLeft = max() * Number(range.value) / 1000; });
  const observer = new ResizeObserver(sync);
  observer.observe(viewport);
  observer.observe(table);
}
