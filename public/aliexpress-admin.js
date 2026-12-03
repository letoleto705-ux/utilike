'use strict';

const get = id => document.getElementById(id);
const repricing = document.body.dataset.modo === 'reprecificacao';
let selected;
let nextPage;
let firstOnPage = '';
const money = value => Number(value).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'});
const text = (tag, value) => Object.assign(document.createElement(tag), {textContent: String(value ?? '—')});
const message = value => { get('mensagem').textContent = value; };
const params = entries => new URLSearchParams(Object.entries(entries).filter(([, value]) => String(value).trim()));
const skus = raw => {
  const value = raw?.ae_item_sku_info_dtos?.ae_item_sku_info_d_t_o ?? raw?.ae_item_sku_info_dtos;
  return Array.isArray(value) ? value.filter(sku => (sku.sku_id ?? sku.id) != null) : [];
};

async function api(path, body, method = body === undefined ? 'GET' : 'POST') {
  const response = await fetch('/api/admin/aliexpress' + path, {
    method, cache: 'no-store', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok) {
    const unpublishedRoute = response.status === 404 && /^Rota .+ encontrada\.?$/i.test(data.erro ?? '');
    const error = unpublishedRoute
      ? 'A rota da Integração AliExpress não está registrada no backend em execução. Carregue a versão atual do servidor local.'
      : data.erro || 'Falha ao executar a operação.';
    throw Object.assign(Error(error), {status: response.status});
  }
  return data;
}
function action(button, handler) {
  return async event => {
    event?.preventDefault();
    button.disabled = true;
    message('Processando…');
    try {
      await handler(event);
      message('Operação concluída.');
    } catch (error) { message(error.message); }
    finally { button.disabled = false; }
  };
}
function pairs(container, values) {
  container.replaceChildren();
  for (const [name, value] of Object.entries(values)) container.append(text('dt', name), text('dd', value));
}
function showData(data) {
  get('dados').textContent = JSON.stringify(data, null, 2);
  get('resposta').open = true;
}
async function status() {
  const data = await api('/status');
  pairs(get('status'), {'Integração': data.ativo ? 'Ativa' : 'Desativada', 'App Key': data.appKeyConfigurada ? 'Configurada' : 'Ausente',
    'App Secret': data.appSecretConfigurado ? 'Configurado' : 'Ausente', 'Access Token': data.accessToken,
    'Validade': data.validade, 'Última comunicação': data.ultimaComunicacao, 'Último erro': data.ultimoErro, 'Permissões': data.permissoes});
}
function showReview(item) {
  selected = item;
  const raw = item.dados.data;
  const draft = item.revisao?.product ?? item.publicado;
  const fields = get('revisar').elements;
  get('revisar').reset();
  if (!repricing) get('traducao-conferida').hidden = !item.revisao?.traducaoPendente;
  fields.nome.value = draft?.nome ?? raw.ae_item_base_info_dto?.subject ?? '';
  fields.categoria.value = draft?.categoria ?? '';
  fields.descricao.value = draft?.descricao ?? '';
  fields.custo.value = draft?.custoOriginalFornecedor ?? '';
  fields.moeda.value = draft?.moedaFornecedor ?? 'BRL';
  fields.frete.value = draft?.freteEstimado ?? '';
  fields.estoque.value = draft?.estoque ?? '';
  fields.margem.value = draft?.margemMarkup ?? '';
  fields.margem.readOnly = Boolean(item.publicado);
  fields.evidencia.value = item.revisao?.evidence ?? '';
  fields.sku.replaceChildren(...skus(raw).map(sku => new Option(String(sku.sku_id ?? sku.id), String(sku.sku_id ?? sku.id))));
  if (draft?.sku) fields.sku.value = draft.sku;
  get('revisando').textContent = item.id_externo;
  get('dados-revisao').textContent = JSON.stringify(raw, null, 2);
  get('imagens').replaceChildren(...String(raw.ae_multimedia_info_dto?.image_urls ?? '').split(';').filter(url => /^https:\/\//i.test(url)).map(url => {
    const image = document.createElement('img');
    image.alt = 'Imagem do fornecedor';
    image.loading = 'lazy';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => image.remove(), {once: true});
    image.src = url;
    return image;
  }));
  const price = item.revisao?.price;
  pairs(get('proposta'), price ? {'Custo BRL': money(draft.custoFornecedor), 'Operacional': money(price.custoBrutoOperacional),
    'Lucro antes das comissões': money(price.lucroComercialAntesComissoes), 'Comissão direta': money(price.comissaoDireta),
    'Comissão indireta 1': money(price.comissaoIndireta1), 'Comissão indireta 2': money(price.comissaoIndireta2),
    'Comissão Extra nesta prévia': money(price.comissaoExtra), 'Empresa': money(price.lucroRealPrevistoEmpresa),
    'Preço sugerido': money(price.precoVitrine)} : {});
  get('publicar').hidden = !price || (!repricing && item.revisao?.traducaoPendente === true);
  get('publicar').textContent = item.produto_id ? 'Aplicar novo preço' : 'Publicar na vitrine';
  get('revisao').hidden = false;
}

async function list(after = '') {
  firstOnPage = after;
  const data = await api('/importados?' + params({depois: after, publicados: repricing}));
  nextPage = data.proxima;

  get('lista').replaceChildren();
  for (const item of data.itens) {

    if (repricing && !item.produto_id) continue;
    const tr = document.createElement('tr');
    const link = text('a', item.id_externo);
    link.href = 'https://www.aliexpress.com/item/' + encodeURIComponent(item.id_externo) + '.html';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const id = document.createElement('td');
    id.append(link);
    tr.append(id, ...[item.produto_id, item.dados.data.ae_item_base_info_dto?.subject, item.dados.destino,
      item.publicado ? money(item.publicado.precoPor) : null, item.revisao ? money(item.revisao.price.precoVitrine) : null].map(value => text('td', value)));
    const controls = document.createElement('td');
    const review = text('button', 'Revisar');
    review.onclick = () => showReview(item);
    controls.append(review);
    if (item.produto_id) {
      const refresh = text('button', 'Atualizar dados');
      refresh.onclick = action(refresh, async () => {
        const saved = await api('/importados', {id: item.id_externo, destino: item.dados.destino});
        showReview({...saved, publicado: item.publicado});
        await list(firstOnPage);
      });
      controls.append(' ', refresh);
      if (!repricing) {
        const copy = text('button', 'Robô Copy');
        copy.onclick = action(copy, async () => {
          const response = await api('/importados/' + item.id_externo + '/robo-copy', {});
          copy.textContent = 'Robô Copy · ' + response.status;
        });
        controls.append(' ', copy);
      }
    }
    tr.append(controls);
    get('lista').append(tr);
  }
  get('mais').hidden = !nextPage;
}
const table = get('tabela-area');
const slider = get('colunas');
function sync() {
  const max = table.scrollWidth - table.clientWidth;
  get('controle-colunas').hidden = max <= 1;
  slider.value = max > 1 ? Math.round(1000 * table.scrollLeft / max) : 0;
}
table.addEventListener('scroll', sync, {passive: true});
slider.oninput = () => { table.scrollLeft = (table.scrollWidth - table.clientWidth) * Number(slider.value) / 1000; };
const observer = new ResizeObserver(sync);
observer.observe(table);
observer.observe(table.querySelector('table'));

get('listar').onclick = action(get('listar'), () => list());
get('mais').onclick = action(get('mais'), () => list(nextPage));
get('revisar').onsubmit = async event => {
  const button = event.submitter;
  await action(button, async () => {
    const item = selected;
    const input = Object.fromEntries(new FormData(event.target));
    const saved = await api('/importados/' + item.id_externo + '/revisao', {...input, versao: item.versao, confirmado: input.confirmado === 'on'});
    await list(firstOnPage);
    showReview(saved);
  })(event);
};
get('publicar').onclick = action(get('publicar'), async () => {
  const item = selected;
  if (!window.confirm('Confirma a aplicação da revisão aprovada no catálogo conectado?')) return;
  await api('/importados/' + item.id_externo + '/publicar', {confirmado: true, versao: item.versao});
  await list(firstOnPage);
  get('revisao').hidden = true;
});
if (!repricing) {
  for (const name of ['testar','renovar']) get(name).onclick = action(get(name), async () => {
    try { await api('/' + name, {}); }
    finally { await status(); }
  });
  get('individual').onsubmit = event => action(event.submitter, async () => {
    const {id, destino} = Object.fromEntries(new FormData(event.target));
    const ids = [...new Set(id.split(/\r?\n/).map(value => value.trim()).filter(Boolean))];
    if (event.submitter.value === 'consultar') {
      if (ids.length !== 1) throw Error('Consulte um produto por vez ou salve a lista para revisão.');
      showData(await api('/produto?' + params({id: ids[0], destino})));
      return;
    }
    const outcomes = [];
    for (const input of ids) {
      try {
        const item = await api('/importados', {id: input, destino});
        outcomes.push({id: item.id_externo, revisao: 'Disponível'});
        if (ids.length === 1) showReview(item);
      } catch (error) {
        outcomes.push({entrada: input, erro: error.message});
        if (error.status === 429 || error.status === 403 || error.status === 423) break;
      }
    }
    showData(outcomes);
    await list();
  })(event);
  status().catch(error => message(error.message));
  const authorization = new URLSearchParams(location.search).get('autorizacao');
  if (authorization) {
    message(authorization === 'ok' ? 'Conta autorizada.' : 'A autorização não foi concluída. Confira a sessão e o callback cadastrado.');
    history.replaceState(null, '', location.pathname);
  }
}
list().catch(error => message(error.message));
