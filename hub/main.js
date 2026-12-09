/* MatLex Hub · aplikasi Electron (Windows). Jalankan: npm install, kemudian npm start.
   Tetingkap: Panel Hub (pairing QR, peranti, deck, Claude Code, mesyuarat, tetapan) dan Muka MatLex desktop. */
'use strict';
const { app, BrowserWindow, Tray, Menu, ipcMain, dialog, shell, safeStorage, protocol, net: enet, globalShortcut, Notification, nativeImage, session, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
const url = require('url');
const QRCode = require('qrcode');

/* satu Hub sahaja (installer, portable atau dari kod): kunci diambil SEBELUM fail penunjuk ditulis/dipadam.
   Hub kedua tutup serta-merta; Hub pertama buka panel (event second-instance). */
if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

/* ---------- versi portable: data di pendrive jika ada folder "MatLexHub-data" di sebelah .exe ---------- */
(function portableData() {
  const exeDir = process.env.PORTABLE_EXECUTABLE_DIR;
  const appData = process.env.APPDATA || path.join(require('os').homedir(), 'AppData', 'Roaming');
  const ptrFile = path.join(appData, 'MatLexHub', 'data-location.json');
  const d = exeDir && path.join(exeDir, 'MatLexHub-data');
  if (d && fs.existsSync(d)) {
    process.env.MATLEX_HUB_DATA = path.join(d, 'hub');
    process.env.MATLEX_HUB_DOCS = path.join(d, 'Dokumen');
    process.env.MATLEX_HUB_PORTABLE = '1';
    try { fs.mkdirSync(path.dirname(ptrFile), { recursive: true }); fs.writeFileSync(ptrFile, JSON.stringify({ dataDir: process.env.MATLEX_HUB_DATA, docsDir: process.env.MATLEX_HUB_DOCS, exe: process.env.PORTABLE_EXECUTABLE_FILE, at: new Date().toISOString() }, null, 2)); } catch (e) {}
  } else {
    try { fs.unlinkSync(ptrFile); } catch (e) {}   // bukan mod pendrive: guna data dalam PC
  }
})();

const paths = require('./src/paths');
/* ralat tidak dijangka: catat dalam Log panel dan fail, jangan tutup Hub senyap-senyap */
const crashLog = (kind, e) => {
  const msg = `${kind}: ${(e && (e.stack || e.message)) || e}`;
  try { require('fs').appendFileSync(require('path').join(paths.dataDir, 'ralat.log'), new Date().toISOString() + ' ' + msg + '\n'); } catch (x) {}
  try { if (typeof hub !== 'undefined' && hub) hub.log(msg.split('\n')[0].slice(0, 200), 'warn'); else console.error(msg); } catch (x) {}
};
process.on('uncaughtException', e => crashLog('Ralat', e));
process.on('unhandledRejection', e => crashLog('Ralat (janji)', e));

/* ---------- jejak ranap native (GPU / renderer) supaya "tutup senyap" & "skrin hitam" ada bukti ----------
   minidump dalam <data>/crash, log Chromium (ralat sahaja) dalam <data>/chromium.log. */
try {
  fs.mkdirSync(paths.dataDir, { recursive: true });
  app.setPath('crashDumps', path.join(paths.dataDir, 'crash'));
  require('electron').crashReporter.start({ uploadToServer: false, compress: true });
  app.commandLine.appendSwitch('enable-logging', 'file');
  app.commandLine.appendSwitch('log-file', path.join(paths.dataDir, 'chromium.log'));
  app.commandLine.appendSwitch('log-level', '2');
} catch (e) { crashLog('crashReporter', e); }
/* pilihan "Matikan pecutan GPU" (Panel › Tetapan): dibaca terus dari config.json kerana mesti sebelum app sedia */
try { const c0 = JSON.parse(fs.readFileSync(path.join(paths.dataDir, 'config.json'), 'utf8')); if (c0 && c0.gpuOff) app.disableHardwareAcceleration(); } catch (e) {}
app.on('child-process-gone', (e, d) => {
  crashLog('Proses anak mati', `${d.type} ${d.reason} kod=${d.exitCode}${d.name ? ' ' + d.name : ''}${d.serviceName ? ' ' + d.serviceName : ''}`);
  /* GPU mati: lukis semula tetingkap (jika tidak kekal hitam sehingga diubah saiz) */
  if (d.type === 'GPU') setTimeout(() => { for (const w of BrowserWindow.getAllWindows()) { try { if (!w.isDestroyed()) w.webContents.invalidate(); } catch (x) {} } }, 1500);
});
/* renderer tetingkap mati / beku: catat, muat semula (maks 3 kali dalam 10 minit), jangan biar tetingkap hitam */
const guardN = {};
function guard(win, name) {
  const wc = win.webContents;
  wc.on('render-process-gone', (e, d) => {
    crashLog(`Paparan ${name} mati`, `${d.reason} kod=${d.exitCode}`);
    if (d.reason === 'clean-exit' || win.isDestroyed()) return;
    const g = guardN[name] = guardN[name] && Date.now() - guardN[name].t < 600000 ? guardN[name] : { n: 0, t: Date.now() };
    g.n++;
    if (g.n <= 3) setTimeout(() => { if (!win.isDestroyed()) wc.reload(); }, 1000 * g.n);
    else { crashLog(`Paparan ${name}`, 'mati berulang: tetingkap ditutup (buka semula dari tray)'); win.destroy(); }
  });
  let hungTimer = 0;
  win.on('unresponsive', () => {
    crashLog(`Tetingkap ${name}`, 'tidak menjawab');
    clearTimeout(hungTimer);
    hungTimer = setTimeout(() => { try { if (!win.isDestroyed()) { crashLog(`Tetingkap ${name}`, 'beku 20 s: dimuat semula'); wc.forcefullyCrashRenderer(); } } catch (x) {} }, 20000);
  });
  win.on('responsive', () => { clearTimeout(hungTimer); crashLog(`Tetingkap ${name}`, 'pulih'); });
  wc.on('did-fail-load', (e, code, desc, u, main) => { if (main) crashLog(`Gagal muat ${name}`, `${code} ${desc}`); });
}
const config = require('./src/config');
const cert = require('./src/cert');
const net = require('./src/net');
const { PC } = require('./src/pc');
const { Claude } = require('./src/claude');
const { Codex } = require('./src/codex');
const { Whisper } = require('./src/whisper');
const { Email } = require('./src/email');
const { OBS } = require('./src/obs');
const { Jobs } = require('./src/jobs');
const { Focus } = require('./src/focus');
const { Hub, VERSION } = require('./src/server');
const ai = require('./src/ai');

/* app MatLex (web): dalam repo = ../app; selepas dibungkus (npm run dist) = resources/matlex-app */
const APP_DIR = app.isPackaged ? path.join(process.resourcesPath, 'matlex-app') : path.join(__dirname, '..', 'app');
const ICON = path.join(__dirname, 'assets', process.platform === 'win32' ? 'icon.ico' : 'icon-192.png');
const TRAY_ICON = path.join(__dirname, 'assets', 'tray-32.png');
const HIDDEN = process.argv.includes('--hidden');

app.setName('MatLex Hub');
app.setPath('userData', path.join(paths.dataDir, 'electron'));
if (process.platform === 'win32') app.setAppUserModelId('my.matlex.hub');

protocol.registerSchemesAsPrivileged([{ scheme: 'matlex', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }]);

let tray = null, panel = null, face = null, hub = null, pc = null, claude = null, codex = null, whisper = null, email = null, obs = null, jobs = null, focus = null, certInfo = null;
let facePeer = null, quitting = false;

function send(win, ch, ...args) { if (win && !win.isDestroyed()) win.webContents.send(ch, ...args); }
function toPanel(ch, ...args) { send(panel, ch, ...args); }

/* ---------- tetingkap ---------- */
function openPanel(tab) {
  if (panel && !panel.isDestroyed()) { panel.show(); panel.focus(); if (tab) send(panel, 'tab', tab); return; }
  panel = new BrowserWindow({
    width: 1100, height: 760, minWidth: 820, minHeight: 600, title: 'MatLex Hub', icon: ICON, backgroundColor: '#070B10', show: !HIDDEN || !!tab,
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload-panel.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  guard(panel, 'panel');
  panel.loadFile(path.join(__dirname, 'ui', 'panel.html'), tab ? { hash: tab } : undefined);
  panel.on('close', e => { if (!quitting) { e.preventDefault(); panel.hide(); } });
  panel.webContents.setWindowOpenHandler(({ url: u }) => { if (/^https?:/.test(u)) shell.openExternal(u); return { action: 'deny' }; });
}

function openFace() {
  if (face && !face.isDestroyed()) { face.show(); face.focus(); return; }
  face = new BrowserWindow({
    width: 460, height: 780, minWidth: 320, minHeight: 420, title: 'MatLex', icon: ICON, backgroundColor: '#05070A', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload-face.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' }
  });
  guard(face, 'muka');
  /* tetingkap muka disorok/diminimumkan: hentikan kamera, mic & animasi (backgroundThrottling:false menyebabkan
     document.hidden kekal false, jadi app tidak tahu ia tidak kelihatan) */
  const vis = on => { if (face && !face.isDestroyed()) { try { face.webContents.setBackgroundThrottling(!on); } catch (e) {} send(face, 'face:visible', on); } };
  face.on('hide', () => vis(false)); face.on('minimize', () => vis(false));
  face.on('show', () => vis(true)); face.on('restore', () => vis(true));
  face.loadURL('matlex://app/index.html');
  face.webContents.setWindowOpenHandler(({ url: u }) => { if (/^https?:/.test(u)) shell.openExternal(u); return { action: 'deny' }; });
  face.on('closed', () => { if (facePeer) { facePeer.close(); facePeer = null; } face = null; });
}
function toggleFace() { if (face && !face.isDestroyed() && face.isVisible()) face.hide(); else openFace(); }

/* teks tray & dialog ikut bahasa panel */
const T = (ms, en) => { try { return config.get().uiLang === 'en' ? en : ms; } catch (e) { return ms; } };
function buildTray() {
  tray = new Tray(nativeImage.createFromPath(TRAY_ICON).resize({ width: 16, height: 16 }));
  tray.setToolTip('MatLex Hub');
  const menu = () => Menu.buildFromTemplate([
    { label: T('Buka panel MatLex Hub', 'Open MatLex Hub panel'), click: () => openPanel() },
    { label: 'Pair phone (QR)', click: () => openPanel('pair') },
    { label: T('Muka MatLex di PC', 'MatLex face on PC'), click: () => openFace() },
    { type: 'separator' },
    { label: `${T('Peranti bersambung', 'Connected devices')}: ${hub ? hub.clients.size : 0}`, enabled: false },
    { label: T('Panggil MatLex (phone dengar)', 'Call MatLex (phone listens)'), click: () => hub && hub.broadcastOrPrimary({ t: 'command', name: 'listen' }) },
    { type: 'separator' },
    { label: T('Keluar', 'Quit'), click: () => { quitting = true; app.quit(); } }
  ]);
  tray.setContextMenu(menu());
  tray.on('click', () => openPanel());
  tray.on('right-click', () => tray.setContextMenu(menu()));
}

/* ---------- splash HUD (5 saat, bunyi boot) ---------- */
async function showSplash(done) {
  let finished = false; const end = () => { if (!finished) { finished = true; done(); } };
  try {
    /* semakan serentak, maks 3 s setiap satu: dulu boleh hampir 1 minit sebelum apa-apa tetingkap muncul */
    const upTo = (p, v) => Promise.race([Promise.resolve(p).catch(() => v), new Promise(r => setTimeout(() => r(v), 3000))]);
    const cfg = config.get();
    const [n, cs, cx] = await Promise.all([upTo(net.summary(cfg), { hotspotOn: false, trusted: false }), upTo(claude.status(), { installed: false }), upTo(codex.status(), { installed: false, loggedIn: false })]);
    const ws = whisper.status();
    const skillCount = require('./src/skills').list().length;
    const lines = [
      ['Secure link', `TLS · PORT ${cfg.port}`],
      ['Network guard', n.hotspotOn ? 'PC HOTSPOT' : n.trusted ? 'TRUSTED WIFI' : 'USB ONLY', n.hotspotOn || n.trusted ? 'ok' : 'warn'],
      ['PC control', pc.supported ? 'ONLINE' : 'UNSUPPORTED', pc.supported ? 'ok' : 'warn'],
      ['ChatGPT (Codex)', cx.installed ? (cx.loggedIn ? 'READY' : 'SIGN IN') : 'NOT FOUND', cx.installed && cx.loggedIn ? 'ok' : 'warn'],
      ['Claude Code', cs.installed ? 'READY' : 'OFF', cs.installed ? 'ok' : 'off'],
      ['Claude skills', `${skillCount} LOADED`, skillCount ? 'ok' : 'off'],
      ['Whisper engine', ws.bin && ws.modelReady ? 'READY' : 'NOT INSTALLED', ws.bin && ws.modelReady ? 'ok' : 'off'],
      ['Memory core', `${(cfg.memory.facts || []).length} RECORDS`],
      ['Stream deck', `${(cfg.deck.pages || []).reduce((a, p) => a + (p.buttons || []).length, 0)} BUTTONS`]
    ];
    const data = encodeURIComponent(JSON.stringify({ version: VERSION, lines, hello: 'MATLEX HUB ONLINE', appBase: require('url').pathToFileURL(APP_DIR).href }));
    const win = new BrowserWindow({
      width: 760, height: 440, frame: false, resizable: false, center: true, alwaysOnTop: true, skipTaskbar: true, show: false,
      backgroundColor: '#02070A', icon: ICON,
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, autoplayPolicy: 'no-user-gesture-required' }
    });
    win.once('ready-to-show', () => win.show());
    win.on('closed', end);
    win.loadFile(path.join(__dirname, 'ui', 'splash.html'), { hash: data });
    setTimeout(() => { if (!win.isDestroyed()) win.close(); end(); }, 9000);
  } catch (e) { end(); }
}

/* ---------- pengesahan di skrin PC (kebenaran "pc") ---------- */
async function confirmOnPc(text) {
  const win = panel && !panel.isDestroyed() ? panel : null;
  const opts = { type: 'question', buttons: [T('Benarkan', 'Allow'), T('Tolak', 'Deny')], defaultId: 1, cancelId: 1, title: 'MatLex Hub', message: T(text, text.replace(/^MatLex \((.+?)\) minta (.+)\. Benarkan\?$/, 'MatLex ($1) asks: $2. Allow?')), noLink: true };
  if (win) { win.show(); win.focus(); }
  /* tamat 30 s: tutup dialog juga (dulu dialog kekal di skrin walaupun sudah ditolak) */
  const ac = new AbortController(); const timer = setTimeout(() => ac.abort(), 30000);
  opts.signal = ac.signal;
  try { const r = await (win ? dialog.showMessageBox(win, opts) : dialog.showMessageBox(opts)); return r.response === 0 && !ac.signal.aborted; }
  catch (e) { return false; }
  finally { clearTimeout(timer); }
}

function notify(title, body) {
  try { if (Notification.isSupported()) new Notification({ title, body, icon: path.join(__dirname, 'assets', 'icon-192.png') }).show(); } catch (e) {}
}

/* ---------- protokol matlex:// untuk muka desktop (origin selamat, localStorage kekal) ---------- */
function registerProtocol() {
  protocol.handle('matlex', req => {
    const u = new URL(req.url);
    let rel = decodeURIComponent(u.pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.normalize(path.join(APP_DIR, rel));
    if (!file.startsWith(APP_DIR + path.sep) && file !== APP_DIR) return new Response('forbidden', { status: 403 });
    return enet.fetch(url.pathToFileURL(file).toString());
  });
  const allow = ['media', 'notifications', 'clipboard-sanitized-write', 'fullscreen', 'speaker-selection'];
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb, details) => {
    const origin = (details && details.requestingUrl) || wc.getURL();
    cb(origin.startsWith('matlex://') && allow.includes(perm));
  });
  session.defaultSession.setPermissionCheckHandler((wc, perm, origin) => String(origin || '').startsWith('matlex://') && allow.includes(perm));
}

/* ---------- mula ---------- */
async function boot() {
  registerProtocol();
  config.setSafeStorage(safeStorage);
  const cfg = config.load();
  /* pindahkan rahsia lama b64 ke DPAPI bila boleh */
  if (safeStorage.isEncryptionAvailable()) for (const k of config.SECRET_KEYS) { const v = cfg.secrets[k]; if (v && v.startsWith('b64:')) config.setSecret(k, config.getSecret(k)); }

  certInfo = await cert.ensure(cfg.name);
  const log = (t, lvl) => hub ? hub.log(t, lvl) : console.log(t);
  pc = new PC(config.get, confirmOnPc);
  claude = new Claude(config.get, log);
  codex = new Codex(config.get, log, claude);
  whisper = new Whisper(config.get, log);
  email = new Email(config.get, config.getSecret, log);
  obs = new OBS(config.get, config.getSecret, log);
  focus = new Focus(config.get);
  jobs = new Jobs(config, async job => {
    const engine = ai.engineOf(job.engine || (config.get().ai || {}).engine);
    const r = await ai.think(`${job.prompt}\n\n${ai.spokenNote(config.get().uiLang, 8)}`, { engine, claude, codex });
    const target = hub.primary();
    if (target) target.send({ t: 'say', text: r.text.slice(0, 1500), emotion: 'happy' });
    else notify('MatLex · ' + job.label, r.text.slice(0, 250));
    hub.log(`Kerja berjadual siap (${ai.NAME[r.via] || r.via}): ${job.prompt.slice(0, 50)}`);
    toPanel('jobs');
    return r.text;
  }, log);

  hub = new Hub({ config, cert: certInfo, pc, claude, codex, whisper, email, obs, jobs, focus, confirmOnPc });
  hub.on('log', e => toPanel('log', e));
  hub.on('clients', list => { toPanel('clients', list); if (tray) tray.setToolTip(`MatLex Hub · ${list.length} ${T('peranti', 'devices')}`); });
  hub.on('memory', () => toPanel('memory'));
  hub.on('jobs', () => toPanel('jobs'));
  hub.on('whisper', () => toPanel('whisper'));
  hub.on('busy', b => toPanel('busy', b));
  pc.on('log', l => hub.log(l, 'warn'));

  /* port gagal (Hub lain, atau julat port dikecualikan Hyper-V/WSL = EACCES): beritahu tanpa dialog menyekat, cuba semula */
  const startHub = async (n = 0) => {
    try { await hub.start(); if (n) hub.log('Pelayan Hub berjaya dimulakan'); }
    catch (e) {
      const why = e.code === 'EADDRINUSE' ? `Port ${cfg.port}/${cfg.apiPort} sedang digunakan (MatLex Hub lain?).`
        : e.code === 'EACCES' ? `Windows menyekat port ${cfg.port}/${cfg.apiPort} (julat port Hyper-V/WSL). Tukar "port" dalam config.json.` : 'Hub gagal bermula: ' + e.message;
      crashLog('Port', why); if (!n) notify('MatLex Hub', why);
      try { hub.stop(); } catch (x) {}
      if (n < 20) setTimeout(() => startHub(n + 1), 30000);
    }
  };
  await startHub();
  pc.start(); jobs.start();

  buildTray();
  const afterSplash = () => { openPanel(); if (cfg.startFace) openFace(); };
  if (HIDDEN) afterSplash(); else showSplash(afterSplash);

  try { globalShortcut.register(cfg.faceHotkey || 'CommandOrControl+Alt+J', toggleFace); } catch (e) {}
  try { globalShortcut.register(cfg.dictationHotkey || 'CommandOrControl+Alt+M', () => hub.broadcastOrPrimary({ t: 'command', name: 'listen' })); } catch (e) {}
}

app.on('second-instance', () => app.whenReady().then(() => { if (hub) openPanel(); }).catch(() => {}));
app.whenReady().then(boot).then(() => setTimeout(autoFixClaude, 5000)).catch(e => {
  /* contoh: pendrive baca-sahaja, sijil gagal dicipta: beritahu dan keluar (jangan hidup tanpa tray/tetingkap) */
  crashLog('Gagal mula', e);
  try { dialog.showErrorBox('MatLex Hub tak dapat dimulakan', String(e && e.message || e) + '\n\nButiran dalam ralat.log di folder data Hub.'); } catch (x) {}
  app.quit();
});
app.on('window-all-closed', e => { /* kekal di tray */ });
app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => { globalShortcut.unregisterAll(); try { hub && hub.stop(); pc && pc.stop(); jobs && jobs.stop(); obs && obs.close(); } catch (e) {} try { require('./src/util').killAll(); } catch (e) {} });
/* tidur / bangun: catat (untuk padankan dengan ranap), lukis semula tetingkap selepas bangun */
app.whenReady().then(() => {
  const { powerMonitor } = require('electron');
  powerMonitor.on('suspend', () => crashLog('Kuasa', 'PC tidur'));
  powerMonitor.on('resume', () => {
    crashLog('Kuasa', 'PC bangun');
    setTimeout(() => { try { net.clearCache && net.clearCache(); } catch (e) {} for (const w of BrowserWindow.getAllWindows()) { try { if (!w.isDestroyed()) w.webContents.invalidate(); } catch (x) {} } }, 8000);
  });
}).catch(() => {});

/* ---------- IPC: muka desktop ---------- */
ipcMain.on('face:open', e => {
  if (!hub) return;
  if (facePeer) facePeer.close();
  const wc = e.sender;
  facePeer = hub.addLocal(s => { if (!wc.isDestroyed()) wc.send('face:link', 'message', s); });
  wc.send('face:link', 'open', '');
});
ipcMain.on('face:send', (e, s) => { if (facePeer && typeof s === 'string') facePeer.receive(s); });

/* ---------- IPC: panel ---------- */
const EDITABLE = ['uiLang', 'name', 'trustedWifi', 'allowHotspot', 'allowUsb', 'permissions', 'shared', 'ai', 'codex', 'gmailUser', 'obsUrl', 'whisper', 'claude', 'focus', 'startFace', 'gpuOff', 'apps', 'faceHotkey', 'dictationHotkey'];
function handle(ch, fn) {
  ipcMain.handle(ch, async (e, ...args) => {
    if (!panel || e.sender !== panel.webContents) throw new Error('bukan panel');
    return fn(...args);
  });
}

handle('status', async () => {
  const cfg = config.get();
  const n = await net.summary(cfg);
  return {
    version: VERSION, name: cfg.name, port: cfg.port, fingerprint: certInfo.fingerprint,
    net: n, clients: hub.clientList(),
    claude: await claude.status(), codex: await codex.status(), ai: config.get().ai, whisper: whisper.status(),
    email: email.configured(), pcSupported: pc.supported, pcReady: pc.ready,
    secrets: Object.fromEntries(config.SECRET_KEYS.map(k => [k, config.hasSecret(k)])),
    autoStart: app.getLoginItemSettings({ path: loginExe(), args: loginArgs() }).openAtLogin,
    dataDir: paths.dataDir, docsDir: paths.docs()
  };
});
handle('config', () => { const c = JSON.parse(JSON.stringify(config.get())); delete c.secrets; delete c.token; delete c.localToken; return c; });
handle('setConfig', patch => {
  const cfg = config.get();
  for (const k of Object.keys(patch || {})) if (EDITABLE.includes(k)) cfg[k] = patch[k];
  config.saveNow();
  if (patch && (patch.shared || patch.claude)) for (const c of hub.clients.values()) hub.welcome(c);
  return true;
});
handle('setSecret', (k, v) => { config.setSecret(k, String(v || '').trim()); return true; });
handle('qr', async () => {
  const cfg = config.get();
  const p = await net.pairUrls(cfg);
  const payload = { v: 1, n: cfg.name, u: p.urls, f: certInfo.fingerprint, k: cfg.token };
  const d = Buffer.from(JSON.stringify(payload)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const text = 'matlex://pair?d=' + d;
  const dataUrl = await QRCode.toDataURL(text, { errorCorrectionLevel: 'M', margin: 2, width: 360, color: { dark: '#05070A', light: '#FFFFFF' } });
  return { dataUrl, urls: p.urls, ssid: p.ssid, trusted: p.trusted, fingerprint: certInfo.fingerprint };
});
handle('rotateToken', () => { config.rotateToken(); for (const c of [...hub.clients.values()]) if (c.via !== 'local') c.close(); hub.log('Token ditukar: semua phone perlu pair semula'); return true; });
handle('regenCert', async () => {
  certInfo = await cert.regenerate(config.get().name);
  /* guna sijil baharu SEKARANG supaya cap jari dalam QR sepadan dengan pelayan (dulu perlu mula semula) */
  try { hub.https.setSecureContext({ key: certInfo.key, cert: certInfo.cert }); hub.cert = certInfo; hub.log('Sijil baru digunakan: pair semula semua phone dengan QR baharu'); }
  catch (e) { hub.log('Sijil baru dijana: mulakan semula hub, kemudian pair semula semua phone'); }
  return certInfo.fingerprint;
});
handle('kick', key => { const c = hub.clients.get(key); if (c) c.close(); return true; });
handle('block', deviceId => { const cfg = config.get(); if (!cfg.blockedDevices.includes(deviceId)) cfg.blockedDevices.push(deviceId); const cl = [...hub.clients.values()].find(c => c.deviceId === deviceId); if (cl) { cfg.devices[deviceId] = cfg.devices[deviceId] || {}; cfg.devices[deviceId].name = cl.name; } config.saveNow(); for (const c of [...hub.clients.values()]) if (c.deviceId === deviceId) c.close(); return true; });
handle('unblock', deviceId => { const cfg = config.get(); cfg.blockedDevices = cfg.blockedDevices.filter(d => d !== deviceId); config.saveNow(); return true; });
handle('logs', () => hub.logs);
handle('say', text => { hub.broadcastOrPrimary({ t: 'say', text: String(text).slice(0, 1000), emotion: 'happy' }); return true; });
handle('command', (name, extra) => { hub.broadcast(Object.assign({ t: 'command', name }, extra || {})); return true; });

handle('deck:get', () => config.get().deck);
handle('deck:save', deck => {
  if (!deck || !Array.isArray(deck.pages)) throw new Error('deck tidak sah');
  const ids = new Set();
  for (const p of deck.pages) for (const b of p.buttons || []) { if (!b.id || ids.has(b.id)) b.id = 'b' + Math.random().toString(36).slice(2, 8); ids.add(b.id); }
  config.get().deck = deck; config.saveNow(); hub.pushDeck(); return true;
});
handle('deck:reset', () => { config.get().deck = require('./src/deck-default').defaultDeck(); config.saveNow(); hub.pushDeck(); return config.get().deck; });
handle('deck:press', id => hub.pressDeck(id, null));
handle('obs:scenes', () => obs.scenes());
handle('pc:test', (cmd, arg) => pc.run(cmd, arg, 'panel'));
handle('pc:apps', () => pc.raw('list_apps', '', 30000));

handle('claude:status', () => claude.status(true));
handle('codex:status', () => codex.status(true));
handle('codex:ask', q => codex.ask({ system: 'You are MatLex, a friendly Malaysian companion robot. Reply briefly in the user\'s language.', prompt: 'Owner: ' + q }));
/* pasang / log masuk Codex dalam tetingkap terminal yang pemilik nampak (log masuk ChatGPT dibuat dalam pelayar; Hub tidak nampak kata laluan) */
function openTerminal(title, command) {
  if (process.platform !== 'win32') throw new Error('Hanya untuk Windows. Jalankan sendiri: ' + command);
  const { spawn } = require('child_process');
  spawn(process.env.ComSpec || 'cmd.exe', ['/c', 'start', '"' + title + '"', 'cmd', '/k', '"' + command + '"'],   // petik: "&&" mesti dijalankan oleh cmd dalam tetingkap baharu
    { detached: true, windowsHide: false, shell: false, windowsVerbatimArguments: true }).unref();
  return true;
}
handle('codex:install', async () => {
  /* Codex CLI dipasang dengan npm: perlukan Node.js LTS (Hub sendiri tidak memerlukannya) */
  if (!(await require('./src/util').which('npm'))) { shell.openExternal('https://nodejs.org/en/download'); throw new Error('Pasang Node.js LTS dahulu (pelayar dibuka), kemudian tutup dan buka semula MatLex Hub dan tekan Pasang ChatGPT sekali lagi.'); }
  return openTerminal('Pasang ChatGPT Codex', 'npm install -g @openai/codex && echo. && echo Siap. Tutup tetingkap ini dan tekan Semak semula di MatLex Hub.');
});
handle('codex:login', () => openTerminal('Log masuk ChatGPT', 'codex login && echo. && echo Siap. Tutup tetingkap ini dan tekan Semak semula di MatLex Hub.'));
handle('claude:login', () => openTerminal('Log masuk Claude', 'claude'));
handle('skills:list', () => require('./src/skills').list(true).map(s => ({ name: s.name, description: s.description, source: s.source })));
handle('claude:ask', q => claude.ask({ system: 'You are MatLex, a friendly Malaysian companion robot. Reply briefly in the user\'s language.', prompt: 'Owner: ' + q }));
/* Claude Code jalankan MCP/hook dengan Node dari laluan TETAP. Versi portable ekstrak ke folder sementara
   yang berubah, jadi salin fail Hub ke folder data (sekali setiap versi) dan daftar laluan itu. */
function claudeRoot() {
  if (!app.isPackaged || !process.env.PORTABLE_EXECUTABLE_DIR) return __dirname;
  const dest = paths.file('runtime'), mark = path.join(dest, '.version');
  try {
    if (!fs.existsSync(mark) || fs.readFileSync(mark, 'utf8') !== VERSION + '|' + app.getAppPath()) {
      fs.rmSync(dest, { recursive: true, force: true });
      fs.cpSync(app.getAppPath(), dest, { recursive: true });
      fs.writeFileSync(mark, VERSION + '|' + app.getAppPath());
    }
    return dest;
  } catch (e) { console.warn('salin runtime:', e.message); return __dirname; }
}
/* portable dipindah (huruf pemacu pendrive berubah): daftar semula laluan Claude Code jika dulu pernah disambung */
function autoFixClaude() {
  if (!app.isPackaged || !process.env.PORTABLE_EXECUTABLE_DIR) return;
  try {
    const f = path.join(require('os').homedir(), '.claude', 'settings.json');
    if (!fs.existsSync(f)) return;
    const raw = fs.readFileSync(f, 'utf8'), root = claudeRoot();
    if (raw.includes('matlex-notify') && !raw.includes(JSON.stringify(path.join(root, 'bin', 'matlex-notify.js')).slice(1, -1))) {
      process.env.MATLEX_HUB_ROOT = root;
      require('./bin/setup-claude').setup({ quiet: true }).then(r => console.log('Claude Code disambung semula:', r.ok)).catch(() => {});
    }
  } catch (e) {}
}
handle('claude:setup', async () => {
  process.env.MATLEX_HUB_ROOT = claudeRoot();
  const { setup } = require('./bin/setup-claude');
  return setup({ quiet: true });
});
handle('email:test', () => email.test());

handle('whisper:status', () => whisper.status());
handle('whisper:install', async () => { await whisper.install(t => toPanel('progress', 'whisper', t)); return whisper.status(); });
handle('whisper:list', () => whisper.list());
handle('whisper:transcribe', async file => { const out = await whisper.transcribeFile(file, t => toPanel('progress', 'whisper', t)); return out; });
handle('whisper:summarise', file => hub.summarise(file));

handle('jobs:list', () => jobs.list());
handle('jobs:add', (when, prompt, engine) => jobs.add({ when, prompt, engine }));
handle('jobs:remove', id => { jobs.remove(id); return true; });
handle('jobs:toggle', (id, on) => { jobs.toggle(id, on); return true; });
handle('jobs:run', id => { jobs.runNow(id); return true; });

handle('memory:get', () => config.get().memory.facts || []);
handle('memory:remove', text => {
  const mem = config.get().memory; const { norm } = require('./src/server');
  mem.facts = (mem.facts || []).filter(f => norm(f.text) !== norm(text));
  mem.tomb = (mem.tomb || []).concat({ t: norm(text), at: Date.now() });
  config.saveNow(); hub.broadcast({ t: 'memory', facts: mem.facts, replace: true }); return true;
});

handle('open', what => {
  const target = what === 'data' ? paths.dataDir : what === 'docs' ? paths.ensure(paths.docs()) : what === 'meetings' ? paths.ensure(paths.docs('Mesyuarat')) : what;
  if (typeof target === 'string' && fs.existsSync(target)) return shell.openPath(target);
  return 'tiada';
});
handle('openUrl', u => { if (/^https:\/\//.test(u) || u === 'ms-settings:privacy-location') shell.openExternal(u); return true; });
handle('copy', t => { clipboard.writeText(String(t)); return true; });
handle('face', () => { openFace(); return true; });
const loginArgs = () => app.isPackaged ? ['--hidden'] : [path.resolve(__dirname), '--hidden'];
/* portable: process.execPath ialah salinan sementara dalam %TEMP% (dipadam bila tutup), jadi guna exe sebenar */
const loginExe = () => process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
handle('autoStart', on => { app.setLoginItemSettings({ openAtLogin: !!on, path: loginExe(), args: loginArgs() }); return app.getLoginItemSettings({ path: loginExe(), args: loginArgs() }).openAtLogin; });
handle('quit', () => { quitting = true; app.quit(); });
