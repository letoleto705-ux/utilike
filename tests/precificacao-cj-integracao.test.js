'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {calculateProduct}=require('../affiliate-pricing');
const route=fs.readFileSync('cj-dropshipping-routes.js','utf8');
const cj=fs.readFileSync('public/cj-dropshipping.html','utf8');
const cron=fs.readFileSync('public/cronjob.html','utf8');

test('motor oficial aplica encargos e comissões sobre a mesma base',()=>{
 const result=calculateProduct({custoFornecedor:30,frete:20,reserva:2,protecao:0,despesaFixa:0,taxaPagamento:6,tributos:0,margem:50},{comissaoDireta:20,comissaoIndireta1:5,comissaoIndireta2:5,comissaoExtra:0},{extraAplicavel:false,beneficiarioDiretoElegivel:true});
 assert.deepEqual({custo:result.custoBrutoOperacional,preco:result.precoVitrine,lucro:result.lucroComercialAntesComissoes,direta:result.comissaoDireta,indireta1:result.comissaoIndireta1,indireta2:result.comissaoIndireta2,empresa:result.lucroRealPrevistoEmpresa},{custo:56.04,preco:84.07,lucro:28.03,direta:5.61,indireta1:1.4,indireta2:1.4,empresa:19.62});
});
test('Integração CJ consulta o banco e reutiliza o motor para margem',()=>{
 assert.match(route,/databaseIdentity/);
 assert.match(route,/\/gerencial\/calcular/);
 assert.match(route,/financeiroBase/);
 assert.match(route,/\.\.\.config,margem/);
 assert.match(cj,/Custo bruto operacional/);
 assert.match(cj,/const operationalTd/);
 assert.match(cj,/api\('\/gerencial\/calcular'/);
});
test('Precificação Central salva regras sem recalcular catálogo',()=>{
 assert.doesNotMatch(cron,/id="pricingRecalc"/);
 assert.match(cron,/id="pricingSave"/);
 assert.match(cron,/Regras salvas com sucesso no/);
 assert.doesNotMatch(cron,/Regras persistidas no Neon/);
});
