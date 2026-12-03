'use strict';

const {Router} = require('express');
const {createHash, randomBytes, createCipheriv, createDecipheriv} = require('node:crypto');
const {createClient, failure, gateway, productId} = require('./aliexpress-client');

const provider = 'aliexpress';
const callbackPath = '/api/admin/aliexpress/callback';
const panel = '/integracao-aliexpress.html';
const digest = value => createHash('sha256').update(value).digest('hex');
const validToken = token => typeof token === 'string' && token.length > 0 && token.length < 4096;

module.exports = function createAliExpress(pool, env = process.env, client = createClient(env)) {
  const router = Router();
  let lastSuccess = null;
  let lastError = null;
  let categoryCache;
  const snapshots = new Map();

  router.use((req, res, next) => {
    res.set({'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer'});
    if (req.method !== 'GET' && ['cross-site', 'same-site'].includes(req.get('Sec-Fetch-Site'))) {
      return res.status(403).json({erro: 'Abra a página administrativa na própria Uti Like.'});
    }
    next();
  });
  const route = handler => async (req, res) => {
    try { await handler(req, res); }
    catch (error) {
      const message = error.code === '42P01' ? 'Estrutura de fornecedores ausente. Confira a migration 027 no banco conectado.'
        : error.status ? error.message : 'Falha interna na integração. Confira a configuração.';
      if (req.path === '/callback') return res.redirect(303, panel + '?autorizacao=falhou');
      res.status(error.status || (error.code === '42P01' ? 503 : 500)).json({erro: message});
    }
  };
  async function communicate(method, data, token) {
    try {
      const result = await client.call(method, data, token);
      lastSuccess = new Date().toISOString();
      lastError = null;
      return result;
    } catch (error) {
      lastError = error.status ? error.message : 'Falha ao consultar o fornecedor.';
      throw error;
    }
  }
  function encryptionKey() {
    const secret = env.ALIEXPRESS_TOKEN_ENCRYPTION_KEY || '';
    if (!/^[0-9a-f]{64}$/i.test(secret)) throw failure('Configure ALIEXPRESS_TOKEN_ENCRYPTION_KEY com 32 bytes em hexadecimal.', 423);
    return Buffer.from(secret, 'hex');
  }
  function callbackUrl() {
    let url;
    try { url = new URL(env.ALIEXPRESS_CALLBACK_URL); } catch {}
    if (!url || url.pathname !== callbackPath || url.username || url.password || url.search || url.hash ||
      (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))) {
      throw failure('Configure a URL exata do callback administrativo.', 423);
    }
    return url.href;
  }
  async function readTokens(db) {
    const {rows} = await db.query('SELECT credenciais FROM public.fornecedor_api_autorizacoes WHERE fornecedor=$1', [provider]);
    const stored = rows[0]?.credenciais;
    if (!stored) return {access: env.ALIEXPRESS_ACCESS_TOKEN, refresh: env.ALIEXPRESS_REFRESH_TOKEN};
    const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), stored.subarray(0, 12));
    decipher.setAuthTag(stored.subarray(12, 28));
    return JSON.parse(Buffer.concat([decipher.update(stored.subarray(28)), decipher.final()]));
  }
  async function saveTokens(db, data, previous = {}) {
    if (!validToken(data.access_token)) throw failure('A AliExpress não retornou um token válido.', 502);
    const expiry = seconds => Number(seconds) > 0 ? Date.now() + Number(seconds) * 1000 : null;
    const tokens = {access: data.access_token, expires: expiry(data.expires_in),
      refresh: data.refresh_token || previous.refresh, refreshExpires: data.refresh_expires_in === undefined
        ? previous.refreshExpires : expiry(data.refresh_expires_in)};
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
    const encrypted = Buffer.concat([cipher.update(JSON.stringify(tokens)), cipher.final()]);
    await db.query('INSERT INTO public.fornecedor_api_autorizacoes VALUES ($1,$2,now()) ON CONFLICT (fornecedor) DO UPDATE SET credenciais=EXCLUDED.credenciais, atualizado_em=now()',
      [provider, Buffer.concat([iv, cipher.getAuthTag(), encrypted])]);
    return tokens;
  }
  async function tokenTransaction(action) {
    const db = await pool.connect();
    try {
      await db.query('BEGIN');
      await db.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['utilike:aliexpress:token']);
      const result = await action(db);
      await db.query('COMMIT');
      return result;
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    } finally { db.release(); }
  }
  async function refresh(db, tokens) {
    if (!validToken(tokens.refresh) || (tokens.refreshExpires && tokens.refreshExpires <= Date.now())) {
      throw failure('Autorize novamente a conta compradora.', 403);
    }
    encryptionKey();
    return saveTokens(db, await communicate('/auth/token/refresh', {refresh_token: tokens.refresh}), tokens);
  }
  async function accessToken() {
    client.assertEnabled();
    let tokens = await readTokens(pool);
    if (tokens.expires && tokens.expires <= Date.now() + 30000) {
      tokens = await tokenTransaction(async db => {
        const current = await readTokens(db);
        return current.expires && current.expires <= Date.now() + 30000 ? refresh(db, current) : current;
      });
    }
    if (!validToken(tokens.access)) throw failure('Autorize a conta compradora antes de consultar a API.', 403);
    return tokens.access;
  }
  const country = input => {
    const value = String(input || env.ALIEXPRESS_SHIP_TO_COUNTRY || 'BR').toUpperCase();
    if (!/^[A-Z]{2}$/.test(value)) throw failure('Use o código ISO de duas letras para o país.');
    return value;
  };
  const language = env.ALIEXPRESS_TARGET_LANGUAGE || 'PT';
  const currency = env.ALIEXPRESS_TARGET_CURRENCY || 'BRL';

  router.get('/status', route(async (req, res) => {
    const tokens = await readTokens(pool);
    res.json({ativo: client.enabled, appKeyConfigurada: client.keyConfigured, appSecretConfigurado: client.secretConfigured,
      accessToken: !tokens.access ? 'ausente' : tokens.expires && tokens.expires <= Date.now() ? 'expirado' : 'presente',
      validade: tokens.expires ? new Date(tokens.expires).toISOString() : null,
      ultimaComunicacao: lastSuccess, ultimoErro: lastError,
      permissoes: 'Confira no App Console e valide por operação.'});
  }));
  router.post('/autorizar', route(async (req, res) => {
    client.assertEnabled();
    encryptionKey();
    const redirect = callbackUrl();
    const state = randomBytes(32).toString('hex');
    await pool.query('DELETE FROM public.fornecedor_api_estados WHERE expira_em <= now()');
    await pool.query("INSERT INTO public.fornecedor_api_estados VALUES ($1,$2,$3,now()+interval '10 minutes')",
      [digest(state), provider, req.user.usuario]);
    const query = new URLSearchParams({response_type: 'code', client_id: env.ALIEXPRESS_APP_KEY, redirect_uri: redirect, state});
    // A chave pública do aplicativo segue somente no redirecionamento OAuth.
    res.redirect(303, gateway + '/oauth/authorize?' + query);
  }));
  router.get('/callback', route(async (req, res) => {
    client.assertEnabled();
    encryptionKey();
    const {state, code} = req.query;
    if (typeof state !== 'string' || !/^[a-f0-9]{64}$/.test(state) || !validToken(code)) {
      return res.redirect(303, panel + '?autorizacao=falhou');
    }
    const consumed = await pool.query('DELETE FROM public.fornecedor_api_estados WHERE hash=$1 AND fornecedor=$2 AND administrador=$3 AND expira_em>now() RETURNING hash',
      [digest(state), provider, req.user.usuario]);
    if (!consumed.rowCount) return res.redirect(303, panel + '?autorizacao=falhou');
    await tokenTransaction(async db => saveTokens(db, await communicate('/auth/token/create', {code})));
    res.redirect(303, panel + '?autorizacao=ok');
  }));
  router.post('/renovar', route(async (req, res) => {
    client.assertEnabled();
    await tokenTransaction(async db => refresh(db, await readTokens(db)));
    res.json({ok: true});
  }));
  async function categories() {
    return communicate('aliexpress.ds.category.get', {language}, await accessToken());
  }
  router.post('/testar', route(async (req, res) => {
    await categories();
    res.json({ok: true, operacao: 'Categorias'});
  }));
  router.get('/categorias', route(async (req, res) => {
    client.assertEnabled();
    if (req.query.atualizar === 'true' || !categoryCache || categoryCache.expires <= Date.now()) {
      categoryCache = {data: await categories(), expires: Date.now() + 60 * 60 * 1000};
    }
    res.json(categoryCache.data);
  }));
  router.get('/pesquisa', route(async (req, res) => {
    const keyWord = String(req.query.termo ?? '').trim();
    const pageIndex = Number(req.query.pagina ?? 1);
    const pageSize = Number(req.query.quantidade ?? 20);
    if (!keyWord || keyWord.length > 200 || !Number.isSafeInteger(pageIndex) || pageIndex < 1 ||
      !Number.isSafeInteger(pageSize) || pageSize < 1) throw failure('Confira termo, página e quantidade por página.');
    const business = {keyword: keyWord, page_index: pageIndex, page_size: pageSize,
      countryCode: country(req.query.destino), currency, local: language === 'PT' ? 'pt_BR' : language === 'EN' ? 'en_US' : language};
    const filters = String(req.query.categorias ?? req.query.categoria ?? '').split(',').filter(Boolean);
    if (filters.some(id => !/^\d{1,32}$/.test(id))) throw failure('Categorias oficiais inválidas.');
    const selected = new Set(filters);
    const from = req.query.origem ? country(req.query.origem) : null;
    const min = req.query.min === undefined ? 0 : Number(req.query.min);
    const max = req.query.max === undefined ? Infinity : Number(req.query.max);
    if (!Number.isFinite(min) || min < 0 || !(max >= min)) throw failure('Confira a faixa de preço observado.');
    const data = await communicate('aliexpress.ds.text.search', business, await accessToken());
    const products = data?.products?.selection_search_product ?? data?.products;
    const items = (Array.isArray(products) ? products : []).flatMap(product => {
      const id = String(product?.itemId ?? '');
      if (!/^\d{1,32}$/.test(id)) return [];
      const origin = /^[A-Z]{2}$/.test(product.shipFromCountry) ? product.shipFromCountry : null;
      const observed = product.targetSalePrice == null ? null : Number(product.targetSalePrice);
      const categories = [product.categoryId, product.firstLevelCategoryId, product.secondLevelCategoryId].map(String).filter(id => /^\d{1,32}$/.test(id));
      if ((selected.size && categories.length && !categories.some(id => selected.has(id))) || (from && from !== origin) ||
        ((min > 0 || max !== Infinity) && !(Number.isFinite(observed) && observed >= min && observed <= max))) return [];
      return [{id, nome: String(product.title ?? ''), origem: origin,
        categorias: categories,
        categoria: product.firstLevelCategoryName ?? null, subcategoria: product.secondLevelCategoryName ?? null,
        imagem: product.itemMainPic ?? null, disponivel: typeof product.available === 'boolean' ? product.available : null,
        precoObservado: Number.isFinite(observed) ? observed : null}];
    });
    res.json({pagina: pageIndex, moedaSolicitada: currency, itens: items, totalInformado: data?.totalCount ?? null, tamanhoRetornado: Number(data?.pageSize) || null, recebidos: Array.isArray(products) ? products.length : 0});
  }));
  async function detail(input, destination, targetCurrency = currency) {
    const id = productId(input);
    const destino = country(destination);
    const data = await communicate('aliexpress.ds.product.get',
      {product_id: id, ship_to_country: destino, target_currency: /^[A-Z]{3}$/.test(targetCurrency) ? targetCurrency : currency, target_language: language}, await accessToken());
    const returned = data?.ae_item_base_info_dto?.product_id ?? data?.product_id;
    if (String(returned ?? '') !== id) throw failure('A API não confirmou a identidade exata do produto.', 409);
    return {destino, data};
  }
  router.get('/produto', route(async (req, res) => {
    const id = productId(req.query.id);
    const result = await detail(id, req.query.destino);
    if (req.query.curadoria !== 'true') return res.json({id, ...result});
    const ticket = randomBytes(24).toString('hex');
    if (snapshots.size >= 250) snapshots.delete(snapshots.keys().next().value);
    snapshots.set(ticket, {id, user: req.user.usuario, result, expires: Date.now() + 30 * 60 * 1000});
    res.json({id, ...result, ticket});
  }));
  require('./aliexpress-reprecificacao').mountRepricing(router, {
    pool, route, detail, client, tick: env.UTI_LIKE_LOCAL_SAFE_MODE !== 'true'
  });
  require('./aliexpress-catalog')(router, {pool, route, detail, client, getSnapshot(ticket, id, user) {
    const snapshot = snapshots.get(ticket);
    if (!snapshot || snapshot.id !== id || snapshot.user !== user || snapshot.expires <= Date.now()) {
      throw failure('Consulte os detalhes novamente antes da aprovação.', 409);
    }
    return snapshot.result;
  }});
  return router;
};
