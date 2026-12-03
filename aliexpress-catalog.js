'use strict';

const {randomUUID} = require('node:crypto');
const {failure, productId} = require('./aliexpress-client');
const {getConfig} = require('./precificacao-central');
const {calculateProduct, roundMoney} = require('./affiliate-pricing');
const {getRate} = require('./cambio-awesome');

const fornecedor = 'aliexpress';
const clean = (value, max) => String(value ?? '').trim().slice(0, max);
const https = value => {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch {}
  return null;
};
const money = (value, label, min = 0, max = 10000000) => {
  if (!['string', 'number'].includes(typeof value) || !String(value).trim() ||
    !Number.isFinite(Number(value)) || Number(value) < min || Number(value) > max) throw failure('Confira ' + label + '.');
  return Number(value);
};

module.exports = function mountCatalog(router, {pool, route, detail, client, getSnapshot}) {
  async function transaction(action) {
    const db = await pool.connect();
    try {
      await db.query('BEGIN');
      const result = await action(db);
      await db.query('COMMIT');
      return result;
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    } finally { db.release(); }
  }
  async function row(db, id, lock = false) {
    const {rows} = await db.query('SELECT * FROM public.fornecedor_api_produtos WHERE fornecedor=$1 AND id_externo=$2' +
      (lock ? ' FOR UPDATE' : ''), [fornecedor, id]);
    if (!rows.length) throw failure('Importe o produto para revisão primeiro.', 404);
    return rows[0];
  }
  async function event(db, id, user, action, data) {
    await db.query('INSERT INTO public.fornecedor_api_eventos(fornecedor,id_externo,acao,administrador,detalhes) VALUES($1,$2,$3,$4,$5)',
      [fornecedor, id, action, user, data]);
  }
  router.get('/curadoria/registrados', route(async (req, res) => {
    const ids = [...new Set(String(req.query.ids ?? '').split(',').filter(Boolean))];
    if (ids.length > 50 || ids.some(id => !/^\d{1,32}$/.test(id))) throw failure('IDs de consulta inválidos.');
    const {rows} = await pool.query('SELECT id_externo,produto_id,revisao FROM public.fornecedor_api_produtos WHERE fornecedor=$1 AND id_externo=ANY($2::text[])',
      [fornecedor, ids]);
    if (rows.some(item => item.produto_id)) {
      const products = (await pool.query("SELECT valor FROM public.config WHERE chave='produtos'")).rows[0]?.valor;
      const byId = new Map(Array.isArray(products) ? products.filter(Boolean).map(product => [String(product.id), product]) : []);
      const queue = await pool.query('SELECT produto_id,status FROM public.robo_copy_produtos WHERE produto_id=ANY($1::text[])',
        [rows.map(item => item.produto_id).filter(Boolean)]);
      const status = new Map(queue.rows.map(item => [item.produto_id,item.status]));
      for (const item of rows) {
        item.publicado = byId.get(item.produto_id) ?? null;
        item.copy = status.get(item.produto_id) ?? null;
      }
    }
    res.json({itens:rows});
  }));
  router.get('/importados', route(async (req, res) => {
    const after = req.query.depois ? productId(req.query.depois) : '';
    const published = req.query.publicados === 'true';
    const {rows} = await pool.query('SELECT id_externo,produto_id,dados,revisao,versao,atualizado_em FROM public.fornecedor_api_produtos WHERE fornecedor=$1 AND id_externo>$2 AND (NOT $3::boolean OR produto_id IS NOT NULL) ORDER BY id_externo LIMIT 25',
      [fornecedor, after, published]);
    if (rows.some(item => item.produto_id)) {
      const catalog = await pool.query("SELECT valor FROM public.config WHERE chave='produtos'");
      const products = catalog.rows[0]?.valor;
      const byId = new Map(Array.isArray(products) ? products.filter(Boolean).map(product => [String(product.id), product]) : []);
      for (const item of rows) item.publicado = byId.get(item.produto_id) ?? null;
    }
    res.json({itens: rows, proxima: rows.length === 25 ? rows.at(-1).id_externo : null});
  }));
  const importInProgress = new Set();
  router.post('/importados', route(async (req, res) => {
    const id = productId(req.body?.id);
    if (importInProgress.has(id)) throw failure('Já existe uma consulta em andamento para este produto.', 409);
    importInProgress.add(id);
    try {
      const data = await detail(id, req.body?.destino);
      const item = await transaction(async db => {
        const {rows} = await db.query(
          'INSERT INTO public.fornecedor_api_produtos(fornecedor,id_externo,dados) VALUES($1,$2,$3) ON CONFLICT(fornecedor,id_externo) DO UPDATE SET dados=EXCLUDED.dados,revisao=NULL,versao=fornecedor_api_produtos.versao+1,atualizado_em=now() RETURNING *',
          [fornecedor, id, data]);
        await event(db, id, req.user.usuario, 'consulta', {destino: data.destino, versao: rows[0].versao});
        return rows[0];
      });
      res.json(item);
    } finally { importInProgress.delete(id); }
  }));

  async function proposal(db, item, input) {
    const id = item.id_externo;
    const cost = money(input.custo, 'o custo recorrente', 0.01);
    const currency = input.moeda;
    if (!['USD', 'BRL'].includes(currency)) throw failure('Informe custo em BRL ou USD.');
    const margin = money(input.margem, 'a margem individual', 0, 99999.99);
    const freight = money(input.frete, 'o frete confirmado em BRL');
    const quantity = money(input.estoque, 'o estoque confirmado', 1);
    if (!Number.isInteger(quantity)) throw failure('O estoque deve ser inteiro.');
    const name = clean(input.nome, 250);
    const category = clean(input.categoria, 120);
    const evidence = clean(input.evidencia, 1000);
    if (!name || !category || !evidence || input.confirmado !== true) {
      throw failure('Informe título, categoria interna e evidência de custo, frete, estoque e direitos das imagens.');
    }
    const fx = currency === 'USD' ? await getRate(pool) : null;
    const costBRL = roundMoney(cost * (fx?.taxa ?? 1));

    if (item.dados.destino !== 'BR') throw failure('A revisão comercial deve usar o Brasil como destino.');
    const raw = item.dados.data;
    const skus = raw.ae_item_sku_info_dtos?.ae_item_sku_info_d_t_o ?? raw.ae_item_sku_info_dtos;
    const selected = clean(input.sku, 180);
    const variant = Array.isArray(skus) && skus.find(sku => String(sku.sku_id ?? sku.id ?? '') === selected);
    if (!variant) throw failure('Selecione um SKU com ID confirmado pela resposta da AliExpress.');
    const reported = variant.sku_available_stock ?? variant.ipm_sku_stock;
    if (variant.sku_stock === false || (reported != null && Number.isFinite(Number(reported)) && quantity > Number(reported))) {
      throw failure('O estoque informado diverge da disponibilidade retornada para o SKU.');
    }
    const images = [...new Set(String(raw.ae_multimedia_info_dto?.image_urls ?? '').split(';').map(https).filter(Boolean))];
    if (!images.length) throw failure('O produto não possui imagem HTTPS confirmada.');
    const config = await getConfig(db);
    let price;
    try { price = calculateProduct({...config, custoFornecedor: costBRL, margem: margin, frete: freight}, config); }
    catch { throw failure('O custo, as taxas e a margem não permitem calcular um preço válido.'); }
    const properties = raw.ae_item_properties?.ae_item_property ?? raw.ae_item_properties;
    const specifications = Array.isArray(properties) ? Object.fromEntries(properties.map(property =>
      [clean(property.attr_name, 100), clean(property.attr_value, 300)]).filter(([name, value]) => name && value)) : {};
    const product = {nome: name, categoria: category, descricao: clean(input.descricao, 10000), imagem: images[0],
      especificacoes: specifications,
      imagens: images, estoque: quantity, sku: selected, fornecedor, fornecedorIdExterno: id,
      produtoUrl: 'https://www.aliexpress.com/item/' + id + '.html', precoPor: price.precoVitrine,
      custoFornecedor: costBRL, moedaFornecedor: currency, custoOriginalFornecedor: cost,
      freteEstimado: freight, margemMarkup: margin, destinoBrasil: true, ativo: true};
    const catalog = await db.query("SELECT valor FROM public.config WHERE chave='produtos'");
    const products = catalog.rows[0]?.valor;
    const current = item.produto_id && Array.isArray(products) ? products.find(p => p && String(p.id) === item.produto_id) : null;
    if (item.produto_id && (!current || current.sku !== selected || current.margemMarkup !== margin)) {
      throw failure('A reprecificação exige o SKU e a margem vigentes.');
    }
    return {current, review: {product, price, config, evidence, fx, precoAnterior: current?.precoPor}};
  }

  router.post('/curadoria/:id/previsao', route(async (req, res) => {
    client.assertEnabled();
    const id = productId(req.params.id);
    const source = getSnapshot(req.body?.ticket, id, req.user.usuario);
    const {review} = await proposal(pool, {id_externo: id, dados: source}, req.body);
    res.json(review);
  }));

  router.post('/curadoria/:id/aprovar', route(async (req, res) => {
    client.assertEnabled();
    const id = productId(req.params.id);
    const data = getSnapshot(req.body?.ticket, id, req.user.usuario);
    const {review} = await proposal(pool, {id_externo: id, dados: data}, req.body);
    review.traducaoPendente = req.body.traducaoPendente === 'on';
    const updated = await transaction(async db => {
      const {rows} = await db.query(
        'INSERT INTO public.fornecedor_api_produtos(fornecedor,id_externo,dados,revisao) VALUES($1,$2,$3,$4) ON CONFLICT(fornecedor,id_externo) DO UPDATE SET dados=EXCLUDED.dados,revisao=EXCLUDED.revisao,versao=fornecedor_api_produtos.versao+1,atualizado_em=now() WHERE fornecedor_api_produtos.produto_id IS NULL RETURNING *',
        [fornecedor, id, data, review]);
      if (!rows.length) throw failure('O produto já foi publicado. Use a reprecificação para alterações.', 409);
      await event(db, id, req.user.usuario, 'aprovacao', review);
      return rows[0];
    });
    res.json(updated);
  }));

  router.post('/importados/:id/robo-copy', route(async (req, res) => {
    const id = productId(req.params.id);
    const {produto_id: product} = await row(pool, id);
    if (!product) throw failure('O Robô Copy existente precisa da página de um produto publicado.', 409);
    const origin = process.env.UTI_LIKE_LOCAL_SAFE_MODE === 'true' ? 'http://localhost:3000' : null;
    if (!origin) throw failure('O encaminhamento por esta integração está disponível no ambiente local seguro.', 423);
    const result = await pool.query(
      "INSERT INTO public.robo_copy_produtos(produto_id,produto_url,status,origem) VALUES($1,$2,'processando','aliexpress_admin_local') ON CONFLICT(produto_id) DO NOTHING RETURNING produto_id",
      [product, origin + '/produto.html?id=' + encodeURIComponent(product)]);
    const status = result.rowCount ? 'processando' : (await pool.query('SELECT status FROM public.robo_copy_produtos WHERE produto_id=$1', [product])).rows[0]?.status;
    res.json({status});
  }));

  router.post('/importados/:id/revisao', route(async (req, res) => {
    client.assertEnabled();
    const id = productId(req.params.id);
    const input = req.body || {};
    const review = await transaction(async db => {
      const item = await row(db, id, true);
      if (String(input.versao) !== item.versao) throw failure('Os dados foram atualizados. Reabra a revisão.', 409);
      const {current, review} = await proposal(db, item, input);
      if (item.revisao?.traducaoPendente) review.traducaoPendente = input.traducaoConferida !== 'on';
      await db.query('UPDATE public.fornecedor_api_produtos SET revisao=$3,versao=versao+1,atualizado_em=now() WHERE fornecedor=$1 AND id_externo=$2',
        [fornecedor, id, review]);
      await event(db, id, req.user.usuario, 'revisao', review);
      return {...item, publicado: current, revisao: review, versao: String(BigInt(item.versao) + 1n)};
    });
    res.json(review);
  }));

  router.post('/importados/:id/publicar', route(async (req, res) => {
    client.assertEnabled();
    const id = productId(req.params.id);
    if (req.body?.confirmado !== true) throw failure('Confirme a publicação ou a aplicação do novo preço.');
    const result = await transaction(async db => {
      const item = await row(db, id, true);
      if (!item.revisao || String(req.body.versao) !== item.versao) throw failure('Confira a versão aprovada antes de aplicar.', 409);
      const {rows} = await db.query("SELECT valor FROM public.config WHERE chave='produtos' FOR UPDATE");
      const list = rows[0]?.valor;
      if (!Array.isArray(list)) throw failure('O catálogo compartilhado está indisponível.', 409);
      const existing = list.find(p => p && item.produto_id && String(p.id) === item.produto_id);
      if (!existing && item.produto_id) throw failure('O vínculo com o catálogo precisa de revisão administrativa.', 409);
      const collision = list.some(p => p && p !== existing && (p.fornecedor === fornecedor && String(p.fornecedorIdExterno) === id ||
        [p.produtoUrl, p.url, p.urlOrigem, p.urlProduto, p.link, p.linkProduto, p.sourceUrl].some(value => {
          try { return typeof value === 'string' && value.includes('/') && productId(value) === id; }
          catch { return false; }
        })));
      if (collision) throw failure('Possível produto existente. Revise o vínculo antes de publicar.', 409);
      if (existing && existing.precoPor !== item.revisao.precoAnterior) {
        throw failure('O preço vigente mudou. Refaça a revisão.', 409);
      }
      if (item.revisao.traducaoPendente) throw failure('Revise e confirme o texto em português antes da publicação.', 409);
      const approved = item.revisao.product;
      if (existing && (String(existing.sku) !== approved.sku || Number(existing.margemMarkup) !== approved.margemMarkup ||
        existing.fornecedor !== fornecedor || String(existing.fornecedorIdExterno) !== id)) {
        throw failure('A reprecificação requer o mesmo SKU e a margem já aprovada.', 409);
      }
      const updated = existing ? {...existing, precoPor: approved.precoPor, custoFornecedor: approved.custoFornecedor,
        moedaFornecedor: approved.moedaFornecedor, custoOriginalFornecedor: approved.custoOriginalFornecedor,
        freteEstimado: approved.freteEstimado} : {...approved, id: randomUUID()};
      const next = existing ? list.map(p => p === existing ? updated : p) : [...list, updated];
      await db.query("UPDATE public.config SET valor=$1::jsonb WHERE chave='produtos'", [JSON.stringify(next)]);
      await db.query('UPDATE public.fornecedor_api_produtos SET produto_id=$3,revisao=NULL,versao=versao+1,atualizado_em=now() WHERE fornecedor=$1 AND id_externo=$2',
        [fornecedor, id, updated.id]);
      await event(db, id, req.user.usuario, existing ? 'reprecificacao' : 'publicacao',
        {produtoId: updated.id, anterior: existing?.precoPor, preco: updated.precoPor, revisao: item.revisao});
      return {produtoId: updated.id, preco: updated.precoPor};
    });
    res.json(result);
  }));
};
