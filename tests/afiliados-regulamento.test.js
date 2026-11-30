'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const migration = fs.readFileSync('database/016_afiliados_regulamento_aceite.sql', 'utf8');
const draftMigration = fs.readFileSync('database/017_afiliados_regulamento_minuta_01_2026.sql', 'utf8');
const routes = fs.readFileSync('affiliate-regulation-routes.js', 'utf8');
const server = fs.readFileSync('server.js', 'utf8');
const page = fs.readFileSync('public/regulamento-afiliado.js', 'utf8');
const html = fs.readFileSync('public/regulamento-afiliado.html', 'utf8');

test('migration creates immutable-version and auditable-acceptance structures', () => {
  assert.match(migration, /afiliado_regulamentos/);
  assert.match(migration, /conteudo_sha256 CHAR\(64\)/);
  assert.match(migration, /afiliado_regulamento_aceites/);
  assert.match(migration, /UNIQUE \(afiliado_id, regulamento_id\)/);
  assert.match(migration, /checkbox_selecionado BOOLEAN NOT NULL DEFAULT false CHECK \(checkbox_selecionado = true\)/);
  assert.match(migration, /afiliado_regulamento_auditoria/);
  assert.match(migration, /não insere minuta/i);
});

test('acceptance route binds the authenticated affiliate and server-side version/hash', () => {
  assert.match(routes, /WHERE usuario=\$1 LIMIT 1/);
  assert.match(routes, /req\.user\.perfil !== 'afiliado'/);
  assert.match(routes, /r\.numero_versao !== version/);
  assert.match(routes, /r\.conteudo_sha256/);
  assert.match(routes, /req\.body\?\.checkboxSelecionado !== true/);
  assert.match(routes, /ON CONFLICT\(afiliado_id,regulamento_id\) DO NOTHING/);
  assert.match(routes, /await client\.query\('BEGIN'\)/);
});

test('commercial APIs use backend acceptance enforcement while financial history stays available', () => {
  assert.match(server, /if \(req\.user\.perfil === 'afiliado'\)/);
  assert.match(server, /REGULAMENTO_PENDENTE/);
  assert.match(server, /financeiroPreservado: true/);
  assert.match(server, /app\.get\('\/api\/afiliado\/cupom', auth, requireAffiliateRegulation/);
  assert.match(server, /app\.put\('\/api\/afiliado\/cupom', auth, requireAffiliateRegulation/);
  assert.match(server, /affiliate-finance-routes'\)\(\{ pool, auth, soAdmin, requireAffiliateRegulation \}\)/);
});

test('frontend requires voluntary checkbox and renders stored text safely', () => {
  assert.match(html, /type="checkbox"/);
  assert.match(page, /button\.disabled=!checkbox\.checked/);
  assert.match(page, /\$\('document'\)\.textContent=r\.conteudo/);
  assert.match(page, /x-uk-csrf/);
  assert.match(page, /Aceite registrado com sucesso/);
});

test('received legal draft is packaged as an unpublished, non-mandatory seed', () => {
  assert.match(draftMigration, /numero_versao,titulo,conteudo,conteudo_sha256,status,aceite_obrigatorio,criado_por/);
  assert.match(draftMigration, /'1\.0'/);
  assert.match(draftMigration, /'rascunho',false,'central-homologacao'/);
  assert.match(draftMigration, /\$uti_like_minuta_01\$/);
  assert.doesNotMatch(draftMigration, /status='publicada'/);
  assert.doesNotMatch(draftMigration, /aceite_obrigatorio\)\s*VALUES[^;]*true/i);
});
