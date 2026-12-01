'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateProduct } = require('../affiliate-pricing');
const { calc } = require('../precificacao-central');
const { validarMargem } = require('../cj-curadoria');
const cfg = { margem: 0, frete: 20, despesaFixa: 3, reserva: 2, protecao: 1, taxaPagamento: 6, tributos: 2, comissaoDireta: 20, comissaoIndireta1: 5, comissaoIndireta2: 5, comissaoExtra: 5 };
const cents = n => Math.round(n * 100);

for (const custo of [10, 30, 50, 100, 200, 500, 1000, 5000]) {
  for (const margem of [10, 20, 30, 50, 80]) {
    test(`markup completo: custo ${custo}, margem ${margem}%`, () => {
      const input = { ...cfg, custoFornecedor: custo, margem };
      const result = calculateProduct(input, cfg, { extraAplicavel: true });
      const base = (custo + cfg.frete + cfg.despesaFixa) * 1.03;
      const esperado = Math.round((base * (1 + margem / 100) / (1 - .08 * (1 + margem / 100)) + 1e-9) * 100);
      assert.equal(cents(result.precoVitrine), esperado);
      assert.equal(cents(result.precoVitrine), cents(result.custoBrutoOperacional) + cents(result.comissaoDireta) + cents(result.comissaoIndireta1) + cents(result.comissaoIndireta2) + cents(result.comissaoExtra) + cents(result.central));
      assert.equal(calc(custo, { ...cfg, margem }), result.precoVitrine);
      assert.equal(validarMargem(margem, cfg), margem);
    });
  }
}
test('margem ausente é recusada na aprovação e zero é permitido', () => {
  assert.throws(() => validarMargem(null, cfg), /Margem/);
  assert.equal(validarMargem(0, cfg), 0);
  assert.equal(calculateProduct({ custoFornecedor: 10, margem: 0 }).precoVitrine, 10);
});
test('denominador nulo ou negativo impede cálculo e aprovação', () => {
  for (const taxa of [50, 60]) {
    assert.throws(() => calculateProduct({ custoFornecedor: 30, margem: 100, taxaPagamento: taxa }), /preço finito/);
  }
  assert.throws(() => validarMargem(80, { taxaPagamento: 60 }), /preço finito/);
});
test('comissão extra depende da elegibilidade e não altera as demais', () => {
  const input = { custoFornecedor: 30, margem: 50 };
  const a = calculateProduct(input, cfg, { extraAplicavel: true });
  const b = calculateProduct(input, cfg, { extraAplicavel: false });
  assert.ok(a.comissaoExtra > 0);
  assert.equal(b.comissaoExtra, 0);
  assert.equal(a.comissaoDireta, b.comissaoDireta);
  assert.equal(a.comissaoIndireta1, b.comissaoIndireta1);
  assert.equal(a.comissaoIndireta2, b.comissaoIndireta2);
});
