const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');
const html=fs.readFileSync('public/status_compra.html','utf8');const js=fs.readFileSync('public/status-compra-commercial.js','utf8');
test('Ponto 02 adiciona vitrine comercial sem nova página de catálogo',()=>{assert.match(html,/status-compra-commercial\.js/);assert.match(js,/api\/vitrine\/catalogo/);assert.match(js,/api\/vitrine\/produtos/);assert.match(js,/Compre novamente/);assert.match(js,/Continue comprando/);});
test('Ponto 02 não cria pedidos nem grava dados comerciais',()=>{assert.doesNotMatch(js,/checkout-uk\/pedido|POST|localStorage|INSERT|UPDATE/);});
