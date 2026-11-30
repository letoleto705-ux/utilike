'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');

const migration = fs.readFileSync('database/018_afiliados_comunicados_leitura.sql', 'utf8');
const server = fs.readFileSync('server.js', 'utf8');
const page = fs.readFileSync('public/afiliados.html', 'utf8');
const script = fs.readFileSync('public/afiliados-uk.js', 'utf8');
const css = fs.readFileSync('public/uk-portao.css', 'utf8');

test('migration stores individual notification recognition and expiration', () => {
  assert.match(migration, /afiliado_notificacao_leituras/);
  assert.match(migration, /PRIMARY KEY \(notificacao_id, afiliado_id\)/);
  assert.match(migration, /ADD COLUMN IF NOT EXISTS expira_em/);
  assert.match(migration, /ON CONFLICT \(notificacao_id, afiliado_id\) DO NOTHING|PRIMARY KEY/);
});

test('backend scopes status and recognition to the authenticated affiliate', () => {
  assert.match(server, /app\.get\('\/api\/afiliado\/notificacoes\/status'/);
  assert.match(server, /app\.post\('\/api\/afiliado\/notificacoes\/reconhecer'/);
  assert.match(server, /req\.user\.usuario/);
  assert.match(server, /afiliado_notificacao_leituras/);
  assert.match(server, /n\.expira_em IS NULL OR n\.expira_em > now\(\)/);
  assert.match(server, /ON CONFLICT \(notificacao_id, afiliado_id\) DO NOTHING/);
});

test('frontend alerts, polls and acknowledges only when Comunicados opens', () => {
  assert.match(page, /data-notice-count/);
  assert.match(script, /\/api\/afiliado\/notificacoes\/status/);
  assert.match(script, /\/api\/afiliado\/notificacoes\/reconhecer/);
  assert.match(script, /setInterval\(/);
  assert.match(script, /60000\)/);
  assert.match(script, /tab\.addEventListener\('click'/);
  assert.match(script, /recognize:true/);
  assert.match(css, /has-new-notices/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

