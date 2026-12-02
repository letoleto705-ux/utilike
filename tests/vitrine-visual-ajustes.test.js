const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('renderer posiciona selo e mensagem em áreas superiores independentes', () => {
  const css = read('public/vitrine-visual.css');
  assert.match(css, /\.uk-visual-badge\{left:7px/);
  assert.match(css, /\.uk-visual-messages\{right:7px/);
  assert.doesNotMatch(css, /\.uk-visual-messages\{top:auto;bottom:/);
});

test('renderer usa cores independentes com defaults compatíveis', () => {
  const js = read('public/vitrine-visual.js');
  const css = read('public/vitrine-visual.css');
  assert.match(js, /badgeBackground\|\|'#0758b9'/);
  assert.match(js, /messageBackground\|\|'#087a50'/);
  assert.match(css, /--uk-v-badge-bg/);
  assert.match(css, /--uk-v-message-bg/);
});

test('editor expõe quatro seletores de cor independentes e alternância de preview', () => {
  const js = read('public/vitrine-visual-editor.js');
  for (const name of ['badgeBackground', 'badgeColor', 'messageBackground', 'messageColor']) assert.match(js, new RegExp(name));
  assert.match(js, /previewDevice.*change/);
  assert.match(js, /preview-mobile/);
});

test('backend preserva modelos antigos com defaults das novas cores', () => {
  const routes = read('vitrine-routes.js');
  assert.match(routes, /badgeBackground:visualHex\(style\.badgeBackground,'#0758b9'\)/);
  assert.match(routes, /messageBackground:visualHex\(style\.messageBackground,'#087a50'\)/);
  assert.match(routes, /badgeColor:visualHex\(style\.badgeColor,'#ffffff'\)/);
  assert.match(routes, /messageColor:visualHex\(style\.messageColor,'#ffffff'\)/);
});
