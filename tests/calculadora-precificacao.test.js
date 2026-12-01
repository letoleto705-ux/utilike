'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { calculateProduct } = require('../affiliate-pricing');
const route = fs.readFileSync('calculadora-routes.js', 'utf8');
const page = fs.readFileSync('public/calculadora.html', 'utf8');
test('calculadora usa o motor único e não persiste simulações', () => {
  assert.match(route, /calculateProduct/);
  assert.match(route, /getRate/);
  assert.match(route, /router\.post\('\/simular'/);
  assert.doesNotMatch(route, /INSERT INTO|UPDATE .*config/);
  const r = calculateProduct({ custoFornecedor: 30, frete: 20, reserva: 2, taxaPagamento: 6, margem: 50 }, { comissaoDireta: 20, comissaoIndireta1: 5, comissaoIndireta2: 5, comissaoExtra: 0 });
  assert.deepEqual([r.custoBrutoOperacional, r.precoVitrine, r.lucroComercialAntesComissoes, r.comissaoDireta, r.comissaoIndireta1, r.comissaoIndireta2, r.lucroRealPrevistoEmpresa], [56.04, 84.07, 28.03, 5.61, 1.4, 1.4, 19.62]);
});
test('página oferece modalidades, projeção, cópia e acessos compartilhados', () => {
  for (const text of ['Custo em USD', 'Custo em BRL', 'cambioManual', 'Atualizar cotação', 'Carregar regras', 'Quantidade estimada', 'Copiar demonstrativo', 'Comissão extra aplicável']) assert.match(page, new RegExp(text));
  assert.match(fs.readFileSync('public/cj-dropshipping.html', 'utf8'), /calculadora\.html/);
  assert.match(fs.readFileSync('public/cj-reprecificacao.html', 'utf8'), /calculadora\.html/);
  assert.match(fs.readFileSync('public/cronjob.html', 'utf8'), /calculadora\.html/);
});
