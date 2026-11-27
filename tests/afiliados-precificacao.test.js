const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateProduct, validateCommissionConfig } = require('../affiliate-pricing');

test('precificação sem Comissão Extra distribui o lucro comercial exato', () => {
  const result = calculateProduct({ custoFornecedor: 50, margem: 30 }, { frete: 0, reserva: 0, protecao: 0, despesaFixa: 0, taxaPagamento: 0, tributos: 0, comissaoDireta: 20, comissaoIndireta1: 5, comissaoIndireta2: 5, comissaoExtra: 5 }, { extraAplicavel: false });
  assert.deepEqual({ preco: result.precoVitrine, lucro: result.lucroComercialAntesComissoes, direta: result.comissaoDireta, i1: result.comissaoIndireta1, i2: result.comissaoIndireta2, extra: result.comissaoExtra, central: result.central }, { preco: 65, lucro: 15, direta: 3, i1: .75, i2: .75, extra: 0, central: 10.5 });
});

test('Comissão Extra é adicional à direta e sai da Central', () => {
  const result = calculateProduct({ custoFornecedor: 50, margem: 30 }, { comissaoDireta: 20, comissaoIndireta1: 5, comissaoIndireta2: 5, comissaoExtra: 5 }, { extraAplicavel: true, beneficiarioDiretoElegivel: true });
  assert.equal(result.comissaoExtra, .75);
  assert.equal(result.comissaoDireta + result.comissaoExtra, 3.75);
  assert.equal(result.central, 9.75);
  assert.equal(result.totalDistribuido, result.lucroComercialAntesComissoes);
});

test('posição indireta ausente reverte somente à Central sem comprimir posições', () => {
  const result = calculateProduct({ custoFornecedor: 50, margem: 30 }, { comissaoDireta: 20, comissaoIndireta1: 5, comissaoIndireta2: 5, comissaoExtra: 5 }, { extraAplicavel: true, beneficiarioDiretoElegivel: true, beneficiarioIndireto1Elegivel: false, beneficiarioIndireto2Elegivel: false });
  assert.equal(result.comissaoDireta, 3);
  assert.equal(result.comissaoIndireta1, 0);
  assert.equal(result.comissaoIndireta2, 0);
  assert.equal(result.comissaoExtra, .75);
  assert.equal(result.central, 11.25);
});

test('configuração rejeita soma normal ou extra acima de 100%', () => {
  assert.throws(() => validateCommissionConfig({ comissaoDireta: 80, comissaoIndireta1: 20, comissaoIndireta2: 1, comissaoExtra: 0 }), /normais/);
  assert.throws(() => validateCommissionConfig({ comissaoDireta: 80, comissaoIndireta1: 10, comissaoIndireta2: 5, comissaoExtra: 6 }, { extraAplicavel: true }), /Extra/);
});
