const test=require('node:test');const assert=require('node:assert/strict');const {canTransition,filterForStatus,publicNumber,LOGISTICA}=require('../status-compra');
test('identificador público tem formato e não depende do frontend',()=>assert.equal(publicNumber(new Date('2026-12-02T12:00:00Z'),7),'UK-20261202-000007'));
test('máquina impede retorno de cancelado ao fluxo normal',()=>{assert.equal(canTransition('CANCELADO','EM_TRANSPORTE'),false);assert.equal(canTransition('POSTADO','EM_TRANSPORTE'),true);});
test('filtros públicos mapeiam somente estados conhecidos',()=>{assert.deepEqual(filterForStatus('pagar'),['AGUARDANDO_PAGAMENTO']);assert.equal(filterForStatus('inexistente'),null);assert.ok(LOGISTICA.includes('ENTREGUE'));});
