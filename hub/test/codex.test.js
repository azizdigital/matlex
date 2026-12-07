/* MatLex Hub · ujian jambatan Codex dengan program "codex" palsu (tanpa akaun ChatGPT). Jalankan: npm test */
'use strict';
const os = require('os'), path = require('path'), fs = require('fs');
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'matlexcodex-')); process.env.MATLEX_HUB_DATA = DATA;
const assert = require('assert');
const H = path.join(__dirname, '..') + path.sep;
if (process.platform === 'win32') { console.log('(dilangkau di Windows)'); process.exit(0); }
/* codex palsu: rekod argumen + stdin; tulis jawapan ke --output-last-message; tiru ralat ikut mod */
const BIN = path.join(DATA, 'bin'); fs.mkdirSync(BIN);
fs.writeFileSync(path.join(BIN, 'codex'), `#!/usr/bin/env node
const fs = require('fs'); const a = process.argv.slice(2); const mode = process.env.FAKE_MODE || 'ok';
if (a[0] === '--version') { console.log('codex-cli 9.9.9'); process.exit(0); }
if (a[0] === 'login' && a[1] === 'status') { if (mode === 'nologin') { console.error('Not logged in'); process.exit(1); } console.log('Logged in using ChatGPT'); process.exit(0); }
let input = ''; process.stdin.on('data', d => input += d); process.stdin.on('end', () => {
  fs.appendFileSync(process.env.FAKE_LOG, JSON.stringify({ a, input }) + '\\n');
  process.stderr.write('user\\n' + input + '\\n');   // Codex sebenar menggemakan prompt ke stderr
  if (mode === 'crash') { console.error('ERROR: stream disconnected'); process.exit(1); }
  if (mode === 'oldflag' && a.includes('--ephemeral')) { console.error("error: unexpected argument '--ephemeral' found"); process.exit(2); }
  if (mode === 'nologin') { console.error('Error: Not logged in. Run codex login'); process.exit(1); }
  if (mode === 'quota') { console.error("You've hit your usage limit. Try again in 3 hours."); process.exit(1); }
  const o = a[a.indexOf('--output-last-message') + 1]; fs.writeFileSync(o, '[happy] Jawapan ChatGPT: ' + input.split('\\n').filter(l => l.startsWith('Owner:')).pop());
  console.log('tokens used: 10');
});
`, { mode: 0o755 });
process.env.PATH = BIN + path.delimiter + process.env.PATH;
const LOG = process.env.FAKE_LOG = path.join(DATA, 'calls.log');
const { Codex } = require(H + 'src/codex');
const cfg = { codex: { search: true }, permissions: {} };
(async () => {
  const cx = new Codex(() => cfg, () => {}, null);
  let st = await cx.status(true); assert.ok(st.installed && st.loggedIn && /9\.9\.9/.test(st.version)); console.log('✓ status:', st.version, '·', st.account);
  let t = await cx.ask({ system: 'SYS', prompt: 'Owner: apa khabar' }); assert.ok(/Jawapan ChatGPT: Owner: apa khabar/.test(t)); console.log('✓ ask ->', t);
  let call = JSON.parse(fs.readFileSync(LOG, 'utf8').trim().split('\n').pop());
  assert.deepStrictEqual(call.a.slice(0, 5), ['-c', 'web_search=live', '-c', 'features.shell_tool=false', 'exec']); assert.ok(call.a.includes('--skip-git-repo-check') && call.a.includes('read-only')); assert.deepStrictEqual(call.a.slice(-2), ['--', '-']); assert.ok(call.input.startsWith('SYS'));
  console.log('✓ argumen:', call.a.join(' '));
  t = await cx.ask({ system: 'S', prompt: 'Owner: ini apa?', image: Buffer.from('jpg').toString('base64') });
  call = JSON.parse(fs.readFileSync(LOG, 'utf8').trim().split('\n').pop()); const img = call.a[call.a.indexOf('--image') + 1]; assert.ok(/gambar-\d+\.jpg$/.test(img)); assert.strictEqual(call.a.indexOf('--image'), call.a.indexOf('exec') + 1); assert.ok(!fs.existsSync(img)); console.log('✓ gambar dihantar dengan --image (terus selepas exec) dan dipadam selepas jawapan');
  process.env.FAKE_MODE = 'oldflag'; t = await cx.ask({ system: 'S', prompt: 'Owner: versi lama' }); assert.ok(/versi lama/.test(t)); assert.ok(cx.dropped.has('--ephemeral')); console.log('✓ bendera tidak dikenali dibuang dan dicuba semula');
  process.env.FAKE_MODE = 'crash'; await assert.rejects(cx.ask({ system: 'S', prompt: 'Owner: kenapa quota data saya habis? try again in 5 minit' }), e => e.code === 'server'); console.log('✓ kata "quota" dalam soalan tidak disalah tafsir sebagai had');
  cfg.codex.search = false; process.env.FAKE_MODE = 'ok'; await cx.ask({ system: 'S', prompt: 'Owner: x' }); call = JSON.parse(fs.readFileSync(LOG, 'utf8').trim().split('\n').pop()); assert.deepStrictEqual(call.a.slice(0, 2), ['-c', 'web_search=disabled']); cfg.codex.search = true; console.log('✓ carian dimatikan = web_search=disabled');
  process.env.FAKE_MODE = 'quota'; await assert.rejects(cx.ask({ system: 'S', prompt: 'Owner: x' }), e => e.code === 'quota'); console.log('✓ had -> kod quota');
  process.env.FAKE_MODE = 'nologin'; await assert.rejects(cx.ask({ system: 'S', prompt: 'Owner: x' }), e => e.code === 'nologin'); st = await cx.status(true); assert.ok(st.installed && !st.loggedIn); console.log('✓ belum log masuk -> kod nologin');
  cfg.codex.enabled = false; await assert.rejects(cx.ask({ prompt: 'x' }), e => e.code === 'disabled'); console.log('✓ dimatikan');
  console.log('\nUJIAN CODEX LULUS'); process.exit(0);
})().catch(e => { console.error('GAGAL', e); process.exit(1); });
