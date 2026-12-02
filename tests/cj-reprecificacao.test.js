'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { calculateProduct } = require('../affiliate-pricing');
const { validarMargem } = require('../cj-curadoria');

const cfg = { frete: 20, reserva: 2, protecao: 0, despesaFixa: 0, taxaPagamento: 6, tributos: 0,
  comissaoDireta: 20, comissaoIndireta1: 5, comissaoIndireta2: 5, comissaoExtra: 5 };

test('reprecificação usa o cenário financeiro homologado de R$ 84,07', () => {
  const r = calculateProduct({ ...cfg, custoFornecedor: 30, margem: 50 }, cfg,
    { extraAplicavel: false, beneficiarioDiretoElegivel: true });
  assert.deepEqual([r.custoBrutoOperacional, r.precoVitrine, r.lucroComercialAntesComissoes,
    r.comissaoDireta, r.comissaoIndireta1, r.comissaoIndireta2, r.lucroRealPrevistoEmpresa],
    [56.04, 84.07, 28.03, 5.61, 1.4, 1.4, 19.62]);
});

test('margem acima de 100% permanece válida quando o denominador é positivo', () => {
  const margem = validarMargem(120, cfg);
  const r = calculateProduct({ ...cfg, custoFornecedor: 30, margem }, cfg);
  assert.equal(margem, 120);
  assert.ok(r.precoVitrine > 0);
});

test('margem que torna o denominador inválido é recusada', () => {
  assert.throws(() => validarMargem(2000, { ...cfg, taxaPagamento: 6 }), /preço finito/);
});

test('interface mantém as 16 colunas e as duas barras horizontais', () => {
  const page = fs.readFileSync('public/cj-reprecificacao.html', 'utf8');
  assert.match(page, /<th>Produto \/ link CJ<\/th>/);
  assert.match(page, /id="cjHorizontalDock"/);
  assert.match(page, /id="cjScrollRange"/);
  assert.match(page, /td\.colSpan=16/);
  assert.match(page, /root\+'\/previsualizar'/);
});

test('cada ciclo de consulta força validação da cotação e preserva paginação de 25', () => {
  const route = fs.readFileSync('cj-reprecificacao.js', 'utf8');
  assert.match(route, /getRate\(pool,\{force:true\}\)/);
  assert.match(route, /tamanho\|\|25/);
  assert.match(route, /g\.margem_percentual/);
});
