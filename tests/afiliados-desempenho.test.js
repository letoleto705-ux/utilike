'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const routes = fs.readFileSync('affiliate-finance-routes.js', 'utf8');
const affiliatePage = fs.readFileSync('public/afiliados.html', 'utf8');
const affiliateScript = fs.readFileSync('public/afiliados-uk.js', 'utf8');
const detailPage = fs.existsSync('public/detalhes-comissao.html') ? fs.readFileSync('public/detalhes-comissao.html', 'utf8') : '';
const detailScript = fs.existsSync('public/detalhes-comissao.js') ? fs.readFileSync('public/detalhes-comissao.js', 'utf8') : '';

test('o contrato financeiro individual oferece desempenho e comissões diretas paginadas', () => {
  assert.match(routes, /router\.get\('\/desempenho'/);
  assert.match(routes, /router\.get\('\/diretas'/);
  assert.match(routes, /router\.get\('\/rede'/);
  assert.match(routes, /LIMIT \$4 OFFSET \$5/);
  assert.doesNotMatch(routes, /INSERT INTO public\.afiliados/);
});

test('Meu Desempenho mantém links de detalhes e total a receber não é link', () => {
  assert.match(affiliatePage, /id="performanceCycle"/);
  assert.match(affiliatePage, /id="directCommissionLink"/);
  assert.match(affiliatePage, /id="networkCommissionLink"/);
  assert.match(affiliatePage, /id="totalCommissionReceive"/);
  assert.doesNotMatch(affiliatePage, /id="totalCommissionReceive".*<a|<a[^>]*id="totalCommissionReceive"/);
});

test('o script preserva o contexto de afiliado ao abrir detalhes', () => {
  assert.match(affiliateScript, /detalhes-comissao\.html\?tipo=direta/);
  assert.match(affiliateScript, /detalhes-comissao\.html\?tipo=rede/);
});

test('a página de detalhes possui diretas, rede e controles 25 por página', () => {
  assert.match(detailPage, /Detalhes das comissões diretas/);
  assert.match(detailPage, /Detalhes das comissões da rede/);
  assert.match(detailPage, /Comissões pendentes/);
  assert.match(detailPage, /Comissões concluídas/);
  assert.match(detailPage, /Comissões canceladas/);
  assert.match(detailPage, /Filhos — Nível 1/);
  assert.match(detailPage, /Netos — Nível 2/);
  assert.match(detailScript, /limit=25/);
});
test('o detalhe preserva o item do pedido e sua quantidade total', () => {
  assert.match(routes, /quantidade_total/);
  assert.match(detailScript, /quantidadeTotalPedido/);
});
