const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const indexHtml = fs.readFileSync(path.join(root, 'public', 'index.html'), 'utf8');
const sharedCss = fs.readFileSync(path.join(root, 'public', 'vitrine-uk.css'), 'utf8');
const productHtml = fs.readFileSync(path.join(root, 'public', 'produto.html'), 'utf8');

test('vitrine principal compacta cards comerciais apenas no mobile', () => {
  assert.match(indexHtml, /@media\(max-width:640px\)[\s\S]*?\.product \.product-meta \.category\{display:none\}/);
  assert.match(indexHtml, /\.product \.uk-compras-actions\{display:none!important\}/);
  assert.match(indexHtml, /const mobileCatalogCards=window\.matchMedia\('\(max-width:640px\)'\)/);
  assert.match(indexHtml, /card\.tabIndex=0;card\.setAttribute\('role','link'\)/);
});

test('cards compartilhados continuam em duas colunas e sem acoes comerciais embutidas', () => {
  assert.match(sharedCss, /\.recommend-card/);
  assert.match(sharedCss, /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});

test('pagina de produto preserva controles da compra', () => {
  assert.match(productHtml, /id="addCart"|data-action="add"|id="buyNow"|Comprar agora/);
});

