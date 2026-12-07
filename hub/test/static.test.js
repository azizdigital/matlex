/* MatLex Hub · semakan statik: setiap call('x') dalam panel mesti dibenarkan oleh preload dan dikendalikan oleh main.js */
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert');
const H = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(H, f), 'utf8');
const pre = read('preload-panel.js'), main = read('main.js'), panel = read('ui/panel.js');
const CALLS = eval(pre.match(/const CALLS = (\[[\s\S]*?\]);/)[1]);
const used = [...new Set([...panel.matchAll(/call\('([\w:]+)'/g)].map(m => m[1]))];
const handled = new Set([...main.matchAll(/handle\('([\w:]+)'/g)].map(m => m[1]));
const notAllowed = used.filter(c => !CALLS.includes(c));
const notHandled = CALLS.filter(c => !handled.has(c));
assert.deepStrictEqual(notAllowed, [], 'panel guna saluran yang tidak dibenarkan preload: ' + notAllowed);
assert.deepStrictEqual(notHandled, [], 'preload benarkan saluran tanpa pengendali main.js: ' + notHandled);
console.log(`✓ ${used.length} saluran panel dibenarkan & dikendalikan`);
console.log('UJIAN STATIK LULUS');
