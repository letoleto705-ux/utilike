(function (global) {
  'use strict';

  const STORAGE_KEY = 'utilike_campanhas_v1';
  const clone = value => JSON.parse(JSON.stringify(value));
  const today = () => new Date().toISOString().slice(0, 10);
  const uid = () => global.crypto && typeof global.crypto.randomUUID === 'function'
    ? global.crypto.randomUUID()
    : `campanha-${Date.now()}-${Math.random().toString(16).slice(2)}`;

  function normalize(raw) {
    const item = raw || {};
    let rules = item;
    try { if (item.mensagem) rules = { ...item, ...JSON.parse(item.mensagem) }; } catch (_) { /* campanha legada */ }
    const min = rules.minPrice === '' || rules.minPrice == null ? null : Number(rules.minPrice);
    const max = rules.maxPrice === '' || rules.maxPrice == null ? null : Number(rules.maxPrice);
    const quantity = Math.max(1, Math.floor(Number(rules.quantity || 8)));
    const audience = rules.audience === 'affiliate' || rules.campaignType === 'affiliate' ? 'affiliate' : 'public';
    const banners = Array.isArray(rules.banners) ? rules.banners.filter(Boolean).slice(0, 20) : [];
    const timerSeconds = Math.max(2, Math.min(120, Math.floor(Number(rules.timerSeconds || 6))));
    const buttonBg = /^#[0-9a-f]{6}$/i.test(String(rules.buttonBg || '')) ? String(rules.buttonBg) : '#0758b9';
    const buttonText = /^#[0-9a-f]{6}$/i.test(String(rules.buttonText || '')) ? String(rules.buttonText) : '#ffffff';
    return {
      id: String(rules.id || uid()),
      name: String(rules.name || rules.nome || '').trim().slice(0, 120),
      active: rules.active !== false && rules.ativo !== false && rules.status !== 'inativo',
      startDate: String(rules.startDate || rules.inicio_em || today()).slice(0, 10),
      endDate: String(rules.endDate || rules.fim_em || rules.startDate || today()).slice(0, 10),
      minPrice: Number.isFinite(min) && min >= 0 ? min : null,
      maxPrice: Number.isFinite(max) && max >= 0 ? max : null,
      priceLabel: String(rules.priceLabel || '').trim().slice(0, 80),
      quantity,
      audience,
      campaignType: audience === 'affiliate' ? 'affiliate' : 'promotional',
      banners,
      timerSeconds,
      buttonBg,
      buttonText,
      destination: String(rules.destination || rules.destino || (audience === 'affiliate' ? '/comissoes.html' : '/promocao.html')),
      createdAt: rules.createdAt || new Date().toISOString()
    };
  }

  function read() {
    if (global.location && /\/campanhas\.html$/.test(global.location.pathname) && global.XMLHttpRequest) {
      try {
        const request = new XMLHttpRequest();
        request.open('GET', '/api/vitrine/admin/campanhas', false);
        request.send();
        if (request.status >= 200 && request.status < 300) {
          const remote = JSON.parse(request.responseText);
          if (Array.isArray(remote)) return remote.map(normalize);
        }
      } catch (_) { /* a mensagem de autenticação permanece na página */ }
    }
    try {
      const parsed = JSON.parse(global.localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(parsed) ? parsed.map(normalize) : [];
    } catch (_) {
      return [];
    }
  }

  function write(items) {
    const normalized = items.map(normalize);
    global.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return clone(normalized);
  }

  function isCurrent(item, date) {
    const value = date || today();
    return item.active && item.startDate <= value && item.endDate >= value;
  }

  function expire(items) {
    const value = today();
    let changed = false;
    const result = items.map(item => {
      if (item.active && item.endDate < value) {
        changed = true;
        return { ...item, active: false };
      }
      return item;
    });
    if (changed) write(result);
    return result;
  }

  function all() { return global.location && /\/campanhas\.html$/.test(global.location.pathname) ? read() : expire(read()); }
  function current() {
    if (global.location && !/\/campanhas\.html$/.test(global.location.pathname) && global.XMLHttpRequest) {
      try {
        const request = new XMLHttpRequest();
        request.open('GET', '/api/vitrine/campanhas/ativas', false);
        request.send();
        if (request.status >= 200 && request.status < 300) return JSON.parse(request.responseText).map(normalize).filter(item => isCurrent(item));
      } catch (_) { return []; }
    }
    return all().filter(item => isCurrent(item));
  }
  function byId(id) { return all().find(item => item.id === String(id)) || null; }
  function toggle(id) {
    if (global.location && /\/campanhas\.html$/.test(global.location.pathname) && global.XMLHttpRequest) {
      const item = read().find(campaign => campaign.id === String(id));
      if (item) {
        try {
          const request = new XMLHttpRequest();
          request.open('PATCH', `/api/vitrine/admin/campanhas/${encodeURIComponent(id)}/ativo`, false);
          request.setRequestHeader('Content-Type', 'application/json');
          request.send(JSON.stringify({ ativo: !item.active }));
          if (request.status >= 200 && request.status < 300) return read();
        } catch (_) { /* fallback local abaixo */ }
      }
    }
    const items = all().map(item => item.id === String(id) ? { ...item, active: !item.active } : item);
    return write(items);
  }
  function remove(id) {
    if (global.location && /\/campanhas\.html$/.test(global.location.pathname) && global.XMLHttpRequest) {
      try {
        const request = new XMLHttpRequest();
        request.open('DELETE', `/api/vitrine/admin/campanhas/${encodeURIComponent(id)}`, false);
        request.send();
        if (request.status >= 200 && request.status < 300) return read();
      } catch (_) { /* fallback local abaixo */ }
    }
    return write(all().filter(item => item.id !== String(id)));
  }
  function add(input) {
    const item = normalize({ ...input, id: uid() });
    if (!item.name) throw new Error('Informe o nome da campanha.');
    if (item.endDate < item.startDate) throw new Error('A data final deve ser igual ou posterior à inicial.');
    if (item.minPrice != null && item.maxPrice != null && item.maxPrice < item.minPrice) {
      throw new Error('A faixa máxima deve ser maior ou igual à mínima.');
    }
    if (global.location && /\/campanhas\.html$/.test(global.location.pathname) && global.XMLHttpRequest) {
      const request = new XMLHttpRequest();
      request.open('POST', '/api/vitrine/admin/campanhas', false);
      request.setRequestHeader('Content-Type', 'application/json');
      request.send(JSON.stringify({ nome: item.name, titulo: item.name, tipo: 'aviso', ativo: item.active, inicioEm: item.startDate, fimEm: item.endDate, minPrice: item.minPrice, maxPrice: item.maxPrice, priceLabel: item.priceLabel, quantity: item.quantity, destino: '/promocao.html' }));
      const data = JSON.parse(request.responseText || '{}');
      if (request.status < 200 || request.status >= 300) throw new Error(data.erro || 'Não foi possível criar a campanha.');
      return read();
    }
    return write([...all(), item]);
  }

  function priceOf(product) {
    return Number(product && (product.price ?? product.precoPor ?? product.preco ?? product.valor));
  }

  function matches(item, product) {
    const price = priceOf(product);
    return Number.isFinite(price) && (item.minPrice == null || price >= item.minPrice) &&
      (item.maxPrice == null || price <= item.maxPrice);
  }

  function campaignsFor(product) { return current().filter(item => matches(item, product)); }
  function shuffle(items) {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function rangeLabel(item) {
    if (item.priceLabel) return item.priceLabel;
    if (item.minPrice != null && item.maxPrice != null) return `R$ ${item.minPrice} a R$ ${item.maxPrice}`;
    if (item.minPrice != null) return `a partir de R$ ${item.minPrice}`;
    if (item.maxPrice != null) return `até R$ ${item.maxPrice}`;
    return 'Todos os preços';
  }

  global.UtiLikeCampanhas = {
    STORAGE_KEY, read, write, all, current, byId, add, toggle, remove, expire,
    isCurrent, matches, campaignsFor, shuffle, priceOf, rangeLabel,
    async remoteActive() {
      const response = await fetch('/api/vitrine/campanhas/ativas', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) throw new Error('Não foi possível consultar as campanhas.');
      return (await response.json()).map(normalize).filter(item => isCurrent(item));
    },
    async remoteAdmin() {
      const response = await fetch('/api/vitrine/admin/campanhas', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) throw new Error(response.status === 401 || response.status === 403 ? 'Entre como administrador para gerenciar campanhas.' : 'Não foi possível carregar as campanhas.');
      return (await response.json()).map(normalize);
    },
    async remoteCreate(input) {
      const response = await fetch('/api/vitrine/admin/campanhas', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.erro || 'Não foi possível criar a campanha.');
      return normalize(data.campanha);
    },
    async remoteEdit(id, input) {
      const response = await fetch(`/api/vitrine/admin/campanhas/${encodeURIComponent(id)}`, { method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.erro || 'Não foi possível editar a campanha.');
      return normalize(data.campanha);
    },
    async remoteToggle(id, active) {
      const response = await fetch(`/api/vitrine/admin/campanhas/${encodeURIComponent(id)}/ativo`, { method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ativo: active }) });
      if (!response.ok) throw new Error('Não foi possível alterar o status da campanha.');
    },
    async remoteRemove(id) {
      const response = await fetch(`/api/vitrine/admin/campanhas/${encodeURIComponent(id)}`, { method: 'DELETE', credentials: 'same-origin' });
      if (!response.ok) throw new Error('Não foi possível excluir a campanha.');
    }
  };
  if (global.document && global.location) {
    const load = (src) => { const script = global.document.createElement('script'); script.src = src; script.defer = true; global.document.head.appendChild(script); };
    const boot = () => {
      if (/\/campanhas\.html$/.test(global.location.pathname)) load('campanhas-admin.js');
      if (/\/promocao\.html$/.test(global.location.pathname)) load('campanhas-promocoes.js');
    };
    if (global.document.readyState === 'loading') global.document.addEventListener('DOMContentLoaded', boot, { once: true }); else boot();
  }
}(window));
