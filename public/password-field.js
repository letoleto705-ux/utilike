'use strict';

(() => {
  const icons = {
    show: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/></svg>',
    hide: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m3 3 18 18M10 6.2a12 12 0 0 1 2-.2c6.4 0 10 6 10 6a17 17 0 0 1-3 3.5M6.5 7.5A17 17 0 0 0 2 12s3.6 6 10 6a11 11 0 0 0 5-1.2"/></svg>'
  };

  function enhance(input) {
    if (input.parentElement?.classList.contains('uk-password-field')) return;

    const field = document.createElement('span');
    field.className = 'uk-password-field';
    const button = document.createElement('button');
    button.className = 'uk-password-toggle';
    button.type = 'button';
    if (input.id) button.setAttribute('aria-controls', input.id);
    const label = input.labels?.[0]?.textContent.trim() || 'senha';

    function update() {
      const hidden = input.type === 'password';
      button.innerHTML = hidden ? icons.show : icons.hide;
      button.setAttribute('aria-label', (hidden ? 'Mostrar ' : 'Ocultar ') + label.toLowerCase());
    }

    input.before(field);
    field.append(input, button);
    update();
    button.addEventListener('click', () => {
      input.type = input.type === 'password' ? 'text' : 'password';
      update();
    });
    input.form?.addEventListener('reset', () => {
      input.type = 'password';
      update();
    });
  }

  function scan(node) {
    if (node.matches?.('input[type="password"]')) enhance(node);
    node.querySelectorAll?.('input[type="password"]').forEach(enhance);
  }

  scan(document);
  new MutationObserver(records => {
    for (const record of records) record.addedNodes.forEach(scan);
  }).observe(document.body, { childList: true, subtree: true });
})();
