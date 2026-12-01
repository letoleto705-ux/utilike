'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('public/index.html','utf8');
const js=fs.readFileSync('public/vitrine-uk.js','utf8');

test('vitrine usa uma única pesquisa e preserva camera/lupa',()=>{
 assert.equal((html.match(/id="searchForm"/g)||[]).length,1);
 assert.match(html,/id="photoSearchBtn"/);assert.match(html,/class="search-submit"/);
});
test('cabeçalho compacto é sticky e não faz chamadas durante scroll',()=>{
 assert.match(js,/position:sticky!important/);assert.match(js,/uk-compact/);
 assert.match(js,/background:#fff!important/);assert.match(js,/const compactThreshold=72/);
 assert.doesNotMatch(js,/header\.offsetHeight\*\.35/);
 assert.match(js,/addEventListener\('scroll'/);assert.match(js,/requestAnimationFrame/);
 assert.doesNotMatch(js,/scroll[^\n]*api\(/i);
});
test('barra inferior mobile permanece no documento da vitrine',()=>{
 assert.match(html,/class="mobile-bottom-nav"/);assert.match(html,/id="mobileBagCount"/);assert.match(html,/id="ukNoticeBadge"/);
});
test('carrossel tem controlador único, swipe sem clique acidental e pausa em modal',()=>{
 assert.equal((html.match(/APRESENTA.{0,20}CARROSSEL UTI LIKE/g)||[]).length,1);
 assert.match(html,/duration=5600/);
 assert.match(html,/suppressClick/);
 assert.match(html,/MutationObserver\(syncModalPause\)/);
 assert.match(html,/e\.target\.closest\('button,a'\)/);
});
test('sticky permanece ativo no mobile e pesquisa por foto devolve foco',()=>{
 assert.match(html,/@media\(max-width:640px\)\{\.top\{position:sticky;top:0;z-index:100/);
 assert.match(html,/photoReturnFocus/);
 assert.match(html,/target\.isConnected/);
});
