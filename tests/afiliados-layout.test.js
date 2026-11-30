'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');

const html = fs.readFileSync('public/afiliados.html', 'utf8');
const script = fs.readFileSync('public/afiliados-uk.js', 'utf8');
const css = fs.readFileSync('public/uk-portao.css', 'utf8');

test('a área do afiliado declara cinco abas e cinco painéis acessíveis', () => {
  const areas = ['links', 'desempenho', 'rede', 'extratos', 'comunicados'];
  for (const area of areas) {
    assert.match(html, new RegExp(`data-area="${area}"`));
    assert.match(html, new RegExp(`data-panel="${area}"`));
  }
  assert.equal((html.match(/role="tab"/g) || []).length, 5);
  assert.equal((html.match(/role="tabpanel"/g) || []).length, 5);
  assert.match(html, /aria-controls="panel-links"/);
  assert.match(html, /aria-labelledby="tab-comunicados"/);
});

test('a navegação implementa seleção única e teclado', () => {
  assert.match(script, /aria-selected/);
  assert.match(script, /panel\.hidden=name!==key/);
  assert.match(script, /ArrowRight/);
  assert.match(script, /ArrowLeft/);
  assert.match(script, /event\.key==='Home'/);
  assert.match(script, /event\.key==='End'/);
});

test('o cabeçalho e as abas usam faixas horizontais responsivas', () => {
  assert.match(css, /\.affiliate-page>header nav\{[^}]*flex-wrap:nowrap/);
  assert.match(css, /\.affiliate-tabs\{[^}]*flex-wrap:nowrap/);
  assert.match(css, /\.affiliate-tabs\{[^}]*overflow-x:auto/);
  assert.match(css, /touch-action:pan-x/);
  assert.match(html, /class="uklogo"/);
});

