'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('Ponto 02: Campanhas oferece o quarto acesso institucional', () => {
  const html = read('public/campanhas.html');
  assert.match(html, /Gestão de Fretes e Cupons/);
  assert.match(html, /gestao-fretes-cupons\.html/);
});

test('Central administrativa possui abas e cabeçalho padronizado', () => {
  const html = read('public/gestao-fretes-cupons.html');
  const css = read('public/gestao-fretes-cupons.css');
  assert.match(html, /Gestão de Fretes e Cupons/);
  assert.match(html, /Configuração de fretes/);
  assert.match(html, /Criar cupons/);
  assert.match(html, /Cupons cadastrados/);
  assert.match(html, /Distribuição/);
  assert.match(html, /Benefícios e histórico/);
  assert.match(css, /layout-admin-header/);
  assert.match(css, /@media\(max-width:580px\)/);
});

test('Migration 024 prepara cupons, carteira, reservas e auditoria sem executar SQL', () => {
  const sql = read('database/024_gestao_fretes_cupons.sql');
  for (const table of [
    'uk_frete_modalidades','uk_cupom_campanhas','uk_cupom_produtos','uk_cupom_categorias',
    'uk_cupom_clientes','uk_cupom_reservas','uk_cupom_utilizacoes','uk_cupom_historico'
  ]) assert.match(sql, new RegExp(`CREATE TABLE IF NOT EXISTS public\\.${table}`));
  assert.doesNotMatch(sql, /\bDROP\s+TABLE\b/i);
  assert.doesNotMatch(sql, /\bTRUNCATE\b/i);
  assert.doesNotMatch(sql, /NOT\s+NOT\s+NULL/i);
});

test('Central pública e carteira estão vinculadas à conta', () => {
  const html = read('public/cupons.html');
  const account = read('public/minha-conta.html');
  const js = read('public/cupons.js');
  assert.match(html, /Central de Cupons/);
  assert.match(html, /publicCoupons/);
  assert.match(account, /Meus Cupons/);
  assert.match(account, /cupons\.html/);
  assert.match(js, /\/api\/cupons\/resgatar/);
});

test('Checkout contém o campo e usa validação backend do cupom', () => {
  const html = read('public/checkout.html');
  const js = read('public/checkout-uk.js');
  assert.match(html, /id="coupon"/);
  assert.match(html, /id="applyCoupon"/);
  assert.match(js, /\/api\/checkout-uk\/cotacao-cupom/);
  assert.match(js, /descontoProduto/);
  assert.doesNotMatch(html, /Cupom de desconto \(em implantação\)/);
});

test('Backend protege administração e reserva tipos financeiros conhecidos', () => {
  const js = read('coupon-routes.js');
  assert.match(js, /\/admin/);
  assert.match(js, /router\.use\('\/fretes\/configurar', auth, soAdmin\)/);
  assert.match(read('database/024_gestao_fretes_cupons.sql'), /frete_integral/);
  assert.match(read('database/024_gestao_fretes_cupons.sql'), /frete_percentual/);
  assert.match(read('database/024_gestao_fretes_cupons.sql'), /frete_valor/);
  assert.match(read('database/024_gestao_fretes_cupons.sql'), /frete_reduzido/);
  assert.match(js, /produto_percentual/);
  assert.match(js, /produto_valor/);
  assert.match(js, /uk_cupom_reservas/);
});

const { quoteProductCoupon } = require('../coupon-routes');

const buyer = { perfil: 'cliente', usuario: 'teste' };
const eligibleLine = { produtoId: 'a', variacaoId: 'azul', categoria: 'Roupas', disponivel: true, totalItem: 39.48 };
const coupon = {
  id: 'campanha', nome_comercial: 'Oferta', tipo_beneficio: 'produto_percentual',
  percentual: 25, compra_minima_cents: 3900, desconto_maximo_cents: 700,
  publico_beneficiado: 'todos', produtos: [{ id: 'a', variant: 'azul' }], categorias: []
};
function mockCoupon(campaign) {
  return { async query(sql, params) {
    if (sql.includes('to_regclass')) return {rows: [{ campanhas: 'presente' }]};
    assert.deepEqual(params, ['OFERTA', 'cliente', 'teste']);
    assert.match(sql, /u.perfil=\$2 AND u.usuario=\$3/);
    return { rows: campaign ? [campaign] : [] };
  } };
}

test('Cotação calcula em centavos e limita desconto aos produtos e variantes elegíveis', async () => {
  const result = await quoteProductCoupon(mockCoupon(coupon), buyer, 'OFERTA', [
    eligibleLine, { ...eligibleLine, variacaoId: 'verde', totalItem: 200 }
  ]);
  assert.equal(result.descontoProduto, 7);
  await assert.rejects(quoteProductCoupon(mockCoupon(coupon), buyer, 'OFERTA', [
    { ...eligibleLine, totalItem: 20 }, { ...eligibleLine, produtoId: 'b', totalItem: 200 }
  ]), /valor mínimo/);
});

test('Cotação exige carteira e recusa frete ainda sem cotação legítima', async () => {
  await assert.rejects(quoteProductCoupon(mockCoupon(), buyer, 'OFERTA', [eligibleLine]), /carteira/);
  const freight = { ...coupon, tipo_beneficio: 'frete_integral' };
  await assert.rejects(quoteProductCoupon(mockCoupon(freight), buyer, 'OFERTA', [eligibleLine]), /frete confirmada/);
});
