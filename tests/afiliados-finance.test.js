'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const f = require('../affiliate-finance');

test('estados exigem pagamento, entrega e sete dias antes de habilitar', () => {
  assert.equal(f.evaluateCommission({ paymentConfirmed: false }), 'AGUARDANDO_PAGAMENTO');
  assert.equal(f.evaluateCommission({ paymentConfirmed: true }), 'EM_PROCESSAMENTO');
  const delivery = new Date('2026-01-10T12:00:00Z');
  assert.equal(f.evaluateCommission({ paymentConfirmed: true, deliveredAt: delivery, now: new Date('2026-01-17T11:59:59Z') }), 'ENTREGA_CONFIRMADA');
  assert.equal(f.evaluateCommission({ paymentConfirmed: true, deliveredAt: delivery, now: new Date('2026-01-17T12:00:00Z') }), 'HABILITADA');
  assert.equal(f.evaluateCommission({ paymentConfirmed: true, cancelled: true }), 'CANCELADA');
});
test('meta B não soma ciclos e libera indiretas somente no ciclo qualificado', () => {
  assert.equal(f.evaluateGoals({ directQualified: 49, metaA: 10, metaB: 50 }).metaBAtendida, false);
  assert.equal(f.evaluateGoals({ directQualified: 1 + 49, metaA: 10, metaB: 50 }).metaBAtendida, true);
  assert.equal(f.evaluateGoals({ directQualified: 52, metaA: 10, metaB: 50 }).indiretaLiberada, true);
  assert.equal(f.evaluateGoals({ directQualified: 49, indirectValid: 10000 }).indiretaLiberada, false);
});
test('meta A acumula abaixo do mínimo e pagamento não duplica a composição', () => {
  assert.deepEqual(f.settlement({ direct: 6, indirect: 0, min: 10, metaBAtendida: false }), { directPayable: 0, indirectPayable: 0, accumulated: 6, belowMinimum: true });
  assert.deepEqual(f.settlement({ direct: 11, indirect: 100, min: 10, metaBAtendida: false }), { directPayable: 11, indirectPayable: 0, accumulated: 100, belowMinimum: false });
  assert.deepEqual(f.settlement({ direct: 52, indirect: 100, min: 10, metaBAtendida: true }), { directPayable: 52, indirectPayable: 100, accumulated: 0, belowMinimum: false });
});
test('ciclo é sempre dia 22 até dia 21 e não sobrepõe', () => {
  assert.deepEqual(f.cycleForDate('2026-12-21T12:00:00-03:00'), { inicio: '2026-11-22', fim: '2026-12-21', chave: '2026-11-22_2026-12-21' });
  assert.deepEqual(f.cycleForDate('2026-12-22T12:00:00-03:00'), { inicio: '2026-12-22', fim: '2027-01-21', chave: '2026-12-22_2027-01-21' });
});
test('transição direta para pago e baixa financeira sem etapa são rejeitadas', () => {
  assert.throws(() => f.assertTransition('EM_PROCESSAMENTO', 'PAGA'), /inválida/);
  assert.throws(() => f.assertTransition('HABILITADA', 'PAGA'), /inválida/);
  assert.doesNotThrow(() => f.assertTransition('EM_PAGAMENTO', 'PAGA'));
});
