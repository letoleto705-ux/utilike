'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const routes = fs.readFileSync('affiliate-finance-routes.js', 'utf8');
const admin = fs.readFileSync('public/affiliate-payment-central.js', 'utf8');
const migration = fs.readFileSync('database/019_afiliados_central_pagamentos.sql', 'utf8');

test('Central deriva pagamento do ledger e não aceita valor/chave financeira do cliente', () => {
  assert.match(routes, /NOT EXISTS \(SELECT 1 FROM public\.afiliado_pagamento_lancamentos/);
  assert.match(routes, /String\(affiliate\.pix \|\| ''\)/);
  assert.match(routes, /const value = money\(payable\.reduce/);
  assert.doesNotMatch(routes, /req\.body\?\.valor/);
  assert.doesNotMatch(routes, /req\.body\?\.chavePix/);
});

test('confirmação manual exige vínculos válidos e não exige referência bancária', () => {
  assert.match(routes, /Pagamento sem lançamentos válidos para baixa/);
  assert.match(routes, /metodo: 'CONFIRMACAO_MANUAL_ADMIN'/);
  assert.match(routes, /estado='CONFIRMADO'/);
  assert.doesNotMatch(routes, /referencia\.length < 3/);
});

test('Central e rede possuem escopo administrativo e níveis separados', () => {
  assert.match(routes, /router\.get\('\/admin\/central', auth, soAdmin/);
  assert.match(routes, /router\.get\('\/rede', auth, requireAffiliateRegulation/);
  assert.match(admin, /Pagamento efetuado/);
  assert.match(fs.readFileSync('public/affiliate-network-ui.js', 'utf8'), /nivel=\$\{level\}/);
});

test('migration 019 cria índices para fila e concorrência', () => {
  assert.match(migration, /afiliado_ledger_ciclo_usuario_estado_idx/);
  assert.match(migration, /afiliado_pagamentos_ciclo_estado_usuario_idx/);
  assert.match(migration, /afiliado_pagamento_lancamentos_ledger_idx/);
});
