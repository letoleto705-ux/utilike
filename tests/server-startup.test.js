'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const {runStartup} = require('../server-startup');
const createCJ = require('../cj-dropshipping-routes');

test('modo local seguro inicia sem chamar a reconciliação financeira', async () => {
  const calls = [];
  await runStartup({
    safeMode: true,
    reconcile: async () => calls.push('reconcile'),
    listen: () => calls.push('listen')
  });
  assert.deepEqual(calls, ['listen']);
});

test('inicialização normal reconcilia antes de escutar', async () => {
  const calls = [];
  await runStartup({
    safeMode: false,
    reconcile: async () => calls.push('reconcile'),
    listen: () => calls.push('listen')
  });
  assert.deepEqual(calls, ['reconcile', 'listen']);
});

test('modo local seguro desativa timers CJ e preserva rota administrativa de versão', async t => {
  const originalSetInterval = global.setInterval;
  let intervals = 0;
  global.setInterval = () => { intervals++; return {unref(){}}; };
  let router;
  try {
    router = createCJ({async query(){return {rows:[]};}}, {safeMode:true});
  } finally {
    global.setInterval = originalSetInterval;
  }
  assert.equal(intervals, 0);

  const app = express();
  app.use(router);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => server.once('listening', resolve).once('error', reject));
  t.after(() => server.close());
  const response = await fetch('http://127.0.0.1:' + server.address().port + '/integracao/versao');
  assert.equal(response.status, 200);
  assert.equal((await response.json()).versao, '7.1');
});

test('fora do modo local seguro os timers comerciais CJ continuam montados', () => {
  const originalSetInterval = global.setInterval;
  let intervals = 0;
  global.setInterval = () => { intervals++; return {unref(){}}; };
  try {
    createCJ({async query(){return {rows:[]};}});
  } finally {
    global.setInterval = originalSetInterval;
  }
  assert.equal(intervals, 3);
});
