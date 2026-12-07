/* MatLex · Ujian suara & bunyi (Settings): speaker/earbud, rakam + main balik, apa Google dengar, ajar sebutan wake word.
   Tujuan: tahu sama ada masalah pada mic, bunyi, atau AI. Semua keputusan juga masuk log diagnostik. */
(function () {
  'use strict';
  const L = window.L;
  const D = (e, d) => L.diag && L.diag.mark(e, d);
  const T = (s) => (L.t ? L.t(s) : s);
  const REC_SEC = 5;
  let last = null;      // rakaman terakhir: { pcm16k: Int16Array, raw: Float32Array, rate, info, stats }
  let running = false;

  const out = () => document.getElementById('atOut');
  const bar = () => document.getElementById('atMeter');
  function show(html) { const o = out(); if (o) { o.hidden = false; o.innerHTML = html; } }
  function meter(v) { const b = bar(); if (!b) return; b.hidden = false; b.firstElementChild.style.width = Math.min(100, Math.round(v * 100)) + '%'; }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const db = (x) => x > 0 ? Math.round(20 * Math.log10(x)) : -99;

  function route() {
    const e = (L.earbud && L.earbud.info) || {};
    if (!L.native) return T('Peranti ini (penyemak imbas)');
    if (e.active) return T('Earbud') + ' (' + (e.name || 'Bluetooth') + ')';
    if (e.earbud) return T('Earbud bersambung tapi tidak aktif') + ' (' + (e.state || '') + ')';
    return T('Speaker phone');
  }

  /* ---------- 1. speaker / earbud ---------- */
  async function speaker() {
    const where = route();
    show(`<b>${T('Bunyi sepatutnya keluar di')}:</b> ${esc(where)}<br>${T('Dengar: bunyi "ding", kemudian MatLex bercakap.')}`);
    D('ujian bunyi', where);
    try { L.sound.chirp('wake'); } catch (e) {}
    await L.sleep(600);
    const line = L.S.uiLang === 'en' ? `Sound test. This is ${L.S.botName || 'MatLex'}. If you can hear my voice clearly, the speaker works.` : `Ujian bunyi. Ini ${L.S.botName || 'MatLex'}. Kalau awak dengar suara saya dengan jelas, bunyi berfungsi.`;
    try { await L.tts.speak(line); } catch (e) {}
    show(`<b>${T('Bunyi sepatutnya keluar di')}:</b> ${esc(where)}<br>${T('Dengar suara MatLex di tempat itu? Jika tidak, bunyi tersalah laluan: hantar log kepada pembangun (chat Claude Code).')}`);
  }

  /* ---------- 2. rakam + main balik ---------- */
  async function record() {
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); }
    catch (e) { show(`<b>${T('Mikrofon tidak dapat dibuka')}</b>: ${esc(e.name || e.message)}. ${T('Semak kebenaran mikrofon untuk MatLex.')}`); D('ujian mic: gagal buka', e.name || e.message); return null; }
    const tr = stream.getAudioTracks()[0], st = tr && tr.getSettings ? tr.getSettings() : {};
    const ac = L.sound.unlock(); try { if (ac.state === 'suspended') await ac.resume(); } catch (e) {}
    const src = ac.createMediaStreamSource(stream), sp = ac.createScriptProcessor(4096, 1, 1);
    const chunks = [], down = new L.Down16k(ac.sampleRate), pcm = [];
    let peak = 0, clip = 0, n = 0, t0 = Date.now();
    const frames = [];   // rms setiap blok, untuk anggar bunyi latar vs suara
    sp.onaudioprocess = (ev) => {
      const ch = ev.inputBuffer.getChannelData(0); chunks.push(new Float32Array(ch));
      let sq = 0; for (let i = 0; i < ch.length; i++) { const a = Math.abs(ch[i]); if (a > peak) peak = a; if (a > 0.98) clip++; sq += ch[i] * ch[i]; down.push(ch[i], pcm); }
      n += ch.length; const rms = Math.sqrt(sq / ch.length); frames.push(rms); meter(Math.min(1, rms * 8));
    };
    src.connect(sp); sp.connect(ac.destination);
    const tick = setInterval(() => { const left = Math.max(0, REC_SEC - Math.floor((Date.now() - t0) / 1000)); const o = document.getElementById('atCount'); if (o) o.textContent = left; }, 250);
    show(`<b>${T('Bercakap sekarang')}</b> (<span id="atCount">${REC_SEC}</span> s): ${T('sebut ayat biasa, contohnya "MatLex, apa cuaca hari ini?"')}<br>${T('Mic')}: ${esc(tr ? tr.label : '?')}`);
    await L.sleep(REC_SEC * 1000);
    clearInterval(tick);
    try { src.disconnect(); sp.disconnect(); } catch (e) {}
    meter(0);
    const raw = new Float32Array(n); let o = 0; chunks.forEach(c => { raw.set(c, o); o += c.length; });
    const sorted = frames.slice().sort((a, b) => a - b);
    const noise = sorted[Math.floor(sorted.length * 0.15)] || 0, speech = sorted[Math.floor(sorted.length * 0.9)] || 0;
    const stats = { peakDb: db(peak), speechDb: db(speech), noiseDb: db(noise), snr: db(speech) - db(noise), clipPct: n ? Math.round(clip / n * 1000) / 10 : 0 };
    const info = { label: tr ? tr.label : '', rate: ac.sampleRate, micRate: st.sampleRate || '', aec: st.echoCancellation, ns: st.noiseSuppression, agc: st.autoGainControl, route: route() };
    last = { pcm16k: new Int16Array(pcm), raw, rate: ac.sampleRate, info, stats, stream };
    D('ujian mic', `${info.label} · ${info.rate} Hz · suara ${stats.speechDb} dB · latar ${stats.noiseDb} dB · SNR ${stats.snr} dB · puncak ${stats.peakDb} dB · klip ${stats.clipPct}% · ${info.route}`);
    return last;
  }
  function verdict(s) {
    if (s.speechDb <= -55) return T('Tiada suara masuk langsung: mic mungkin salah (contoh earbud tak aktif) atau disekat.');
    if (s.speechDb < -38) return T('Suara terlalu perlahan: dekatkan mic / cakap lebih kuat.');
    if (s.clipPct > 1) return T('Suara terlalu kuat sampai pecah: jauhkan sedikit.');
    if (s.snr < 10) return T('Bunyi latar hampir sama kuat dengan suara: tempat bising atau mic kurang jelas.');
    return T('Mic OK: suara jelas dan cukup kuat.');
  }
  async function playback() {
    if (running) return; running = true;
    try {
      const r = await record(); if (!r) return;
      const s = r.stats;
      show(`<b>${esc(verdict(s))}</b><br>${T('Suara')} ${s.speechDb} dB · ${T('latar')} ${s.noiseDb} dB · SNR ${s.snr} dB · ${T('pecah')} ${s.clipPct}%<br>${T('Mic')}: ${esc(r.info.label)} · ${r.info.rate} Hz · ${T('bunyi keluar')}: ${esc(r.info.route)}<br><i>${T('Sekarang main balik versi 16 kHz (apa yang dihantar ke PC untuk transkrip)…')}</i>`);
      /* main versi 16 kHz (apa yang dihantar untuk transkrip); stream mic masih terbuka supaya bunyi ikut laluan yang sama */
      const ac = L.sound.unlock(), b = ac.createBuffer(1, r.pcm16k.length, 16000), f = b.getChannelData(0);
      for (let i = 0; i < f.length; i++) f[i] = r.pcm16k[i] / 32768;
      const node = ac.createBufferSource(); node.buffer = b; node.connect(ac.destination); node.start();
      await L.sleep(b.duration * 1000 + 300);
      show(`<b>${esc(verdict(s))}</b><br>${T('Suara')} ${s.speechDb} dB · ${T('latar')} ${s.noiseDb} dB · SNR ${s.snr} dB · ${T('pecah')} ${s.clipPct}%<br>${T('Mic')}: ${esc(r.info.label)} · ${r.info.rate} Hz · ${T('bunyi keluar')}: ${esc(r.info.route)}<br>${T('Rakaman tadi jelas? Kalau pelik/berdesir, masalah pada mic. Kalau jelas, tekan "Uji Google dengar".')}`);
    } finally { if (last && last.stream) { last.stream.getTracks().forEach(t => t.stop()); last.stream = null; } running = false; if (L.native && L.native.audioRouteRefresh) try { L.native.audioRouteRefresh(); } catch (e) {} }
  }

  /* ---------- 3. Google dengar (pengecaman suara mod biasa / wake word) ---------- */
  function google() {
    if (!L.stt || !L.stt.available) { show(T('Pengecaman suara Google tiada pada peranti ini.')); return; }
    show(`<b>${T('Bercakap sekarang')}</b>: ${T(`sebut "${L.S.botName || 'MatLex'}, pukul berapa sekarang?"`)}<br>${T('Mic')}: ${esc(route())}`);
    let got = '';
    L.stt.start({
      lang: L.S.lang, purpose: 'command',
      onPartial: (t) => { got = t; show(`<b>${T('Google dengar')}:</b> ${esc(t)}…`); },
      onError: (e) => { D('ujian google: ralat', e); if (e !== 'no-speech') show(`<b>${T('Ralat')}:</b> ${esc(e)}`); },
      onEnd: (t) => {
        t = t || got; D('ujian google', t || '(tiada)');
        const wake = t && L.wake && L.wake.find(t) >= 0;
        show(t ? `<b>${T('Google dengar')}:</b> "${esc(t)}"<br>${wake ? T(`Nama "${L.S.botName || 'MatLex'}" dikesan ✓`) : T(`Nama "${L.S.botName || 'MatLex'}" TIDAK dikesan dalam ayat ini.`)}` : T('Google tak dengar apa-apa. Cuba lebih dekat dengan mic, atau semak "Rakam 5 saat".'));
      }
    });
  }

  /* ---------- 5. ajar sebutan "MatLex" (wake word offline) ---------- */
  const kwsWait = {};
  window.MatLexNative.onKws = (type, id, json) => { const k = type + ':' + id, f = kwsWait[k]; if (f) { delete kwsWait[k]; let o = {}; try { o = JSON.parse(json || '{}'); } catch (e) {} f(o); } };
  const kwsCall = (type, id, fn) => new Promise((res) => { kwsWait[type + ':' + id] = res; setTimeout(() => { if (kwsWait[type + ':' + id]) { delete kwsWait[type + ':' + id]; res({ error: 'timeout' }); } }, 20000); fn(); });
  const rec = (id, sec) => kwsCall('recorded', id, () => L.native.kwsRecord(id, sec));
  const scanK = (id, kw, thr) => kwsCall('scan', id, () => L.native.kwsScan(id, kw, thr));
  function wshow(html) { const o = document.getElementById('wakeCalOut'); if (o) { o.hidden = false; o.innerHTML = html; } }
  async function countdown(msg, sec) { for (let i = sec; i > 0; i--) { wshow(msg + ` <b>${i}</b>`); await L.sleep(1000); } }
  async function calibrate() {
    if (running) return;
    if (!L.native || !L.stt.kwsAvailable()) { wshow(T('Wake word offline tiada dalam APK ini.')); return; }
    running = true;
    try {
      const probeLines = (L.native.kwsProbe() || '').split('\n').map(s => s.trim()).filter(Boolean);
      const probe = probeLines.join('/'), pos = [];
      for (let i = 1; i <= 3; i++) {
        await countdown(`${T('Bersedia: sebut')} <b>"MatLex"</b> ${T('sekali, macam biasa awak panggil')} (${i}/3)…`, 2);
        wshow(`🎙 <b>${T('Sebut "MatLex" sekarang!')}</b> (${i}/3)`);
        const r = await rec('p' + i, 2.5);
        if (r.error) { wshow(T('Mic tak dapat dibuka') + ': ' + esc(r.error)); return; }
        if (r.rms < 0.003) { wshow(T('Tak dengar apa-apa. Cuba lagi dengan suara lebih kuat.')); return; }
        pos.push('p' + i);
      }
      await countdown(T('Sekarang sebut ayat biasa TANPA nama, contohnya "Selamat pagi, hari ini cuaca panas"…'), 2);
      wshow(`🎙 <b>${T('Cakap ayat biasa sekarang (tanpa "MatLex")')}</b>`);
      const n = await rec('n1', 4);
      wshow(`<i>${T('Menganalisis sebutan awak…')}</i>`);
      /* sebutan mana yang padan dengan suara awak */
      const hitCount = {};
      for (const id of pos) { const r = await scanK(id, probe, 0.12); (r.hits || []).forEach(h => { hitCount[h] = (hitCount[h] || 0) + 1; }); }
      const negHits = n.error ? [] : ((await scanK('n1', probe, 0.12)).hits || []);
      const chosen = Object.keys(hitCount).filter(h => !negHits.includes(h));
      const extra = probeLines.filter(l => { const m = l.match(/@(\S+)$/); return m && chosen.includes(m[1]); }).map(l => l.replace(/@\S+$/, '@MATLEX')).join('/');
      /* sahkan dengan tetapan sebenar */
      let sens = L.S.wakeSens || 'mid', found = 0, falseHit = false;
      const verify = async (s) => { let f = 0; for (const id of pos) { const r = await scanK(id, extra, { low: 0.30, mid: 0.22, high: 0.15 }[s]); if ((r.hits || []).length) f++; } const nr = n.error ? {} : await scanK('n1', extra, { low: 0.30, mid: 0.22, high: 0.15 }[s]); return { f, fp: !!(nr.hits || []).length }; };
      let v = await verify(sens); found = v.f; falseHit = v.fp;
      if (found < 2 && sens !== 'high') { const v2 = await verify('high'); if (v2.f > found && !v2.fp) { sens = 'high'; found = v2.f; falseHit = v2.fp; } }
      if (falseHit && sens !== 'low') { const v3 = await verify('low'); if (!v3.fp && v3.f >= 2) { sens = 'low'; found = v3.f; falseHit = false; } }
      /* ajar gagal: JANGAN timpa sebutan & kepekaan yang sudah elok */
      if (found >= 2 || !L.S.wakeCal) { L.S.wakeExtra = extra; L.S.wakeSens = sens; L.S.wakeCal = { found, of: 3, falseHit, variants: chosen.length, at: Date.now() }; }
      if (found >= 2 && L.S.wakeEngine === 'google') L.S.wakeEngine = 'auto';
      L.save();
      D('wake: ajar sebutan', `${found}/3 dikesan · salah ${falseHit ? 'YA' : 'tiada'} · ${chosen.length} sebutan · kepekaan ${sens} · ${chosen.slice(0, 6).join(',')}`);
      wshow(found >= 2
        ? `<b>${T('Siap!')}</b> ${T('MatLex kenal sebutan awak')}: ${found}/3 ${T('dikesan')}${falseHit ? ' · ' + T('ada salah dengar pada ayat biasa, cuba "Rendah"') : ''}. ${T('Kepekaan')}: ${T({ low: 'Rendah', mid: 'Sederhana', high: 'Tinggi' }[sens] || sens)}.`
        : `<b>${T('Kurang jelas')}</b>: ${found}/3 ${T('dikesan')}. ${T('Cuba lagi di tempat senyap, sebut dengan jelas. Atau guna Google untuk wake word.')}`);
      L.emit('wakeCal');
    } finally { running = false; }
  }

  L.audioTest = { speaker, playback, google, calibrate, last: () => last };
  document.addEventListener('click', (e) => {
    const id = e.target && e.target.id;
    if (id === 'btnAtSpeaker') speaker();
    else if (id === 'btnAtRec') playback();
    else if (id === 'btnAtGoogle') google();
    else if (id === 'btnWakeCal') calibrate();
  });
})();
