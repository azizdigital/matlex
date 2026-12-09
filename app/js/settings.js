/* MatLex · Settings dan setup kali pertama (dipandu oleh MatLex). */
(function () {
  'use strict';
  const L = window.L, $ = L.$;
  const COLORS = [['', 'Ikut gaya'], ['#33E6FF', 'Cyan'], ['#3CF0D2', 'Teal'], ['#8CFF1A', 'Hijau'], ['#7CFFB2', 'Hijau lembut'], ['#FFD23F', 'Kuning'], ['#FF7AB6', 'Merah jambu'], ['#B48CFF', 'Ungu'], ['#FFFFFF', 'Putih']];
  const LOOKS = [['matlex', 'MatLex', '#030A1A', '#38C6FF'], ['minimal', 'Minimal', '#05070A', '#33E6FF'], ['hud', 'HUD', '#020703', '#8CFF1A'], ['pixel', 'Pixel', '#120E22', '#7CFFB2']];

  const f = {
    text: (k, label, help, type = 'text', attrs = '') => `<div class="field"><label for="s-${k}">${label}</label><input id="s-${k}" data-k="${k}" type="${type}" value="${L.esc(L.S[k])}"${attrs}>${help ? `<small>${help}</small>` : ''}</div>`,
    num: (k, label, help, min, max, step) => f.text(k, label, help, 'number', (min != null ? ` min="${min}"` : '') + (max != null ? ` max="${max}"` : '') + (step != null ? ` step="${step}"` : '')),
    sel: (k, label, opts, help) => `<div class="field"><label for="s-${k}">${label}</label><select id="s-${k}" data-k="${k}">${opts.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${L.esc(v)}" ${String(L.S[k]) === String(v) ? 'selected' : ''}>${L.esc(t)}</option>`; }).join('')}</select>${help ? `<small>${help}</small>` : ''}</div>`,
    sw: (k, label) => `<label class="switch">${label}<input type="checkbox" data-k="${k}" ${L.S[k] ? 'checked' : ''}></label>`,
    looks: () => `<div class="looks">${LOOKS.map(([v, t, bg, c]) => `<button class="look-opt ${L.S.look === v ? 'on' : ''}" data-pick="${v}" style="background:${bg};color:${c}">${t}</button>`).join('')}</div>`,
    btn: (id, label, cls = 'ghost') => `<button class="pill-btn ${cls}" id="${id}">${label}</button>`
  };

  function render() {
    const u = L.usageToday(), hub = L.S.hub, isApk = !!L.native;
    $('settingsBody').innerHTML = `
      ${f.sel('uiLang', 'Bahasa / Language', [['ms', 'Bahasa Melayu'], ['en', 'English']])}
      <h3>Rupa</h3>${f.looks()}
      ${f.sw('lookByTime', 'Tukar gaya ikut masa (HUD siang, MatLex malam)')}
      ${f.sel('eyeColor', 'Warna mata', COLORS)}
      ${f.sw('oledShift', 'Lindungi skrin OLED (anjak sedikit setiap 2 minit)')}
      ${f.sw('dimIdle', 'Malapkan skrin bila idle')}
      ${f.sw('nightSleep', 'Tidur waktu malam (11 malam – 6 pagi), skrin gelap')}
      ${f.num('idleSec', 'Tunjuk jam selepas idle (saat)', '', 10, 600, 5)}
      <h3>Identiti</h3>
      ${f.text('botName', 'Nama robot (juga wake word)')}
      ${f.text('userName', 'Nama awak')}
      ${f.sel('personality', 'Personaliti', [['campur', 'Campur (ikut situasi)'], ['ceria', 'Ceria & kelakar'], ['tenang', 'Tenang & sopan'], ['nakal', 'Nakal sikit']])}
      ${f.text('deviceName', 'Nama phone ini', 'Contoh: P30 Meja kerja. Dipaparkan di Hub PC.')}
      <h3>Otak AI</h3>
      ${f.sel('aiEngine', 'AI utama', [['chatgpt', 'ChatGPT (Codex di Hub PC)'], ['claude', 'Claude (Claude Code di Hub PC)']])}
      <p class="note">Kedua-dua AI berjalan di PC melalui MatLex Hub, guna langganan awak. Sebut "guna Claude, ..." untuk satu soalan, atau "tukar ke Claude" / "tukar ke ChatGPT". Bila PC tiada, MatLex guna jawapan offline.</p>
      <h3>Suara</h3>
      ${isApk ? f.sel('voiceEngine', 'Suara', [['google', 'Enjin Android (Google)'], ['matlex', L.persona.offlineReady() ? 'Suara offline MatLex (BM + English)' : 'Suara offline MatLex (belum dimuat turun)']]) : ''}
      ${f.sel('micMode', 'Mikrofon', [['wake', 'Wake word (panggil nama)'], ['ptt', 'Tekan untuk cakap sahaja'], ['open', 'Dengar terus (tanpa nama)']])}
      ${isApk && L.stt.kwsAvailable() ? f.sel('wakeEngine', 'Enjin wake word', [['auto', 'Offline: dengar tanpa henti, tanpa internet'], ['google', 'Google (online)']]) : ''}
      ${isApk && L.stt.kwsAvailable() && L.stt.wakeEngine() === 'offline' ? f.sel('wakeSens', 'Kepekaan wake word', [['low', 'Rendah (kurang salah dengar)'], ['mid', 'Sederhana'], ['high', 'Tinggi (lebih mudah dengar)']]) + f.btn('btnWakeCal', 'Ajar sebutan "MatLex" (1 minit)') + `<p class="note" id="wakeCalNote">${wakeNote()}</p><div id="wakeCalOut" class="note at-out" hidden></div>` : ''}
      ${isApk ? f.sel('audioRoute', 'Earbud Bluetooth', [['auto', 'Auto: mic + suara di earbud bila bersambung'], ['off', 'Matikan (ikut Android)']]) : ''}
      ${isApk ? f.sw('earbudTap', 'Tap earbud = panggil / hentikan MatLex') : ''}
      ${isApk ? `<p class="note" id="earbudNote">${earbudNote()}</p>` : ''}
      ${isApk && L.native.voiceStatus ? `<h3>Suara offline</h3>
        <p class="note">Suara MatLex tanpa internet (BM + English British). Dimuat turun sekali dalam app, bukan dalam APK.</p>
        ${f.sel('offlineEnVoice', 'Suara English', [['en_male', 'Lelaki (Alan)'], ['en_female', 'Perempuan (Jenny)']])}
        <p class="note" id="voiceDlNote">${voiceNote()}</p>
        <div class="row-inline" id="voiceBtns">${voiceBtns()}</div>` : ''}
      ${f.sel('lang', 'Bahasa dengar', [['ms-MY', 'Bahasa Melayu'], ['en-US', 'English']])}
      ${f.num('rate', 'Kelajuan cakap (0.7 – 1.5)', '', 0.7, 1.5, 0.05)}
      ${f.num('pitch', 'Nada suara (0.6 – 2)', '', 0.6, 2, 0.05)}
      ${f.sw('followUp', 'Terus dengar selepas menjawab')}
      ${f.sw('speakTyped', 'Bercakap juga bila saya taip')}
      ${isApk ? f.btn('btnTtsSettings', 'Buka setting suara Android (TTS)') : ''}
      <h3>Kamera</h3>
      <small class="note">Kamera latar (mata ikut muka, isyarat tangan) dimatikan secara lalai: pada sesetengah phone/tablet, kamera dalam WebView boleh menyebabkan MatLex tertutup sendiri. Hidupkan jika awak mahu cuba.</small>
      ${f.sw('camera', 'Mata ikut muka saya')}
      ${f.sw('gestures', 'Isyarat tangan: tapak tangan = panggil/berhenti, ibu jari = ya/tak')}
      ${f.sw('mirror', 'Terbalikkan arah pandangan')}
      <h3>Solat & cuaca</h3>
      ${f.text('city', 'Bandar', 'Untuk cuaca dan zon solat automatik.')}
      ${(() => { const Z = (L.solatKira && L.solatKira.ZON) || [], cur = L.S.prayerZoneManual ? L.S.prayerZone : '';
        const groups = [...new Set(Z.map(z => z[1]))].map(n => `<optgroup label="${L.esc(n)}">${Z.filter(z => z[1] === n).map(z => `<option value="${z[0]}" ${cur === z[0] ? 'selected' : ''}>${z[0]} · ${L.esc(z[2])}</option>`).join('')}</optgroup>`).join('');
        return `<div class="field"><label for="s-prayerZonePick">Zon JAKIM</label><select id="s-prayerZonePick" data-k="prayerZonePick"><option value="" ${cur ? '' : 'selected'}>Automatik ikut bandar${!cur && L.S.prayerZone ? ' (' + L.S.prayerZone + ')' : ''}</option>${groups}</select><small>MatLex guna waktu solat dalam phone (tanpa internet). Untuk data rasmi JAKIM sebulan, cakap \"MatLex, kemas kini waktu solat JAKIM\".</small></div>`; })()}
      ${f.num('prayerBefore', 'Peringatan sebelum waktu (minit, 0 = tiada)', '', 0, 60, 1)}
      ${f.sw('prayerCard', 'Sentiasa tunjuk waktu solat di skrin jam')}
      <small class="note">Bila dimatikan: sebut "tunjuk waktu solat" atau buka Menu › Jam & solat (dipapar 30 saat).</small>
      ${f.sw('azan', 'Mainkan azan bila masuk waktu')}
      <div class="row-inline"><label class="pill-btn ghost" style="display:flex;align-items:center">Pilih fail azan<input type="file" accept="audio/*" id="azanFile" hidden></label><label class="pill-btn ghost" style="display:flex;align-items:center">Fail azan Subuh<input type="file" accept="audio/*" id="azanSubuhFile" hidden></label></div>
      <small class="note">Guna rakaman azan yang awak ada hak untuk guna. Tanpa fail, MatLex bunyikan loceng lembut.</small>
      ${f.sw('brief', 'Briefing pagi (cuaca, solat, peringatan)')}
      <h3>Hub PC</h3>
      <p class="note">${hub.token ? `Dipair dengan <b>${L.esc(hub.name || 'PC')}</b> · <span>${L.link.connected ? 'bersambung' : 'tidak bersambung'}</span>` : 'Belum dipair dengan PC.'}</p>
      ${L.electron ? `<p class="note">Ini muka MatLex di PC: bersambung terus ke Hub ini, tiada pairing diperlukan.</p>` : L.link.supported ? `<div class="row-inline">${f.btn('btnPair', hub.token ? 'Pair semula (imbas QR)' : 'Pair dengan PC (imbas QR)', '')}${hub.token ? f.btn('btnUnpair', 'Putuskan') : ''}</div>`
        : '<p class="note">Sambungan PC perlukan APK MatLex (Chrome sekat PWA daripada bercakap dengan alamat dalam rumah).</p>'}
      <h3>Mesyuarat</h3>
      <p class="note">Phone merakam; Whisper di Hub PC buat transkrip dan minit. Bila PC tiada, rakaman disimpan dalam phone dan dihantar bila bersambung.</p>
      ${f.sel('meetLang', 'Bahasa mesyuarat', [['auto', 'Auto (BM + English bercampur)'], ['ms', 'Bahasa Melayu'], ['en', 'English']])}
      <h3>Penggunaan hari ini</h3>
      <div class="meter"><div><b>${u.chatgpt || 0}</b>soalan ChatGPT</div><div><b>${u.claude || 0}</b>soalan Claude</div><div><b>${u.search}</b>carian</div><div><b>${u.offline || 0}</b>jawapan offline</div></div>
      ${isApk ? `<h3>Android</h3><div class="row-inline">${f.btn('btnBattery', 'Benarkan jalan di belakang (bateri)')}${f.btn('btnLauncher', 'Jadikan MatLex skrin utama')}${f.btn('btnAppInfo', 'Kebenaran app')}</div>
        <p class="note">Huawei: Settings › Apps › Launch › MatLex › "Manage manually", hidupkan ketiga-tiga suis.</p>` : ''}
      <h3>Ujian suara &amp; bunyi</h3>
      <p class="note">Untuk tahu masalah pada mic atau bunyi. Buat ikut turutan. Keputusan juga masuk log diagnostik.</p>
      <div class="row-inline">${f.btn('btnAtSpeaker', '1. Uji speaker / earbud')}${f.btn('btnAtRec', '2. Rakam 5 saat + main balik')}${f.btn('btnAtGoogle', '3. Uji Google dengar')}</div>
      <div id="atMeter" class="at-meter" hidden><div></div></div>
      <div id="atOut" class="note at-out" hidden></div>
      <h3>Diagnostik</h3>
      <p class="note">Rekod masa MatLex (apa yang didengar, berapa lama AI menjawab, sambungan PC, muat suara). Disimpan dalam phone 3 hari, kekal walaupun MatLex ditutup. Tiada kata laluan atau isi perbualan penuh.</p>
      <div class="row-inline">${f.btn('btnDiagCopy', 'Salin log sesi ini')}${f.btn('btnDiagPrev', 'Salin log 3 hari')}${f.btn('btnDiagShow', 'Tunjuk 30 baris terakhir')}</div>
      <pre id="diagOut" class="diag-pre" hidden></pre>
      <h3>Data</h3>
      <div class="row-inline">${f.btn('btnSetup', 'Ulang setup')}${f.btn('btnClearChat', 'Padam sejarah sembang')}</div>
      <p class="note">MatLex ${L.version} · ${L.platform}</p>`;
  }

  function apply(k) {
    if (['look', 'lookByTime', 'eyeColor', 'botName'].includes(k)) L.ui.applyLook();   // botName: label, placeholder & tajuk
    if (k === 'uiLang') { L.i18n.set(L.S.uiLang); L.ui.applyLook(); render(); }
    if (k === 'voiceEngine' || k === 'offlineEnVoice') L.persona.sync();
    if (k === 'voiceEngine' && L.S.voiceEngine === 'matlex' && !L.persona.offlineReady()) L.ui.toast('Muat turun suara offline dulu (bahagian Suara offline di bawah)');
    if (k === 'aiEngine') L.emit('aiEngine', L.S.aiEngine);
    if (k === 'city') { L.S.lat = L.S.lon = null; L.S.cityLabel = ''; L.S.prayerZone = ''; L.S.prayerZoneManual = false; L.save(); L.weather.load(true); L.prayer.load(); }
    if (k === 'prayerZone') L.prayer.load();
    if (k === 'prayerCard') L.ui.syncPrayer();
    if (k === 'prayerZonePick') { const v = L.S.prayerZonePick; delete L.S.prayerZonePick; L.S.prayerZone = v; L.S.prayerZoneManual = !!v; L.save(); L.prayer.ready = false; L.prayer.load(); render(); }
    if (k === 'camera' || k === 'gestures') { (L.S.camera || L.S.gestures) ? L.camera.start('main') : L.camera.stop('main'); }
    if (k === 'micMode' || k === 'botName') L.app.resumeListening('settings');
    if (k === 'audioRoute' || k === 'earbudTap') L.earbud && L.earbud.sync();
    if (k === 'wakeEngine' || k === 'botName') render();   // enjin wake word berkesan bergantung pada nama
  }
  function wakeNote() {
    const c = L.S.wakeCal;
    if (L.stt.wakeEngine() !== 'offline') return L.t('Sekarang guna Google.');
    if (!c) return L.t('Belum diajar. Tekan "Ajar sebutan" supaya MatLex kenal cara awak sebut namanya.');
    return L.t('Sudah diajar') + `: ${c.found}/${c.of} ` + L.t('dikesan') + ` · ${new Date(c.at).toLocaleDateString()}`;
  }
  L.on('wakeCal', () => { const n = document.getElementById('wakeCalNote'); if (n) n.textContent = wakeNote(); const s = document.querySelector('[data-k="wakeSens"]'); if (s) s.value = L.S.wakeSens; });
  /* ---------- suara offline: muat turun dalam app ---------- */
  const PACK_NAME = { ms: 'BM', en_male: 'English lelaki', en_female: 'English perempuan', espeak: 'data sebutan English' };
  let dl = null;   // {pack, pct, got, total} semasa muat turun
  function voiceInfo() { try { return JSON.parse(L.native.voiceStatus() || '{}'); } catch (e) { return {}; } }
  const mb = n => Math.round((n || 0) / 1048576) + ' MB';
  let wantSwitch = false;   // tukar ke suara offline bila muat turun siap (dibatalkan oleh "Padam")
  /* semasa muat turun: hanya "Batal"; jika tidak: Muat turun (+ Padam jika ada fail) */
  function voiceBtns() {
    if (dl) return f.btn('btnVoiceCancel', 'Batal');
    const s = voiceInfo(), any = ['ms', 'en_male', 'en_female', 'espeak'].some(k => s[k]) || (s.bytes || 0) > 0;
    return f.btn('btnVoiceDl', 'Muat turun suara offline') + (any ? f.btn('btnVoiceDel', 'Padam suara offline') : '');
  }
  function voiceNote() {
    if (dl) return dl.pack === 'extract' ? L.t('Menyusun fail suara…') : `${L.t('Memuat turun')} ${L.t(PACK_NAME[dl.pack] || dl.pack)}: ${dl.pct >= 0 ? dl.pct + '%' : mb(dl.got)}${dl.total ? ' / ' + mb(dl.total) : ''}`;
    const s = voiceInfo();
    const have = ['ms', 'en_male', 'en_female'].filter(k => s[k] && (k === 'ms' || s.espeak));
    if (!have.length) return L.t('Belum dimuat turun. Perlu WiFi, lebih kurang 170 MB.');
    return L.t('Ada dalam phone:') + ' ' + have.map(k => L.t(PACK_NAME[k])).join(', ') + ` · ${mb(s.bytes)}`;
  }
  let dlBusy = null;   // nilai dl terakhir yang dilukis (butang hanya dilukis semula bila keadaan berubah)
  const setVoiceNote = () => {
    const n = document.getElementById('voiceDlNote'); if (n) n.textContent = voiceNote();
    const b = document.getElementById('voiceBtns'); if (b && dlBusy !== !!dl) { dlBusy = !!dl; b.innerHTML = voiceBtns(); }
  };
  window.MatLexNative.onVoiceDl = (type, pack, a, got, total) => {
    if (type === 'progress') dl = { pack, pct: a, got, total };
    else if (type === 'extract') dl = { pack: 'extract' };
    else if (type === 'packdone') dl = null;
    else if (type === 'done') { dl = null; L.ui.toast('Suara offline sedia ✓'); if (wantSwitch && L.S.voiceEngine !== 'matlex') { L.S.voiceEngine = 'matlex'; L.save(); L.persona.sync(); } wantSwitch = false; if (L.ui.screen() === 'settings') render(); }
    else if (type === 'error' || type === 'cancelled') { dl = null; wantSwitch = false; L.ui.toast(type === 'cancelled' ? 'Dibatalkan' : L.t('Muat turun suara gagal:') + ' ' + (a || '')); L.diag && L.diag.mark('suara offline: ' + type, pack + ' ' + (a || '')); }
    setVoiceNote();
  };

  function earbudNote() {
    const s = (L.earbud && L.earbud.info) || {};
    if (s.perm === false) return L.t('Benarkan "Peranti berdekatan" untuk MatLex di setting Android.');
    if (!s.earbud) return L.t('Tiada earbud bersambung.');
    return L.t('Earbud:') + ' ' + (s.name || '') + ' · ' + (s.active ? L.t('mic + suara di earbud') : (s.state || ''));
  }
  L.on('earbud', () => { const n = document.getElementById('earbudNote'); if (n) n.textContent = earbudNote(); });
  $('settingsBody').addEventListener('change', async e => {
    const el = e.target, k = el.dataset && el.dataset.k;
    if (k) {
      let v = el.type === 'checkbox' ? el.checked : el.type === 'number' ? parseFloat(el.value) : el.value.trim();
      /* nilai kosong/tidak sah: kekalkan yang lama (dulu idleSec jadi NaN, nama robot kosong = wake word mati) */
      if (el.type === 'number') { if (!isFinite(v)) { v = L.S[k]; el.value = v; } else { if (el.min !== '' && v < +el.min) v = +el.min; if (el.max !== '' && v > +el.max) v = +el.max; } }
      if (k === 'botName' && !v) { v = 'MatLex'; el.value = v; }
      L.S[k] = v;
      L.save(); apply(k);
    }
    if (el.id === 'azanFile' || el.id === 'azanSubuhFile') {
      const file = el.files && el.files[0]; if (!file) return;
      await L.sound.saveFile(el.id === 'azanFile' ? 'azan' : 'azanSubuh', file); L.ui.toast('Fail azan disimpan');
    }
  });
  $('settingsBody').addEventListener('click', async e => {
    const lk = e.target.closest('.look-opt[data-pick]');
    if (lk) { L.S.look = lk.dataset.pick; L.save(); L.ui.applyLook(); render(); return; }
    const id = e.target.id;
    if (id === 'btnPair') { const d = await L.camera.scanQR(); if (!d) return; const o = L.link.parsePair(d); if (!o) { L.ui.toast('QR ini bukan QR MatLex Hub'); return; } L.link.pair(o); L.ui.toast('Menyambung ke ' + (o.n || 'PC') + '…'); setTimeout(render, 3000); }
    if (id === 'btnUnpair' && await L.ui.confirm('Putuskan pairing dengan PC?')) { L.link.unpair(); render(); }
    if (id === 'btnTtsSettings') L.native.openSettings('tts');
    if (id === 'btnVoiceDl') {
      if (!L.online()) { L.ui.toast('Perlu internet (WiFi) untuk muat turun'); return; }
      const s = voiceInfo(); if (s.free && s.free < 400 * 1048576) { L.ui.toast('Ruang storan phone tak cukup (perlu ~400 MB kosong)'); return; }
      const en = L.S.offlineEnVoice === 'en_female' ? 'en_female' : 'en_male';
      if (dl) return;
      wantSwitch = true; dl = { pack: 'ms', pct: 0 }; setVoiceNote(); L.native.voiceDownload(['ms', 'espeak', en].join(','));
    }
    if (id === 'btnVoiceCancel') L.native.voiceCancel();
    if (id === 'btnVoiceDel' && await L.ui.confirm('Padam suara offline dari phone? MatLex guna suara Google.')) {
      L.native.voiceCancel(); dl = null; wantSwitch = false;
      ['ms', 'en_male', 'en_female', 'espeak'].forEach(p => L.native.voiceDelete(p));
      L.S.voiceEngine = 'google'; L.save(); L.persona.sync(); render();
    }
    if (id === 'btnDiagShow') { const o = L.$('diagOut'); o.hidden = false; o.textContent = L.diag.lines(30).join('\n') || L.t('(kosong)'); }
    if (id === 'btnDiagCopy' || id === 'btnDiagPrev') {
      const txt = L.diag.report(id === 'btnDiagPrev');
      let ok = false;
      try { await navigator.clipboard.writeText(txt); ok = true; } catch (er) {
        const ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
        try { ok = document.execCommand('copy'); } catch (e2) {} ta.remove();
      }
      L.ui.toast(L.t(ok ? 'Log disalin. Tampal dalam chat pembangun (Claude Code).' : 'Tak dapat salin. Tekan "Tunjuk" dan ambil gambar skrin.'), 4000);
    }
    if (id === 'btnBattery') L.native.openSettings('battery');
    if (id === 'btnLauncher') L.native.openSettings('launcher');
    if (id === 'btnAppInfo') L.native.openSettings('app');
    if (id === 'btnSetup') { L.ui.show('home'); Promise.resolve(setup()).finally(() => L.app.resumeListening('setup')); }
    if (id === 'btnClearChat' && await L.ui.confirm('Padam sejarah sembang?')) { L.brain.clear(); L.ui.toast('Dipadam'); }
  });
  L.settingsUI = { render };

  /* ---------------- setup kali pertama ---------------- */
  function setup() {
    return new Promise(done => {
      const box = $('setup'); box.hidden = false; box.style.background = 'transparent';
      L.face.hudMode = true; L.face.setEmotion('excited', 2500);
      let step = 0;
      const steps = [
        () => `<div class="looks lang-pick"><button class="look-opt ${L.S.uiLang !== 'en' ? 'on' : ''}" data-lang="ms" data-noi18n>Bahasa Melayu</button><button class="look-opt ${L.S.uiLang === 'en' ? 'on' : ''}" data-lang="en" data-noi18n>English</button></div>
          <h1>Hai! Saya ${L.esc(L.S.botName)}.</h1><p>Saya robot teman awak. Mari kita kenal dulu.</p>
          ${f.text('userName', 'Nama awak')}${f.text('botName', 'Nama saya (awak panggil nama ni untuk sembang)')}`,
        () => `<h1>Pilih rupa saya</h1><p>Boleh tukar bila-bila masa, atau suruh saya: "tukar gaya HUD".</p>${f.looks()}${f.sel('personality', 'Personaliti', [['campur', 'Campur (ikut situasi)'], ['ceria', 'Ceria & kelakar'], ['tenang', 'Tenang & sopan'], ['nakal', 'Nakal sikit']])}`,
        () => `<h1>Awak tinggal di mana?</h1><p>Untuk cuaca dan waktu solat ikut zon JAKIM.</p>${f.text('city', 'Bandar atau daerah')}`,
        () => `<h1>Sambung dengan PC?</h1><p>Otak saya (ChatGPT dan Claude) ada di PC melalui MatLex Hub. Hub juga kawal PC, stream deck dan transkrip mesyuarat. Tanpa PC, saya guna jawapan offline. Boleh pair kemudian di Settings.</p>
          ${L.electron ? '<p class="note">Muka desktop sudah bersambung terus ke Hub PC ini ✓</p>' : L.link.supported ? f.btn('btnPairSetup', L.S.hub.token ? 'Dah dipair ✓ (imbas semula)' : 'Imbas QR di MatLex Hub', '') : '<p class="note">Sambungan PC perlukan APK MatLex.</p>'}`,
        () => `<h1>Kebenaran</h1><p>Saya perlukan mikrofon (dengar awak) dan kamera (nampak awak, isyarat tangan, "ini apa?").</p>${f.btn('btnPerms', 'Benarkan mikrofon & kamera', '')}
          ${L.native ? `<p class="note">Untuk Huawei P30, benarkan juga saya jalan di belakang supaya alarm dan wake word tak dimatikan.</p>${f.btn('btnBattery2', 'Setting bateri')}` : ''}`,
        () => `<h1>Siap!</h1><p>Panggil "${L.esc(L.S.botName)}" bila-bila masa. Tekan skrin untuk butang, tahan lama untuk menu. Tapak tangan ke kamera untuk panggil saya.</p>`
      ];
      const draw = () => {
        box.innerHTML = `<div class="setup-face"></div><div class="setup-body"><div class="steps">${steps.map((_, i) => `<span class="${i <= step ? 'on' : ''}"></span>`).join('')}</div>${steps[step]()}
          <div class="setup-nav">${step ? '<button class="pill-btn ghost" id="sBack">Kembali</button>' : '<span></span>'}<button class="pill-btn" id="sNext">${step === steps.length - 1 ? 'Mula' : 'Seterusnya'}</button></div></div>`;
      };
      draw();
      box.onchange = e => {
        const el = e.target, k = el.dataset && el.dataset.k; if (!k) return;
        let v = el.value.trim();
        if (k === 'botName' && !v) { v = 'MatLex'; el.value = v; }   // nama kosong = wake word mati
        L.S[k] = v;
        if (k === 'city') { L.S.lat = L.S.lon = null; L.S.cityLabel = ''; L.S.prayerZone = ''; L.S.prayerZoneManual = false; }
        L.save(); L.ui.applyLook();
      };
      box.onclick = async e => {
        const lk = e.target.closest('.look-opt[data-pick]'); if (lk) { L.S.look = lk.dataset.pick; L.save(); L.ui.applyLook(); draw(); return; }
        const lg = e.target.closest('[data-lang]'); if (lg) { L.i18n.set(lg.dataset.lang); draw(); return; }
        const id = e.target.id;
        if (id === 'sNext') {
          if (step === steps.length - 1) {
            L.S.setupDone = true; L.save(); box.hidden = true; box.innerHTML = ''; L.face.hudMode = false;
            L.weather.load(true); L.prayer.load(); done(); return;
          }
          step++; draw(); L.face.setEmotion(['happy', 'wink', 'thinking', 'happy', 'excited', 'shy', 'love'][step] || 'happy', 1800); L.sound.chirp('tap');
        }
        if (id === 'sBack') { step--; draw(); }
        if (id === 'btnPairSetup') { const d = await L.camera.scanQR(); const o = d && L.link.parsePair(d); if (o) { L.link.pair(o); L.ui.toast('Menyambung ke ' + (o.n || 'PC')); draw(); } else if (d) L.ui.toast('QR ini bukan QR MatLex Hub'); }
        if (id === 'btnPerms') {
          try { const s = await navigator.mediaDevices.getUserMedia({ audio: true, video: true }); s.getTracks().forEach(t => t.stop()); L.ui.toast('Terima kasih!'); L.face.setEmotion('love', 2000); }
          catch (er) { L.ui.toast('Kebenaran ditolak. Boleh benarkan kemudian di setting app.'); }
          if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
        }
        if (id === 'btnBattery2') L.native.openSettings('battery');
      };
    });
  }
  L.setup = setup;
})();
