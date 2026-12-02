'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('A mudança de altura não realimenta o limiar de rolagem do cabeçalho', () => {
  const source = readFileSync(path.join(__dirname, '../public/vitrine-uk.js'), 'utf8');
  const start = source.indexOf(' function installVitrineScrollHeader()');
  const end = source.indexOf('\n root.UK=UK;', start);
  const classes = new Set();
  const frames = [];
  const transitions = [];
  let onScroll;
  const window = {
    scrollY: 0,
    addEventListener(event, handler) {
      assert.equal(event, 'scroll');
      onScroll = handler;
    }
  };
  const header = {
    dataset: {},
    classList: {
      add() {},
      toggle(name, compact) {
        assert.equal(name, 'uk-compact');
        transitions.push(compact);
        if (!classes.has('uk-header-resizing')) {
          window.scrollY = Math.max(0, window.scrollY + (compact ? -73 : 73));
          onScroll();
        }
      }
    }
  };
  const document = {
    querySelector: () => header,
    createElement: () => ({}),
    head: { append(style) { assert.match(style.textContent, /html\.uk-header-resizing\{overflow-anchor:none\}/); } },
    documentElement: { classList: { add: name => classes.add(name), remove: name => classes.delete(name) } }
  };
  vm.runInNewContext(source.slice(start, end) + '\ninstallVitrineScrollHeader();', {
    document, window, requestAnimationFrame: fn => frames.push(fn)
  });

  window.scrollY = 105;
  onScroll();
  frames.shift()();
  assert.equal(window.scrollY, 105);
  assert.deepEqual(transitions, [true]);
  assert.ok(classes.has('uk-header-resizing'));
  frames.shift()();
  assert.equal(classes.size, 0);
  assert.equal(frames.length, 0);

  window.scrollY = 0;
  onScroll();
  frames.shift()();
  frames.shift()();
  assert.equal(window.scrollY, 0);
  assert.deepEqual(transitions, [true, false]);
});
