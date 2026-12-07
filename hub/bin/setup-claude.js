#!/usr/bin/env node
/* MatLex Hub · sambungkan Claude Code dengan MatLex:
   1. daftar pelayan MCP "matlex" (skop pengguna)
   2. pasang hook Stop + Notification dalam ~/.claude/settings.json (salinan sandaran dibuat dulu)
   Jalankan: npm run setup-claude   (atau butang di panel Hub › Claude Code) */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const util = require('../src/util');

/* MATLEX_HUB_ROOT: versi portable guna salinan tetap dalam folder data */
const ROOT = () => process.env.MATLEX_HUB_ROOT || path.resolve(__dirname, '..');
const MCP_ = () => path.join(ROOT(), 'mcp', 'matlex-mcp.js');
const NOTIFY_ = () => path.join(ROOT(), 'bin', 'matlex-notify.js');

async function setup({ quiet } = {}) {
  const lines = []; let ok = true; const MCP = MCP_(), NOTIFY = NOTIFY_();
  const say = t => { lines.push(t); if (!quiet) console.log(t); };
  const claude = await util.which('claude');
  /* tiada Node.js (pengguna installer/portable): guna Electron Hub sendiri sebagai Node (ELECTRON_RUN_AS_NODE=1) */
  const sysNode = await util.which('node');
  const viaElectron = !sysNode && !!process.versions.electron;
  const node = sysNode || (viaElectron ? process.execPath : 'node');
  if (!claude) { say('✗ Claude Code tidak dijumpai. Pasang dulu, kemudian jalankan semula.'); return { ok: false, lines }; }
  say('✓ Claude Code: ' + claude);
  if (!sysNode && !viaElectron) { say('✗ Node.js tidak dijumpai. Pasang Node.js LTS dari https://nodejs.org, kemudian jalankan semula.'); return { ok: false, lines }; }
  say('✓ Node: ' + node + (viaElectron ? ' (Electron Hub sebagai Node)' : ''));

  /* 1. MCP */
  await util.run(claude, ['mcp', 'remove', 'matlex', '-s', 'user'], { timeout: 30000 });
  const r = await util.run(claude, ['mcp', 'add', '-s', 'user', 'matlex'].concat(viaElectron ? ['-e', 'ELECTRON_RUN_AS_NODE=1'] : []).concat(['--', node, MCP]), { timeout: 30000 });
  if (r.code === 0) say('✓ MCP "matlex" didaftarkan (Claude Code boleh guna matlex_say, matlex_alert, matlex_remind, matlex_emotion, matlex_status)');
  else { ok = false; say('✗ Gagal daftar MCP: ' + (r.stderr || r.stdout).trim().slice(0, 300)); }

  /* 2. hook */
  const dir = path.join(os.homedir(), '.claude');
  const file = path.join(dir, 'settings.json');
  try {
    fs.mkdirSync(dir, { recursive: true });
    let s = {};
    if (fs.existsSync(file)) {
      const raw = fs.readFileSync(file, 'utf8');
      try { s = JSON.parse(raw); } catch (e) { throw new Error('settings.json Claude Code rosak (bukan JSON). Betulkan dulu: ' + file); }
      const bak = file + '.bak-matlex-' + Date.now();
      fs.writeFileSync(bak, raw); say('✓ Sandaran: ' + bak);
    }
    s.hooks = s.hooks || {};
    const q = p => `"${p}"`;   // sentiasa dipetik: bash (Git Bash) dan cmd kedua-duanya kekalkan laluan Windows
    const cmd = `${viaElectron ? 'ELECTRON_RUN_AS_NODE=1 ' : ''}${q(node)} ${q(NOTIFY)}`;
    for (const ev of ['Stop', 'Notification']) {
      const list = Array.isArray(s.hooks[ev]) ? s.hooks[ev] : [];
      const cleaned = list.map(g => Object.assign({}, g, { hooks: (g.hooks || []).filter(h => !String(h.command || '').includes('matlex-notify')) })).filter(g => g.hooks.length);
      cleaned.push({ hooks: [{ type: 'command', command: cmd, timeout: 10 }] });
      s.hooks[ev] = cleaned;
    }
    fs.writeFileSync(file, JSON.stringify(s, null, 2));
    say('✓ Hook dipasang: MatLex akan beritahu bila Claude Code siap atau perlukan perhatian');
  } catch (e) { ok = false; say('✗ Hook: ' + e.message); }

  say(ok ? '\nSiap! Mulakan semula sesi Claude Code yang sedang dibuka.' : '\nAda langkah yang gagal.');
  return { ok, lines };
}

async function remove() {
  const claude = await util.which('claude');
  if (claude) await util.run(claude, ['mcp', 'remove', 'matlex', '-s', 'user'], { timeout: 30000 });
  const file = path.join(os.homedir(), '.claude', 'settings.json');
  if (fs.existsSync(file)) {
    const s = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const ev of Object.keys(s.hooks || {})) s.hooks[ev] = (s.hooks[ev] || []).map(g => Object.assign({}, g, { hooks: (g.hooks || []).filter(h => !String(h.command || '').includes('matlex-notify')) })).filter(g => g.hooks.length);
    fs.writeFileSync(file, JSON.stringify(s, null, 2));
  }
  console.log('MatLex dibuang dari Claude Code.');
}

if (require.main === module) {
  (process.argv.includes('--remove') ? remove() : setup()).catch(e => { console.error(e.message); process.exit(1); });
}
module.exports = { setup, remove };
