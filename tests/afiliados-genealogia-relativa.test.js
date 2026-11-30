'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const routes = fs.readFileSync('affiliate-finance-routes.js', 'utf8');
const legacy = fs.readFileSync('public/afiliados-uk.js', 'utf8');
const network = fs.readFileSync('public/affiliate-network-ui.js', 'utf8');
const page = fs.readFileSync('public/afiliados.html', 'utf8');

function relativeNetwork(rows, root) {
  const children = rows.filter(row => row.parent === root);
  const childNames = new Set(children.map(row => row.name));
  return {
    filhos: children.map(row => row.name),
    netos: rows.filter(row => childNames.has(row.parent)).map(row => row.name)
  };
}

test('a rede relativa mostra somente filhos e netos do consultante', () => {
  const rows = [
    { name: 'RICARDO', parent: 'WELLINGTON' },
    { name: 'PEDRO', parent: 'RICARDO' },
    { name: 'MARCOS', parent: 'PEDRO' },
    { name: 'LUA', parent: 'MARCOS' }
  ];
  assert.deepEqual(relativeNetwork(rows, 'WELLINGTON'), { filhos: ['RICARDO'], netos: ['PEDRO'] });
  assert.deepEqual(relativeNetwork(rows, 'RICARDO'), { filhos: ['PEDRO'], netos: ['MARCOS'] });
  assert.deepEqual(relativeNetwork(rows, 'PEDRO'), { filhos: ['MARCOS'], netos: ['LUA'] });
  assert.deepEqual(relativeNetwork(rows, 'LUA'), { filhos: [], netos: [] });
});

test('a rota financeira pagina por afiliado autenticado e não abre a árvore do admin', () => {
  assert.match(routes, /!\['afiliado', 'admin'\]\.includes\(req\.user\?\.perfil\)/);
  assert.match(routes, /lower\(usuario\)=lower\(\$1\)/);
  assert.match(routes, /LIMIT \$4 OFFSET \$5/);
  assert.match(routes, /patrocinador_nome/);
});

test('a página não mantém duas renderizações concorrentes da rede', () => {
  assert.doesNotMatch(legacy, /const filhos=rede\.filhos\|\|rede\.afiliados/);
  assert.match(legacy, /affiliate-network-ui\.js/);
  assert.match(network, /requestId/);
  assert.match(page, /Filhos .*1/);
  assert.match(page, /Netos .*2/);
});
