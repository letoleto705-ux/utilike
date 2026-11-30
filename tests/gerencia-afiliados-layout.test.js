const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const html = fs.readFileSync('public/gerencia-afiliados.html', 'utf8');
const js = fs.readFileSync('public/gerencia-afiliados-uk.js', 'utf8');
const placement = fs.readFileSync('public/gerencia-afiliados-finance-placement.js', 'utf8');
const css = fs.readFileSync('public/uk-portao.css', 'utf8');

const tabs = [
  ['Resumo da Rede', 'admin-panel-resumo'],
  ['Gestão de Afiliados', 'admin-panel-gestao'],
  ['Cupons dos Afiliados', 'admin-panel-cupons'],
  ['Central de Pagamentos', 'admin-panel-pagamentos'],
  ['Gerência da Comissão Extra', 'admin-panel-extra'],
  ['Solicitações de Recuperação', 'admin-panel-recuperacao'],
  ['Comunicados para Afiliados', 'admin-panel-comunicados'],
  ['Diagnóstico e Segurança', 'admin-panel-seguranca'],
  ['Política Financeira e Homologação', 'admin-panel-politica']
];

test('gerência possui oito abas acessíveis com painéis correspondentes', () => {
  assert.equal((html.match(/role="tab"/g) || []).length, 9);
  assert.equal((html.match(/class="affiliate-admin-panel"/g) || []).length, 9);
  for (const [label, panel] of tabs) {
    assert.match(html, new RegExp(`>${label}<`));
    assert.match(html, new RegExp(`aria-controls="${panel}"`));
    assert.match(html, new RegExp(`id="${panel}"`));
  }
});

test('navegação usa um controlador único e oculta painéis por hidden', () => {
  assert.match(js, /setupAdminTabs/);
  assert.match(js, /panel\.hidden=panel\.id!==id/);
  assert.match(js, /aria-selected/);
  assert.match(js, /ArrowRight/);
});

test('cabeçalho e abas administrativas usam faixa fixa/rolável isolada', () => {
  assert.match(html, /class="affiliate-admin-page"/);
  assert.match(html, /class="affiliate-admin-header"/);
  assert.match(html, /class="uklogo"/);
  assert.match(css, /affiliate-admin-header\{position:sticky/);
  assert.match(css, /affiliate-admin-tabs\{display:flex/);
  assert.match(css, /flex-wrap:nowrap/);
  assert.match(css, /overflow-x:auto/);
});

test('módulo financeiro dinâmico é reposicionado sem duplicar página ou formulário', () => {
  assert.match(html, /admin-panel-politica/);
  assert.match(html, /gerencia-afiliados-finance-placement\.js/);
  assert.match(placement, /admin-panel-politica/);
  assert.match(placement, /MutationObserver/);
  assert.match(fs.readFileSync('public/affiliate-finance-admin.js', 'utf8'), /afiliados-finance\/admin\/politica/);
});

test('rota administrativa continua protegida pelo servidor e não por ref na URL', () => {
  const server = fs.readFileSync('server.js', 'utf8');
  assert.match(server, /gerencia-afiliados\.html.*paginaAutenticada\(\['admin'\]\)/);
  assert.match(server, /soAdmin/);
  assert.doesNotMatch(html, /ref=admin/);
});

test('migration 015 é diagnosticada como dependência existente, sem substituição', () => {
  const migration = fs.readFileSync('database/015_afiliados_motor_financeiro.sql', 'utf8');
  const finance = fs.readFileSync('affiliate-finance-routes.js', 'utf8');
  assert.match(migration, /CREATE TABLE IF NOT EXISTS public\.afiliado_politicas_financeiras/);
  assert.match(finance, /public\.afiliado_politicas_financeiras/);
  assert.doesNotMatch(html, /CREATE TABLE|afiliado_politicas_financeiras/);
});
