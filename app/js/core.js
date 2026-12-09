/* MatLex · core: namespace, settings, storage, event bus, helpers.
   Semua modul lain bergantung pada fail ini. */
(function () {
  'use strict';
  const L = window.L = window.L || {};
  L.version = (window.MATLEX_BUILD && window.MATLEX_BUILD.version) || '1.0.0';
  L.build = (window.MATLEX_BUILD && window.MATLEX_BUILD.build) || 'dev';

  /* ---------- platform ---------- */
  L.native = window.AndroidBridge || null;          // APK
  L.electron = window.matlexDesktop || null;          // hub PC (desktop face)
  L.platform = L.native ? 'android' : L.electron ? 'desktop' : 'web';
  /* tidak kelihatan: tab/app di latar, ATAU tetingkap muka PC disorok (Electron: document.hidden kekal false) */
  L.desktopHidden = false;
  L.isHidden = () => document.hidden || L.desktopHidden;
  window.MatLexNative = window.MatLexNative || {};     // callbacks dari Java

  /* ---------- storage ---------- */
  L.store = {
    get(k, d) { try { const v = localStorage.getItem('matlex.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) {
      const str = JSON.stringify(v);
      try { localStorage.setItem('matlex.' + k, str); return true; }
      catch (e) {
        /* storan penuh: simpanan gagal senyap (dulu azan berulang setiap 15 s, alarm hilang). Kosongkan ruang & cuba lagi */
        L.store.free();
        try { localStorage.setItem('matlex.' + k, str); return true; } catch (e2) { try { L.diag && L.diag.mark('ralat storan', 'penuh: ' + k); } catch (x) {} return false; }
      }
    },
    free() {
      try {
        const now = new Date(), keep = [`${now.getFullYear()}-${now.getMonth() + 1}`, `${now.getFullYear()}-${now.getMonth() + 2}`];
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const key = localStorage.key(i) || '';
          if (/^matlex\.prayer\./.test(key) && !keep.some(m => key.endsWith(m)) && /\d{4}-\d{1,2}$/.test(key)) localStorage.removeItem(key);   // waktu solat bulan lama
        }
        const h = localStorage.getItem('matlex.diag.hist');   // log diagnostik: simpan separuh terbaru
        if (h && h.length > 200000) { const a = JSON.parse(h); localStorage.setItem('matlex.diag.hist', JSON.stringify(a.slice(-Math.floor(a.length / 3)))); }
      } catch (e) {}
    },
    del(k) { try { localStorage.removeItem('matlex.' + k); } catch (e) {} }
  };

  /* ---------- settings ---------- */
  const rid = () => Math.random().toString(36).slice(2, 10);
  L.DEFAULTS = {
    setupDone: false,
    userName: '', botName: 'MatLex', personality: 'campur',
    look: 'matlex',                        // matlex (mata logo) | minimal | hud | pixel
    lookByTime: false,                     // HUD siang, mata MatLex malam
    eyeColor: '',                          // kosong = warna asal gaya
    lang: 'ms-MY',
    voiceEngine: 'google',                 // google = enjin TTS Android | matlex = suara offline (dimuat turun dalam app)
    aiEngine: 'chatgpt',                   // chatgpt (Codex di Hub PC) | claude (Claude Code di Hub PC); "guna Claude" untuk satu soalan
    audioRoute: 'auto',                    // earbud Bluetooth: auto = mic + suara di earbud bila bersambung | off
    earbudTap: true,                       // tap earbud = panggil / hentikan MatLex
    meetRefine: true, meetLang: 'auto',
    micMode: 'wake',                       // wake | ptt | open
    wakeEngine: 'auto',                    // auto = offline (sherpa-onnx) jika ada dalam APK | google
    wakeSens: 'mid', wakeExtra: '', wakeCal: null,   // kepekaan & sebutan pemilik (dari "Ajar sebutan")
    followUp: true, speakTyped: true, rate: 1.0, pitch: 1.05, voiceURI: '',
    camera: false, gestures: false, mirror: false,   // kamera latar MATI secara lalai: kamera WebView boleh ranapkan app (lihat camera.js)
    city: 'Kuala Lumpur', lat: null, lon: null, cityLabel: '',
    prayerZone: '', prayerZoneManual: false, prayerBefore: 10, azan: true,
    prayerCard: false,                     // kad waktu solat di skrin jam: false = sorok (papar bila diminta, 30 s)
    idleSec: 45, nightSleep: true, oledShift: true, dimIdle: true,
    brief: true,
    hub: { urls: [], fingerprint: '', token: '', name: '' },
    deviceId: 'ph-' + rid(), deviceName: 'Phone MatLex'
  };
  const saved = L.store.get('settings', {});
  L.S = Object.assign({}, L.DEFAULTS, saved);
  /* v2: kamera latar dimatikan sekali untuk semua pemasangan lama (punca utama "tutup senyap"); pemilik boleh hidupkan semula */
  if (!L.S.camSafeV2) { L.S.camSafeV2 = true; if (saved.camera || saved.gestures) L.S.camNotice = true; L.S.camera = false; L.S.gestures = false; L.store.set('settings', L.S); }
  L.S.hub = Object.assign({}, L.DEFAULTS.hub, saved.hub || {});
  L.save = () => L.store.set('settings', L.S);
  if (!saved.deviceId) L.save();

  /* ---------- event bus ---------- */
  const handlers = {};
  L.on = (ev, fn) => { (handlers[ev] = handlers[ev] || []).push(fn); };
  L.off = (ev, fn) => { if (handlers[ev]) handlers[ev] = handlers[ev].filter(f => f !== fn); };
  L.emit = (ev, ...a) => { (handlers[ev] || []).forEach(fn => { try { fn(...a); } catch (e) { console.error(ev, e); } }); };

  /* ---------- helpers ---------- */
  L.$ = id => document.getElementById(id);
  L.sleep = ms => new Promise(r => setTimeout(r, ms));
  L.rid = rid;
  L.clamp = (v, a, b) => Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : a;   // NaN → had bawah (NaN melekat dalam animasi)
  L.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  L.normalize = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  L.lev = (a, b) => {
    const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i]);
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  };
  L.tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kuala_Lumpur'; } catch (e) { return 'Asia/Kuala_Lumpur'; } };
  L.fmtTime = (d) => d.toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit', hour12: false });
  L.fmtTime12 = (d) => {
    const h = d.getHours(), m = d.getMinutes();
    const p = L.S && L.S.uiLang === 'en' ? (h < 12 ? 'am' : 'pm') : h < 12 ? 'pagi' : h < 14 ? 'tengah hari' : h < 19 ? 'petang' : 'malam';
    return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${p}`;
  };
  L.fmtDate = (d) => d.toLocaleDateString(L.S && L.S.uiLang === 'en' ? 'en-MY' : 'ms-MY', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  L.fmtDur = (ms) => {
    const m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60), r = m % 60;
    return h ? `${h} ${L.S && L.S.uiLang === 'en' ? 'h' : 'j'} ${r} min` : `${r} min`;
  };
  L.b64FromBytes = (u8) => { let s = ''; const CH = 0x8000; for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH)); return btoa(s); };
  /* Penukar kadar mic ke 16 kHz dengan penapis low-pass (FIR windowed-sinc, potong 7 kHz). Untuk ujian suara dan rakaman mesyuarat.
     Tanpa penapis, bunyi desir berlipat masuk ke suara dan transkrip jadi salah. */
  L.Down16k = class Down16k {
    constructor(rate) {
      this.ratio = rate / 16000; this.acc = 0;
      const N = this.N = Math.max(15, Math.round(this.ratio * 12) | 1), fc = 7000 / rate, m = (N - 1) / 2; this.h = new Float32Array(N); let s = 0;
      for (let i = 0; i < N; i++) { const x = i - m, w = 0.42 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)) + 0.08 * Math.cos(4 * Math.PI * i / (N - 1)); const v = (x === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * x) / (Math.PI * x)) * w; this.h[i] = v; s += v; }
      for (let i = 0; i < N; i++) this.h[i] /= s;
      this.r = new Float32Array(N); this.p = 0;
    }
    push(x, out) {
      const r = this.r, N = this.N; r[this.p] = x; this.p = (this.p + 1) % N; this.acc += 1;
      if (this.acc >= this.ratio) { this.acc -= this.ratio; let y = 0, k = this.p; for (let i = 0; i < N; i++) { y += this.h[i] * r[k]; k = k + 1 === N ? 0 : k + 1; } y = Math.max(-1, Math.min(1, y)); out.push(y < 0 ? y * 0x8000 : y * 0x7FFF); }
    }
  };
  L.bytesFromB64 = (b64) => { const s = atob(b64); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  L.online = () => navigator.onLine !== false;

  /* ---------- usage meter ---------- */
  /* tarikh TEMPATAN (YYYY-MM-DD). toISOString() ialah UTC: di Malaysia hari "bertukar" pukul 8 pagi */
  L.localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  L.usage = (kind, n = 1) => {
    const today = L.localDay();
    let u = L.store.get('usage', null);
    if (!u || u.date !== today) u = { date: today, chatgpt: 0, claude: 0, search: 0 };
    u[kind] = (u[kind] || 0) + n;
    L.store.set('usage', u);
    L.emit('usage', u);
  };
  L.usageToday = () => {
    const u = L.store.get('usage', null), today = L.localDay();
    return (u && u.date === today) ? u : { date: today, chatgpt: 0, claude: 0, search: 0 };
  };

  /* ---------- native callbacks plumbing ---------- */
  const pending = {};
  L.nativeCall = (method, args, timeoutMs = 30000) => new Promise((resolve, reject) => {
    if (!L.native || typeof L.native[method] !== 'function') return reject(new Error('native-missing'));
    const id = rid();
    pending[id] = { resolve, reject };
    setTimeout(() => { if (pending[id]) { delete pending[id]; reject(new Error('timeout')); } }, timeoutMs);
    try { L.native[method](id, ...args); } catch (e) { delete pending[id]; reject(e); }
  });
  window.MatLexNative.onResult = (id, ok, payload) => {
    const p = pending[id]; if (!p) return; delete pending[id];
    let v = payload; try { v = JSON.parse(payload); } catch (e) {}
    ok ? p.resolve(v) : p.reject(new Error(typeof v === 'string' ? v : (v && v.error) || 'error'));
  };

  /* ---------- network: fetch, with native fallback for CORS ---------- */
  L.http = async (url, opts = {}) => {
    const method = opts.method || 'GET';
    const headers = opts.headers || {};
    const body = opts.body == null ? '' : (typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body));
    /* log masa setiap panggilan rangkaian (tanpa query string: kunci API tidak direkod) */
    const t0 = Date.now(), what = method + ' ' + String(url).split('?')[0].replace(/^https?:\/\//, '').slice(0, 90);
    const note = (st) => { try { L.diag && L.diag.mark('http', `${what} → ${st} · ${((Date.now() - t0) / 1000).toFixed(1)} s`); } catch (e) {} };
    if (opts.native && L.native && L.native.http) {
      try {
        const r = await L.nativeCall('http', [method, url, JSON.stringify(headers), body], opts.timeout || 60000);
        note(r.status);
        return { ok: r.status >= 200 && r.status < 300, status: r.status, text: async () => r.body, json: async () => JSON.parse(r.body) };
      } catch (e) { note('gagal ' + e.message); throw e; }
    }
    const ctl = new AbortController();
    const to = setTimeout(() => ctl.abort(), opts.timeout || 60000);
    try {
      const res = await fetch(url, { method, headers, body: method === 'GET' ? undefined : body, signal: ctl.signal });
      note(res.status);
      return res;
    } catch (e) { note('gagal ' + (e.name === 'AbortError' ? 'had masa' : e.message)); throw e; }
    finally { clearTimeout(to); }
  };
})();
