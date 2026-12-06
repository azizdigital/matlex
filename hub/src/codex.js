/* MatLex Hub · jambatan ke ChatGPT melalui Codex CLI (log masuk dengan akaun ChatGPT awak; tiada kunci API).
   - status(): dipasang? log masuk? (`codex --version`, `codex login status`)
   - ask():    soalan dari MatLex -> `codex exec` dalam folder kosong, sandbox baca-sahaja, carian web live
   - dev():    ubah repo app GitHub awak (sandbox workspace-write); TIDAK push. Push dikongsi dengan Claude (claude.push) */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const util = require('./util');
const paths = require('./paths');

const err = (message, code) => Object.assign(new Error(message), { code });

class Codex {
  constructor(getCfg, log, claude) {
    this.getCfg = getCfg; this.log = log || (() => {}); this.claude = claude;
    this.busy = 0; this.version = null; this.loggedIn = null; this.lastCheck = 0; this.dropped = new Set();
  }
  async bin() { return util.which('codex'); }

  async status(force) {
    if (!force && Date.now() - this.lastCheck < 60000 && this.version !== null) return { installed: !!this.version, version: this.version, loggedIn: !!this.loggedIn, path: this.path };
    this.lastCheck = Date.now();
    const b = this.path = await this.bin();
    if (!b) { this.version = ''; this.loggedIn = false; return { installed: false, loggedIn: false }; }
    const v = await util.run(b, ['--version'], { timeout: 20000 });
    this.version = v.code === 0 ? (v.stdout.trim().split('\n').pop() || 'codex') : '';
    const s = await util.run(b, ['login', 'status'], { timeout: 20000 });
    this.loggedIn = s.code === 0;
    this.account = (s.stdout || s.stderr || '').trim().split('\n').pop().slice(0, 120);
    return { installed: !!this.version, version: this.version, loggedIn: this.loggedIn, account: this.account, path: b };
  }

  /* jalankan `codex exec`; prompt melalui stdin ("-"). Bendera yang tidak dikenali oleh versi Codex lama dibuang dan dicuba semula. */
  async exec(prompt, { cwd, sandbox = 'read-only', image, timeout = 180000, search } = {}) {
    const cfg = this.getCfg(), cc = cfg.codex || {};
    if (cc.enabled === false) throw err('ChatGPT (Codex) dimatikan di Hub', 'disabled');
    const b = await this.bin();
    if (!b) throw err('ChatGPT (Codex CLI) belum dipasang di PC. Buka MatLex Hub › Otak AI untuk pasang.', 'notinstalled');
    const work = cwd || paths.ensure(paths.file('codex-chat'));
    const out = path.join(paths.ensure(paths.file('codex-out')), 'jawapan-' + crypto.randomBytes(5).toString('hex') + '.txt');
    const useSearch = search != null ? search : cc.search !== false;
    /* [bendera, nilai?]: disusun supaya mudah dibuang satu-satu jika versi Codex tidak kenal */
    const flags = [['--skip-git-repo-check'], ['--sandbox', sandbox], ['--ephemeral'], ['--color', 'never'], ['--output-last-message', out]];
    if (cc.model) flags.push(['--model', cc.model]);
    if (image) flags.push(['--image', image]);
    /* "-c web_search=live": nilai bukan TOML sah dibaca sebagai teks (elak masalah petik dalam cmd.exe) */
    const pre = useSearch ? [['-c', 'web_search=live']] : [];
    const build = () => [].concat(...pre.filter(f => !this.dropped.has(f[0]))).concat(['exec']).concat(...flags.filter(f => !this.dropped.has(f[0]) || f[0] === '--output-last-message')).concat(['-']);
    this.busy++;
    try {
      let r;
      for (let attempt = 0; attempt < 4; attempt++) {
        r = await util.run(b, build(), { cwd: work, input: prompt, timeout, env: { MATLEX_HUB_CHILD: '1', NO_COLOR: '1' } });
        const bad = r.code !== 0 && /unexpected argument '(-[\w-]+)'|unrecognized (?:option|argument) '?(-[\w-]+)/i.exec(r.stderr || '');
        const flag = bad && (bad[1] || bad[2]);
        if (!flag || flag === '--output-last-message' || this.dropped.has(flag)) break;
        this.log(`Codex: versi ini tidak kenal ${flag}; cuba tanpanya`, 'warn'); this.dropped.add(flag);
      }
      let text = '';
      try { text = fs.readFileSync(out, 'utf8').trim(); } catch (e) { /* tiada fail */ }
      try { fs.unlinkSync(out); } catch (e) {}
      if (r.code !== 0 || !text) {
        const raw = `${r.stderr || ''}\n${r.stdout || ''}`;
        if (r.code === 0 && !text) text = (r.stdout || '').trim().split('\n').filter(Boolean).pop() || '';
        if (r.code !== 0 || !text) throw classify(raw);
      }
      return { text };
    } finally { this.busy--; }
  }

  /* soalan dari phone; image = base64 jpeg (pilihan) */
  async ask({ system, prompt, image }) {
    let img = null;
    if (image) {
      img = path.join(paths.ensure(paths.file('codex-chat')), 'gambar-' + Date.now() + '.jpg');
      fs.writeFileSync(img, Buffer.from(image, 'base64'));
      setTimeout(() => fs.unlink(img, () => {}), 10 * 60000);
    }
    const full = `${system || ''}

You are answering through MatLex Hub on the owner's PC. Do not run shell commands or read or change files: just answer.${image ? '\nThe owner attached a camera photo (the attached image). Look at it before answering.' : ''}

--- Conversation ---
${prompt}

Reply now as MatLex (only the reply text, following the format rules above).`;
    return (await this.exec(full, { image: img, timeout: 240000 })).text;
  }

  /* ubah repo app awak; perubahan disimpan dalam senarai Claude supaya devPush yang sama digunakan */
  async dev({ repo, task }) {
    if ((this.getCfg().permissions || {}).dev === 'off') throw new Error('Kebenaran ubah app dimatikan di Hub');
    const C = this.claude;
    for (const [id, d] of C.devs) if (d.repo === repo) C.devs.delete(id);
    const dir = await C.prepare(repo);
    const prompt = `You are working in a local clone of the owner's GitHub repository ${repo} (a web app served by GitHub Pages).
Task from the owner (may be in Malay):
${task}

Rules:
- Make the change carefully and keep the existing code style.
- Do NOT commit, push or create branches. The owner will review first.
- Do not touch secrets, workflows or unrelated files.
- When finished, reply with a short summary in Malay (max 6 lines) of what you changed and which files.`;
    const r = await this.exec(prompt, { cwd: dir, sandbox: 'workspace-write', timeout: 15 * 60000, search: false });
    const status = await C.git(dir, ['status', '--porcelain']);
    if (!status) return { text: (r.text ? r.text + '\n\n' : '') + 'Tiada fail yang berubah.', devId: null };
    const stat = await C.git(dir, ['diff', '--stat', 'HEAD']).catch(() => '');
    const devId = crypto.randomBytes(6).toString('hex');
    C.devs.set(devId, { repo, dir, task, summary: r.text, at: Date.now() });
    return { text: `${r.text}\n\n${stat || status}`.trim(), devId };
  }
}

/* ralat Codex -> mesej BM + kod untuk phone (nologin | quota | timeout | server) */
function classify(raw) {
  const s = String(raw || '');
  if (/not logged in|login required|please (log|sign) ?in|codex login|unauthori[sz]ed|\b401\b|expired.*(token|session)|refresh token/i.test(s)) return err('ChatGPT belum log masuk di PC. Buka MatLex Hub › Otak AI › Log masuk ChatGPT.', 'nologin');
  if (/usage limit|rate limit|too many requests|\b429\b|quota|hit your (usage )?limit|limit reached|try again (in|at)/i.test(s)) return err('Had ChatGPT dah habis buat masa ni.', 'quota');
  if (/\[tamat masa\]/.test(s)) return err('ChatGPT ambil masa terlalu lama.', 'timeout');
  const line = s.split('\n').map(x => x.trim()).filter(x => x && !/^\[?\d{4}-\d\d-\d\d/.test(x)).slice(-3).join(' ').slice(0, 300);
  return err(line || 'ChatGPT (Codex) tidak menjawab', 'server');
}

module.exports = { Codex, classify };
