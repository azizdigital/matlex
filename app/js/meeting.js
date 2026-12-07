/* MatLex · rakam mesyuarat; transkrip oleh Whisper di Hub PC.
   - Audio 16 kHz disimpan terus dalam fail phone (APK) sepanjang mesyuarat, jadi tiada yang hilang walaupun PC terputus.
   - Bila PC bersambung semasa mula: audio juga dihantar terus ke Hub (transkrip semasa).
   - Selepas tamat / bila PC bersambung semula: rakaman dihantar ke Hub (transkrip + minit mesyuarat),
     dan fail audio dalam phone dipadam hanya selepas Hub sahkan ia selamat dan lengkap. */
(function () {
  'use strict';
  const L = window.L;
  const RATE = 16000, LIVE_SEC = 30, UP_CHUNK = 160000, UP_WINDOW = 6;
  const N = () => L.native;
  const hasFile = () => !!(N() && N().meetOpen);

  let stream = null, ctx = null, node = null, src = null, buf = [], cur = null, sendTimer = 0;
  let memChunks = [];                // web / desktop sahaja (tiada fail native)
  let uploading = null;

  /* ---------- simpanan senarai mesyuarat ---------- */
  const load = () => L.store.get('meetings2', []);
  /* simpan 40 terbaharu, tetapi JANGAN buang yang audionya belum selamat di PC (fail akan jadi yatim) */
  const save = list => { const keep = list.filter(m => m.status !== 'saved'), done = list.filter(m => m.status === 'saved'); L.store.set('meetings2', list.filter(m => m.status !== 'saved' || done.slice(-Math.max(0, 40 - keep.length)).includes(m))); };
  const get = id => load().find(m => m.id === id);
  function put(m) { const list = load(); const i = list.findIndex(x => x.id === m.id); if (i >= 0) list[i] = m; else list.push(m); save(list); L.emit('meetings', list); return m; }
  const hms = s => `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(Math.floor(s) % 60).padStart(2, '0')}`;
  function addSegs(m, segs) {
    const add = (segs || []).filter(s => s && s.text).map(s => ({ start: +s.start || 0, end: +s.end || 0, time: s.time || hms(+s.start || 0), text: String(s.text).trim() }));
    m.segments = (m.segments || []).concat(add).sort((a, b) => a.start - b.start);
    return add;
  }

  /* ---------- rakaman ---------- */
  function flush() {
    if (!buf.length || !cur) return;
    const pcm = new Int16Array(buf); buf = [];
    const bytes = new Uint8Array(pcm.buffer), b64 = L.b64FromBytes(bytes);
    if (hasFile()) { if (N().meetAppend(cur.id, b64) === false && !cur.diskWarned) { cur.diskWarned = true; L.ui.toast(L.t('Storan phone penuh: rakaman mesyuarat mungkin tidak lengkap'), 8000); L.diag && L.diag.mark('mesyuarat: gagal tulis audio'); } } else memChunks.push(bytes);
    cur.bytes = (cur.bytes || 0) + bytes.length;
    /* transkrip semasa di Hub jika sambungan masih utuh; jika terputus, audio tetap dalam fail dan dihantar kemudian */
    if (cur.mode === 'hub' && cur.hubOk && L.link.connected) L.link.send({ t: 'rec', op: 'chunk', id: cur.id, seq: cur.seq++, data: b64 });
    else if (cur.mode === 'hub' && cur.hubOk) cur.hubOk = false;
  }

  /* APK: servis latar depan supaya mic terus merakam bila skrin dipadam */
  const fg = on => { try { N() && N().meetForeground && N().meetForeground(on); } catch (e) {} };
  /* skrin/app ditukar semasa merakam: catat dalam log (untuk siasat jika ada bahagian senyap) */
  document.addEventListener('visibilitychange', () => { if (stream) L.diag && L.diag.mark('mesyuarat: app ' + (document.hidden ? 'ke latar' : 'kembali ke depan')); });
  const M = L.meeting = {
    active: () => !!stream,
    startedAt: () => cur ? cur.startedAt : 0,
    current: () => cur,
    segments: () => cur ? ((get(cur.id) || {}).segments || []) : [],
    list: () => load().slice().reverse(),
    get,
    async start(title) {
      if (stream) return { ok: true };
      if (!(await L.ui.confirm(L.t('Mula rakam mesyuarat? Pastikan semua peserta tahu mesyuarat ini dirakam.'), false))) return { ok: false, error: L.t('Dibatalkan') };
      L.app.pauseListening('meeting');
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); }
      catch (e) { L.app.resumeListening('meeting'); return { ok: false, error: L.t('Mikrofon tidak dibenarkan') }; }
      const id = 'm-' + Date.now();
      const mode = L.link.connected && L.link.hubWhisper !== false ? 'hub' : 'record';
      cur = { id, title: title || L.t('Mesyuarat'), startedAt: Date.now(), mode, hubOk: mode === 'hub', seq: 0, bytes: 0, segments: [], status: 'recording', native: hasFile() };
      put(Object.assign({}, cur));
      if (hasFile()) N().meetOpen(id);
      memChunks = []; buf = [];
      if (mode === 'hub') L.link.send({ t: 'rec', op: 'start', id, title: cur.title, device: L.S.deviceName });
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      src = ctx.createMediaStreamSource(stream);
      const down = new L.Down16k(ctx.sampleRate);   // penapis low-pass 16 kHz (tanpanya bunyi desir masuk transkrip)
      node = ctx.createScriptProcessor(4096, 1, 1);
      node.onaudioprocess = (ev) => {
        const ch = ev.inputBuffer.getChannelData(0);
        for (let i = 0; i < ch.length; i++) down.push(ch[i], buf);
      };
      src.connect(node); node.connect(ctx.destination);
      sendTimer = setInterval(flush, 5000);
      fg(true);
      L.emit('meeting', 'start');
      const msg = mode === 'hub' ? 'Rakaman bermula; transkrip di PC.' : 'Rakaman bermula; audio disimpan dalam phone. Transkrip dibuat bila PC bersambung.';
      return { ok: true, message: L.t(msg) };
    },
    async stop() {
      if (!stream) return { ok: true };
      flush(); clearInterval(sendTimer);
      try { node.disconnect(); src.disconnect(); ctx.close(); } catch (e) {}
      stream.getTracks().forEach(t => t.stop()); stream = null; fg(false);
      if (L.native && L.native.audioRouteRefresh) try { L.native.audioRouteRefresh(); } catch (e) {}
      const m = Object.assign(get(cur.id) || {}, { endedAt: Date.now(), seconds: Math.round((cur.bytes || 0) / 2 / RATE), mode: cur.mode, hubOk: cur.hubOk, native: cur.native });
      if (!hasFile() && memChunks.length) {                   // web/desktop: simpan dalam IndexedDB
        const total = memChunks.reduce((n, b) => n + b.length, 0), all = new Uint8Array(total); let o = 0;
        memChunks.forEach(b => { all.set(b, o); o += b.length; }); memChunks = [];
        try { await L.sound.saveFile(m.id, new Blob([all])); } catch (e) { L.diag && L.diag.mark('mesyuarat: gagal simpan', e.message); L.ui.toast(L.t('Gagal simpan rakaman dalam pelayar')); }   // jangan biar jeda 'meeting' tersangkut
      }
      cur = null;
      if (m.mode === 'hub' && m.hubOk && L.link.connected) {
        m.status = 'hub'; put(m);
        L.link.send({ t: 'rec', op: 'stop', id: m.id });   // Hub siapkan transkrip & balas recSaved
      } else {
        m.status = 'ready'; put(m);
        M.uploadPending();
      }
      L.emit('meeting', 'stop'); L.app.resumeListening('meeting');
      return { ok: true, minutes: Math.round((m.seconds || 0) / 60) };
    },

    /* hantar rakaman yang belum selamat di PC */
    async uploadPending() {
      if (uploading || !L.link.connected) return;
      const now = Date.now();
      const m = load().find(x => (['ready', 'error'].includes(x.status) || (x.status === 'hub' && !x.hubOk)) && !x.failed && (x.nextTry || 0) <= now);
      if (!m) return;
      uploading = m.id;
      let ok = false;
      try { await upload(m); ok = true; }
      catch (e) {
        /* cuba semula dengan jeda makin panjang (1.5 s → 30 s → 5 min); fail audio rosak (read) berhenti selepas 3 kali */
        const x = get(m.id);
        if (x) {
          const why = String(e.message || e);
          x.tries = (x.tries || 0) + 1; x.status = 'ready'; x.error = why;
          if (why === 'read' && x.tries >= 3) { x.status = 'error'; x.failed = true; }
          x.nextTry = Date.now() + [1500, 30000, 300000][Math.min(x.tries - 1, 2)];
          put(x);
          if (!x.failed) setTimeout(() => M.uploadPending(), x.nextTry - Date.now() + 100);
        }
      }
      finally { uploading = null; }
      if (ok) setTimeout(() => M.uploadPending(), 1500);
    },
    /* butang "Hantar ke PC": kosongkan kiraan cuba semula */
    retry(id) {
      const x = get(id);
      if (x) { x.failed = false; x.tries = 0; x.nextTry = 0; if (x.status === 'error') x.status = 'ready'; put(x); }
      M.uploadPending();
    },
    async remove(id) {
      if (hasFile()) N().meetDelete(id); else L.sound.delFile && L.sound.delFile(id);
      save(load().filter(m => m.id !== id)); L.emit('meetings', load());
    },
    text(id) { const m = get(id); return m ? (m.segments || []).map(s => `[${s.time}] ${s.text}`).join('\n') : ''; }
  };

  /* muat naik ke Hub dengan pengakuan (supaya tidak melimpah dan tidak hilang jika terputus) */
  function upload(m) {
    return new Promise(async (resolve, reject) => {
      let bytes = null, total = 0;
      if (m.native && hasFile()) total = N().meetSize(m.id);
      else { const blob = await L.sound.getFile(m.id); if (blob) { bytes = new Uint8Array(await blob.arrayBuffer()); total = bytes.length; } }
      if (!total || total < 0) { m.status = 'saved'; m.note = 'no-audio'; put(m); return resolve(); }
      m.status = 'uploading'; m.progress = 0; put(m);
      const n = Math.ceil(total / UP_CHUNK); let next = 0, acked = -1, done = false;
      const off = () => { L.off('hub:recAck', onAck); L.off('hub:recSaved', onSaved); L.off('link', onLink); clearTimeout(timer); };
      let timer = 0, stopSent = false;
      /* selepas semua audio diterima, Hub mungkin transkrip keseluruhan (lama): tunggu sehingga 30 minit */
      const waitSaved = () => { clearTimeout(timer); timer = setTimeout(() => { if (!done) { off(); reject(new Error('timeout')); } }, 30 * 60000); };
      const arm = () => { if (stopSent) return; clearTimeout(timer); timer = setTimeout(() => { if (!done) { off(); reject(new Error('timeout')); } }, 120000); };
      const sendMore = () => {
        while (next < n && next - acked <= UP_WINDOW) {
          const o = next * UP_CHUNK, len = Math.min(UP_CHUNK, total - o);
          const data = bytes ? L.b64FromBytes(bytes.subarray(o, o + len)) : N().meetRead(m.id, o, len);
          if (data == null) { off(); return reject(new Error('read')); }
          if (!L.link.send({ t: 'rec', op: 'chunk', id: m.id, seq: next, data })) { off(); return reject(new Error('link')); }
          next++;
        }
        if (acked >= n - 1 && !stopSent) stopSent = true, waitSaved(), L.link.send({ t: 'rec', op: 'stop', id: m.id, segments: null, seconds: m.seconds || Math.round(total / 2 / RATE), title: m.title, startedAt: m.startedAt });
      };
      const onAck = (msg) => {
        if (msg.id !== m.id) return;
        acked = Math.max(acked, msg.seq); arm();
        const x = get(m.id); if (x) { x.progress = Math.round((acked + 1) * 100 / n); put(x); }
        sendMore();
      };
      const onSaved = (msg) => {
        if (msg.id !== m.id) return;
        done = true; off();
        /* padam audio phone hanya jika PC simpan rakaman penuh (complete + tempoh sepadan) */
        const secs = m.seconds || Math.round(total / 2 / RATE);
        if (msg.complete === false || (msg.seconds != null && msg.seconds < secs - 2)) { reject(new Error('incomplete')); return; }
        const x = get(m.id) || m;
        /* phone tiada Whisper: transkrip Hub (penuh) menggantikan segmen separa semasa rakaman */
        if (Array.isArray(msg.segments) && msg.segments.length) { x.segments = []; addSegs(x, msg.segments); }
        x.status = 'saved'; x.progress = null; x.pcFile = msg.file || ''; x.minutes = !!msg.minutes; x.tries = 0; x.error = ''; put(x);
        if (hasFile() && x.native) N().meetDelete(x.id); else L.sound.delFile && L.sound.delFile(x.id);   // padam selepas selamat di PC
        L.ui.toast(L.t('Mesyuarat disimpan di PC ✓'));
        L.emit('transcript', x.segments || [], []);
        resolve();
      };
      const onLink = (on) => { if (!on && !done) { off(); reject(new Error('link')); } };
      L.on('hub:recAck', onAck); L.on('hub:recSaved', onSaved); L.on('link', onLink);
      L.link.send({ t: 'rec', op: 'abort', id: m.id });          // buang rakaman separuh (jika ada) di PC
      L.link.send({ t: 'rec', op: 'start', id: m.id, title: m.title, device: L.S.deviceName, upload: true, startedAt: m.startedAt });
      arm(); sendMore();
    });
  }

  L.on('hub:transcript', (msg) => {
    if (!Array.isArray(msg.segments)) return;
    const m = get(msg.id); if (!m) return;
    const add = addSegs(m, msg.segments); put(m);
    L.emit('transcript', m.segments, add);
  });
  L.on('hub:recSaved', (msg) => {           // mod Hub biasa (bukan muat naik): Hub dah simpan
    const m = get(msg.id); if (!m || m.status !== 'hub') return;
    /* jangan padam audio phone jika Hub terlepas sebahagian (jurang / lebih pendek): hantar rakaman penuh */
    const short = msg.seconds != null && m.seconds && msg.seconds < m.seconds - 2;
    if (msg.complete === false || short) { m.status = 'ready'; m.hubOk = false; put(m); L.diag && L.diag.mark('mesyuarat: Hub tak lengkap, hantar semula', `${msg.seconds} / ${m.seconds} s`); setTimeout(() => M.uploadPending(), 1500); return; }
    m.status = 'saved'; m.pcFile = msg.file || ''; m.minutes = !!msg.minutes; put(m);
    if (hasFile() && m.native) N().meetDelete(m.id);
  });
  L.on('link', (on) => {
    /* sambungan Hub terputus semasa merakam: potongan yang dihantar mungkin hilang, jadi rakaman penuh akan dihantar semula nanti */
    if (!on && cur && cur.mode === 'hub' && cur.hubOk) { cur.hubOk = false; L.diag && L.diag.mark('mesyuarat: Hub terputus, audio terus disimpan dalam phone'); }
    if (on) setTimeout(() => M.uploadPending(), 2500);
  });

  /* mesyuarat yang terhenti di tengah (app ditutup) */
  load().filter(m => m.status === 'recording' || m.status === 'refining' || m.status === 'uploading').forEach(m => { m.status = 'ready'; m.progress = null; put(m); });
  /* mod Hub tanpa pengesahan (Hub ditutup/ranap selepas mesyuarat): hantar semula rakaman penuh */
  load().filter(m => m.status === 'hub' && Date.now() - (m.endedAt || 0) > 10 * 60000).forEach(m => { m.status = 'ready'; m.hubOk = false; put(m); });
  setInterval(() => { load().filter(m => m.status === 'hub' && Date.now() - (m.endedAt || 0) > 30 * 60000).forEach(m => { m.status = 'ready'; m.hubOk = false; put(m); M.uploadPending(); }); }, 5 * 60000);
})();
