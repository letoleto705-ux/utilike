'use strict';

const {createHmac} = require('node:crypto');
const gateway = 'https://api-sg.aliexpress.com';
const methods = new Set(['/auth/token/create', '/auth/token/refresh', 'aliexpress.ds.product.get', 'aliexpress.ds.text.search', 'aliexpress.ds.category.get']);
const failure = (message, status = 400) => Object.assign(new Error(message), {status});
const digits = /^\d{1,32}$/;

function productId(value) {
  const input = String(value ?? '').trim();
  if (digits.test(input)) return input;
  try {
    const url = new URL(input);
    const match = /^\/item\/(\d{1,32})\.html$/.exec(url.pathname);
    if (url.protocol === 'https:' && ['aliexpress.com', 'www.aliexpress.com', 'pt.aliexpress.com', 'm.aliexpress.com'].includes(url.hostname)
      && !url.username && !url.password && !url.port && match) return match[1];
  } catch {}
  throw failure('Informe um ID ou link HTTPS direto de um produto AliExpress.');
}

function parseResponse(body) {
  // Preserva inteiros longos antes que JSON.parse converta os identificadores em doubles.
  return JSON.parse(body.replace(/"(?:[^"\\]|\\[\s\S])*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g,
    token => /^-?\d{16,}$/.test(token) ? JSON.stringify(token) : token));
}

function createClient(env = process.env, fetchRequest = fetch) {
  const {ALIEXPRESS_APP_KEY: key, ALIEXPRESS_APP_SECRET: secret} = env;
  const enabled = env.ALIEXPRESS_ENABLED === 'true';
  function assertEnabled() {
    if (!enabled || !key || !secret) throw failure('Ative a integração e configure App Key e App Secret.', 423);
  }
  async function call(method, business = {}, token) {
    assertEnabled();
    if (!methods.has(method)) throw failure('Capacidade fora do adaptador AliExpress.');
    const system = method.startsWith('/');
    const params = {...business, app_key: key, timestamp: String(Date.now()), sign_method: 'sha256',
      ...(system ? {} : {method, format: 'json', v: '2.0', session: token})};
    const data = Object.keys(params).sort().map(name => name + params[name]).join('');
    params.sign = createHmac('sha256', secret).update((system ? method : '') + data).digest('hex').toUpperCase();
    let response;
    let json;
    try {
      response = await fetchRequest(gateway + (system ? '/rest' + method : '/sync'), {
        method: 'POST', body: new URLSearchParams(params), redirect: 'error', signal: AbortSignal.timeout(12000)
      });
      if (response.status === 429) throw failure('Cota da AliExpress atingida. Aguarde antes de consultar novamente.', 429);
      if (!response.ok) throw failure('O gateway AliExpress recusou a consulta.', 502);
      json = parseResponse(await response.text());
    } catch (error) {
      if (error.status) throw error;
      throw failure('Falha de comunicação ou resposta inválida da AliExpress.', 502);
    }
    const result = json?.[method.replaceAll('.', '_') + '_response'] ?? json;
    const error = json?.error_response ?? result;
    const code = String(error?.sub_code ?? error?.code ?? result?.rsp_code ?? '');
    if (json?.error_response || !result || result.success === false || (code && !['0','00','200','OK','SUCCESS'].includes(code.toUpperCase()))) {
      if (/limit|quota|throttl/i.test(code)) throw failure('Cota da AliExpress atingida.', 429);
      if (/auth|session|token|permission|access/i.test(code)) throw failure('Verifique a autorização, validade do token e permissões no App Console.', 403);
      throw failure('A AliExpress não confirmou a operação solicitada.', 502);
    }
    return result.result ?? result.data ?? result;
  }
  return {call, assertEnabled, enabled, keyConfigured: Boolean(key), secretConfigured: Boolean(secret)};
}

module.exports = {createClient, failure, gateway, productId, parseResponse};
