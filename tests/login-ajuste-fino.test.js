'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const source = name => fs.readFileSync(require('node:path').join(__dirname, '..', 'public', name), 'utf8');

test('Password controls preserve values and work independently, including dynamically added fields', () => {
  const fields = [];
  const resets = [];
  const form = { addEventListener(event, listener) { assert.equal(event, 'reset'); resets.push(listener); } };
  function password(label, id) {
    const input = {
      id, type: 'password', value: 'valor-de-teste', form, parentElement: { classList: { contains: () => false } },
      labels: [{ textContent: label }],
      before(wrapper) { fields.push(wrapper); },
      matches(selector) { return selector === 'input[type="password"]' && this.type === 'password'; }
    };
    return input;
  }

  const first = password('Senha', 'senha');
  const second = password('Confirmação de senha', 'confirmacao');
  let observe;
  const document = {
    body: {},
    querySelectorAll: () => [first, second],
    createElement() {
      return {
        classList: { contains: name => name === 'uk-password-field' },
        append(input, button) { input.parentElement = this; this.button = button; },
        setAttribute(name, value) { this[name] = value; },
        addEventListener(event, listener) { this[event] = listener; }
      };
    }
  };
  vm.runInNewContext(source('password-field.js'), {
    document, MutationObserver: class { constructor(callback) { observe = callback; } observe() {} }
  });

  const button = fields[0].button;
  assert.equal(button.type, 'button');
  assert.equal(button['aria-controls'], 'senha');
  const eye = button.innerHTML;
  button.click();
  assert.equal(first.type, 'text');
  assert.equal(first.value, 'valor-de-teste');
  assert.equal(second.type, 'password');
  assert.equal(button['aria-label'], 'Ocultar senha');
  assert.notEqual(button.innerHTML, eye);
  button.click();
  assert.equal(first.type, 'password');
  assert.equal(button.innerHTML, eye);

  const dynamic = password('Nova senha', 'nova');
  observe([{ addedNodes: [dynamic] }]);
  assert.equal(fields.length, 3);
  fields[2].button.click();
  assert.equal(dynamic.type, 'text');
  resets.forEach(reset => reset());
  assert.equal(dynamic.type, 'password');
  observe([{ addedNodes: [dynamic] }]);
  assert.equal(fields.length, 3);
});

test('Login uses the shared product card and forwards login and recovery to existing routes', async () => {
  const selectors = new Map();
  const calls = [];
  let profile;
  const cards = [];
  const grid = { replaceChildren(fragment) { this.children = fragment.children; } };
  const pages = { 'loginShowcaseGrid': grid };
  const inputs = {};
  const products = [{ id: 'a', categoria: 'Moda', vendidos: 2 }, { id: 'b', totalVendas: 0 }];

  function element(id) {
    return pages[id] ??= {
      addEventListener(event, fn) { selectors.set(id + ':' + event, fn); },
      querySelector(selector) {
        if (selector === '[name="cep"]') return null;
        if (selector === '[name=identificador]') return inputs;
        return {};
      },
      reset() {},
      parentElement: { querySelector() { return null; } }
    };
  }
  const uk = {
    normalizeContextUrl: url => url, contextHref: url => url,
    ready: Promise.resolve(), auth: () => null,
    catalogoCompleto: async () => products,
    card(product) {
      const details = [];
      const card = { product, dataset: {}, details, querySelector: () => ({ append: child => details.push(child) }) };
      cards.push(card);
      return card;
    },
    el: (_tag, _class, text) => text,
    setUser(user) { profile = user; }, sincronizarSacola: async () => {}, captureTracking: async () => {},
    async api(url, options) {
      calls.push([url, JSON.parse(options.body)]);
      if (url === '/api/login') return { user: { perfil: 'cliente', usuario: 'conta-teste' } };
      return { mensagem: 'Pedido recebido.' };
    }
  };
  const location = { href: 'http://localhost/login.html?retorno=admin', search: '?retorno=admin' };
  class FakeFormData {
    constructor(form) { this.values = form.values; }
    entries() { return Object.entries(this.values); }
  }
  await vm.runInNewContext(source('login-uk.js'), {
    UK: uk, URL, URLSearchParams, location, FormData: FakeFormData, window: { addEventListener() {} },
    document: {
      addEventListener() {}, getElementById: element,
      createDocumentFragment() { return { children: [], append(card) { this.children.push(card); } }; }
    }
  });
  await new Promise(setImmediate);
  assert.equal(grid.children.length, 2);
  assert.equal(cards[0].dataset.category, 'Moda');
  assert.deepEqual(cards[0].details, ['2 vendidos']);
  assert.deepEqual(cards[1].details, []);

  async function submit(id, values) {
    element(id).values = values;
    await selectors.get(id + ':submit')({ preventDefault() {} });
  }

  await submit('loginForm', { identificador: 'conta-teste', senha: 'valor-de-teste' });
  assert.equal(calls[0][0], '/api/login');
  assert.equal(calls[0][1].senha, 'valor-de-teste');
  assert.equal(profile.perfil, 'cliente');
  assert.equal(location.href, 'admin.html');

  await submit('recoveryRequestForm', { identificador: 'conta-teste' });
  assert.equal(calls[1][0], '/api/uk/recuperacao/solicitar');
  assert.equal(element('recoveryRequestMsg').textContent, 'Pedido recebido.');
  await submit('recoveryForm', { usuario: 'conta-teste', novaSenha: 'valor-de-teste' });
  assert.equal(calls[2][0], '/api/uk/recuperacao/trocar');
  assert.equal(inputs.value, 'conta-teste');
});

test('Shared visual models decorate a login card once per model', async () => {
  const children = [];
  const card = {
    dataset: { category: 'Moda' },
    href: 'http://localhost/produto.html?id=a',
    matches: () => true,
    classList: { add() {}, remove() {} },
    append(child) { children.push(child); },
    querySelector(selector) {
      const child = children.find(node => '.' + node.className === selector);
      if (child) child.remove = () => children.splice(children.indexOf(child), 1);
      return child;
    },
    style: { cssText: '' }
  };
  const window = { addEventListener() {} };
  const document = { readyState: 'complete', documentElement: {}, querySelectorAll: () => [card], createElement: () => ({}) };
  const model = { targets: { contexts: ['login'], categories: ['Moda'] }, style: { badgeText: 'Oferta', messages: ['Campanha vigente'] } };
  vm.runInNewContext(source('vitrine-visual.js'), {
    window, document, URL, location: new URL('http://localhost/login.html'),
    fetch: async () => ({ ok: true, json: async () => ({ models: [model] }) }),
    MutationObserver: class { observe() {} }
  });
  await new Promise(setImmediate);
  const badge = children[0];
  window.UtiLikeVisual.apply();
  assert.equal(children.length, 2);
  assert.equal(children[0], badge);
  assert.equal(children[1].textContent, 'Campanha vigente');
});
