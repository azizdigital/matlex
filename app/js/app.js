/* MatLex · aliran utama: wake word, dengar → jawab, sentuhan, isyarat, alarm, solat, mesej dari Hub. */
(function () {
  'use strict';
  const L = window.L, $ = L.$, U = L.ui, F = L.face;
  let wakeSince = 0;
  let started = false, mode = 'off', lastActivity = Date.now(), sleeping = false, followUp = false, busy = false, wakeTimer = 0, recErrors = 0, wakeHeard = false;
  const paused = new Set();

  F.base = () => mode === 'listen' ? 'listening' : mode === 'think' ? 'thinking' : sleeping ? 'sleep' : 'neutral';

  const A = L.app = {
    mode: () => mode,
    pauseListening(reason) { paused.add(reason); L.stt.stop(); if (mode === 'listen') mode = 'idle'; refreshStatus(); },
    resumeListening(reason) { paused.delete(reason); scheduleWake(); },
    ask: (text, source) => handleInput(text, source || 'typed'),
    splash: (kind) => playSplash(kind),
    rebootMemory: () => rebootMemory(),
    activate: () => activate()
  };

  /* ---------------- splash HUD ---------------- */
  function splashLines(kind) {
    const S = L.S, facts = L.tasks.facts().length, T = L.i18n ? L.i18n.t : (x => x);
    if (kind === 'reboot') return [
      ['Short-term cache', 'FLUSHED'], ['Memory index', `${facts} RECORDS`], ['Personality matrix', 'RESTORED'],
      ['Voice calibration', 'DONE'], ['Eye actuators', 'ONLINE'], ['Memory integrity', '100%']
    ];
    const voice = L.native || ('speechSynthesis' in window);
    const brain = (S.aiEngine === 'claude' ? 'CLAUDE' : 'CHATGPT') + ' VIA PC';
    const hub = L.electron ? ['PC hub link', 'DIRECT'] : S.hub && S.hub.token ? ['PC hub link', 'PAIRED · ' + String(S.hub.name || 'PC').toUpperCase()] : ['PC hub link', 'NOT PAIRED', 'off'];
    return [
      ['Neural core', 'ONLINE'],
      ['Voice I/O', voice ? 'ONLINE' : 'TEXT ONLY', voice ? 'ok' : 'warn'],
      ['Vision module', S.camera || S.gestures ? 'ONLINE' : 'STANDBY', S.camera || S.gestures ? 'ok' : 'off'],
      ['Language engine', (S.uiLang === 'en' ? 'EN' : 'BM') + ' + ' + (S.uiLang === 'en' ? 'BM' : 'EN')],
      ['AI brain', brain, S.hub && S.hub.token ? 'ok' : 'warn'],
      ['Offline knowledge', (L.qa ? L.qa.count() : 0) + ' ANSWERS'],
      ['Prayer schedule', S.cityLabel || S.city ? String(S.cityLabel || S.city).toUpperCase().slice(0, 18) : 'STANDBY'],
      ['Memory core', `${facts} RECORDS`],
      hub
    ];
  }
  function playSplash(kind) {
    const name = (L.S.userName || '').trim();
    const hello = kind === 'reboot' ? 'MEMORY ONLINE' : (name ? `ASSALAMUALAIKUM, ${name.toUpperCase()}` : 'ASSALAMUALAIKUM');
    const p = window.MatLexSplash ? window.MatLexSplash.play({ version: L.version, build: L.build !== 'dev' ? L.build : '', lines: splashLines(kind), hello, mode: kind || 'boot', color: L.S.eyeColor || (L.face ? L.face.color() : '#38C6FF'), logo: 'icons/logo.png', ms: 5000 }) : Promise.resolve();
    setTimeout(() => { const c = $('bootCover'); if (c) c.remove(); }, 300);
    /* splash tidak boleh menahan permulaan selama-lamanya (contoh: audio/animasi tersekat) */
    return Promise.race([Promise.resolve(p).catch(() => {}), L.sleep(12000).then(() => { if (window.MatLexSplash && MatLexSplash.abort) MatLexSplash.abort(); })]);
  }
  async function rebootMemory() {
    L.tts.stop();
    const ok = await U.confirm(L.i18n ? L.i18n.t('Reboot memori saya sekarang?') : 'Reboot memori saya sekarang?', true);
    if (!ok) { F.setEmotion('happy', 1500); return { ok: false }; }
    A.pauseListening('reboot');
    await playSplash('reboot');
    A.resumeListening('reboot');
    mode = 'talk'; refreshStatus(); F.setEmotion('excited', 3000); L.sound.chirp('wake');
    const say = L.i18n ? L.i18n.t('Reboot selesai. Semua memori saya selamat, dan saya rasa segar semula!') : 'Reboot selesai. Semua memori saya selamat, dan saya rasa segar semula!';
    U.bubble('', say); await L.tts.speak(say); U.bubble(null, null, 3000);
    mode = 'idle'; scheduleWake();
    return { ok: true };
  }

  function activity() {
    lastActivity = Date.now();
    if (F.hudMode && U.screen() === 'home' && $('setup').hidden) U.setHud(false);
    if (sleeping) { sleeping = false; F.setEmotion('sleepy', 1200); L.diag && L.diag.mark('bangun dari tidur'); }
    setDim(0);
  }
  /* muka PC: papan kekunci / tetikus juga bangunkan (dulu hanya klik pada muka; skrin hitam disangka ranap) */
  if (L.electron) {
    let lastMove = 0;
    document.addEventListener('keydown', () => activity());
    document.addEventListener('mousemove', () => { const n = Date.now(); if (n - lastMove > 1000) { lastMove = n; activity(); } });
  }
  function setDim(level) {
    const d = $('dim'); d.classList.toggle('on', level === 1); d.classList.toggle('off', level === 2);
    if (L.native && L.native.setBrightness) try { L.native.setBrightness(level === 2 ? 0.01 : level === 1 ? 0.15 : -1); } catch (e) {}
  }
  function refreshStatus() {
    if (mode === 'listen') U.status('listen', 'Mendengar…');
    else if (mode === 'think') U.status('think', 'Berfikir…');
    else if (mode === 'talk') U.status('talk', '');
    else if (L.S.micMode === 'wake' && !paused.size && L.stt.available) U.status('wake', `Panggil “${L.S.botName}”`);
    else U.status('', paused.has('meeting') ? 'Merakam mesyuarat' : '');
    $('btnTalk').classList.toggle('rec', mode === 'listen');
  }

  /* ---------------- wake word ---------------- */
  function canListen() {
    return started && mode === 'idle' && !paused.size && U.screen() === 'home' && $('appViewer').hidden && $('setup').hidden && !U.alarmOn() && !L.isHidden() && L.stt.available;
  }
  function scheduleWake() {
    clearTimeout(wakeTimer); refreshStatus();
    if (!canListen()) return;
    if (L.S.micMode === 'ptt') return;
    if (L.S.micMode === 'open') {
      wakeTimer = setTimeout(() => canListen() && listenCommand(false), 400); return;
    }
    wakeTimer = setTimeout(() => {
      if (!canListen()) return;
      wakeHeard = false; wakeSince = Date.now();
      L.stt.start({
        lang: L.S.lang, purpose: 'wake',
        onPartial: (t) => { if (!wakeHeard && L.wake.find(t) >= 0) { wakeHeard = true; L.diag && L.diag.mark('wake: dengar (separa)', t.slice(0, 40)); activity(); F.setEmotion('surprised', 700); U.status('listen', 'Ya?'); } },   /* "ding" dimainkan selepas pengecam berhenti (semasa mendengar, bunyi media disenyapkan) */
        onError: (e) => { if (e === 'not-allowed' || e === 'service-not-allowed') { U.toast('Mikrofon tidak dibenarkan'); paused.add('mic'); L.diag && L.diag.mark('wake: mic tidak dibenarkan, cuba semula 30 s'); setTimeout(() => { paused.delete('mic'); scheduleWake(); }, 30000); } else if (e !== 'no-speech' && e !== 'aborted') { recErrors++; L.diag && L.diag.mark('wake: ralat', e + ' (' + recErrors + ')'); } },
        onEnd: (t) => {
          const idx = t ? L.wake.find(t) : -1;
          if (idx >= 0 || wakeHeard) L.diag && L.diag.mark('wake: ayat tamat', (t || '').slice(0, 40));
          if (idx >= 0 || wakeHeard) { recErrors = 0; onWake(idx >= 0 ? L.wake.rest(t, idx) : ''); }
          else { wakeTimer = setTimeout(scheduleWake, Math.min(300 + recErrors * 1000, 8000)); }
        }
      });
    }, 250);
  }
  async function onWake(rest) {
    const t0 = Date.now(); const mine = await L.link.claimWake(); L.diag && L.diag.mark('wake: semak peranti lain', ((Date.now() - t0) / 1000).toFixed(2) + ' s');
    if (!mine) { scheduleWake(); return; }
    startConversation(rest);
  }

  /* ---------------- mulakan perbualan ---------------- */
  /* "MatLex, activate": ayat online + kesan HUD ringkas */
  async function activate() {
    L.tts.stop(); activity(); mode = 'talk'; refreshStatus();
    L.sound.chirp('wake'); setTimeout(() => L.sound.chirp('done'), 250);
    F.setEmotion('excited', 4000);
    const line = L.brain.activationLine();
    U.bubble('', line); await L.tts.speak(line, { lang: 'en-US' }); U.bubble(null, null, 4000);
    mode = 'idle'; scheduleWake();
  }
  async function startConversation(firstText) {
    if (firstText && L.brain.isActivate(firstText)) return activate();
    L.diag && L.diag.mark('mula perbualan', firstText ? firstText.slice(0, 30) : '-');
    activity(); L.stt.stop(); clearTimeout(wakeTimer);
    const brief = L.tasks.briefIfNeeded();
    if (brief) { mode = 'talk'; refreshStatus(); F.setEmotion('happy', 4000); U.bubble('', brief); await L.tts.speak(brief); U.bubble(null, null, 3000); }
    if (firstText && firstText.split(' ').length >= 2) return handleInput(firstText, 'voice');
    listenCommand(true);
  }
  function listenCommand(ack) {
    if (!L.stt.available) { U.toast('Pengecaman suara tiada; guna papan kekunci'); openType(); return; }
    activity(); L.tts.stop(); mode = 'listen'; refreshStatus();
    if (ack) L.sound.chirp('wake');
    U.bubble('', '');
    L.stt.start({
      lang: L.S.lang, purpose: 'command',
      onPartial: (t) => { activity(); U.bubble(t, ''); if (U.confirmOpen() && checkYesNo(t)) { L.stt.stop(); afterConfirm(); } },
      onError: () => {},
      onEnd: (t) => {
        if (U.confirmOpen() && t && checkYesNo(t)) { afterConfirm(); return; }
        if (t) { handleInput(t, 'voice'); return; }
        if (!followUp && L.S.micMode !== 'open') { F.setEmotion('confused', 1400); U.bubble('', L.t('Tak dengar la… cuba lagi?'), 2200); }
        followUp = false; mode = 'idle'; scheduleWake();
      }
    });
  }
  /* jawapan ya/tak diterima: jika AI masih bekerja (busy), kekal "Berfikir" — jangan hidupkan wake word lagi */
  function afterConfirm() { if (busy) { mode = 'think'; refreshStatus(); } else { mode = 'idle'; scheduleWake(); } }
  function checkYesNo(t) {
    const n = L.normalize(t);
    /* "tak" dahulu: "jangan hantar", "tak boleh", "tidak setuju" = TAK (dulu dibaca sebagai YA) */
    if (/\b(tak|tidak|no|nope|jangan|batal|cancel|bukan|tak payah|taknak|tak nak|stop|berhenti)\b/.test(n)) { U.answerConfirm(false); return true; }
    if (/\b(ya|yes|boleh|ok|okay|setuju|betul|teruskan|hantar|yup|yep)\b/.test(n)) { U.answerConfirm(true); return true; }
    return false;
  }

  /* ---------------- mod biasa: soal → jawab ---------------- */
  async function handleInput(text, source) {
    text = (text || '').trim(); if (!text) return;
    if (busy) {   // soalan lain sedang dijawab: beratur (mesej Hub) atau lepaskan mod dengar (suara)
      if (source === 'typed') { pendingInputs.push(text); U.toast(L.t('Sekejap, saya jawab soalan sebelum ini dulu.')); }
      else if (mode === 'listen') { mode = 'think'; refreshStatus(); U.toast(L.t('Sekejap, saya jawab soalan sebelum ini dulu.')); }
      return;
    }
    if (L.brain.isActivate(text)) return activate();
    busy = true; activity(); L.stt.stop(); L.tts.stop();
    mode = 'think'; F.thinkingDots = true; refreshStatus(); U.bubble(text, '');
    let reply;
    const slow = setTimeout(() => { if (mode === 'think') L.tts.speak(L.t(['Kejap ya…', 'Sekejap, saya cari…', 'Hmm, biar saya fikir…'][Math.floor(Math.random() * 3)])); }, 2500);
    try { reply = await L.brain.ask(text); }
    catch (e) { L.diag && L.diag.mark('ralat jawapan', String(e && (e.message || e.code) || e).slice(0, 120)); reply = { text: L.t('Maaf, ada ralat tadi. Cuba tanya sekali lagi.'), emotion: 'sad', error: true }; }   /* jangan tersangkut "Berfikir" */
    finally { clearTimeout(slow); busy = false; F.thinkingDots = false; }
    L.tts.stop();
    mode = 'talk'; refreshStatus();
    F.setEmotion(reply.emotion || 'neutral', 60000);
    if (reply.error) L.sound.chirp('error');
    if (!reply.silent) {
      U.bubble(text, reply.text);
      if (source === 'voice' || L.S.speakTyped) await L.tts.speak(reply.text);
      else await L.sleep(Math.min(9000, 1500 + reply.text.length * 45));
    }
    F.setEmotion(reply.emotion || 'neutral', 1800); U.bubble(null, null, 5000); activity();
    if (mode !== 'talk') return;
    mode = 'idle';
    if (pendingInputs.length) { setTimeout(() => handleInput(pendingInputs.shift(), 'typed'), 300); return; }
    if (source === 'voice' && L.S.followUp && !reply.silent) { followUp = true; listenCommand(false); } else scheduleWake();
  }
  const pendingInputs = [];

  /* ---------------- sentuhan ---------------- */
  let pressTimer = 0, longPressed = false, taps = [], downX = 0, downY = 0, lastTap = { at: 0, x: 0, y: 0 };
  const face = $('face');
  face.addEventListener('pointerdown', (e) => {
    if (!started) return; downX = e.clientX; downY = e.clientY; longPressed = false; clearTimeout(pressTimer);
    pressTimer = setTimeout(() => { longPressed = true; L.sound.chirp('tap'); $('menu').hidden = false; U.showControls(); }, 650);
  });
  face.addEventListener('pointerup', (e) => {
    if (!started) return; clearTimeout(pressTimer); if (longPressed) return;
    const dx = e.clientX - downX, dy = e.clientY - downY;
    const wasSleep = sleeping, wasHud = F.hudMode; activity(); U.showControls(); $('menu').hidden = true;
    if (Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx)) { dy < 0 ? U.setHud(true) : U.setHud(false); lastActivity = dy < 0 ? Date.now() - L.S.idleSec * 1000 : Date.now(); return; }   /* leret atas = baru masuk idle, bukan idle lama (dulu terus malap/tidur) */
    if (Math.abs(dx) > 80) { U.show(dx < 0 ? 'deck' : 'apps'); return; }
    /* ketik dua kali (mata atau skrin, termasuk skrin jam / tidur) = bangunkan MatLex dan terus dengar */
    const tnow = performance.now(), dbl = tnow - lastTap.at < 400 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 70;
    lastTap = dbl ? { at: 0, x: 0, y: 0 } : { at: tnow, x: e.clientX, y: e.clientY };
    if (dbl && mode === 'idle' && !busy) {
      taps = []; if (F.hudMode) U.setHud(false);
      L.sound.chirp('wake'); F.setEmotion('excited', 1500); followUp = false; startConversation(''); return;
    }
    if (wasSleep) { L.sound.chirp('wake'); return; }
    if (wasHud) return;
    if (mode === 'talk') { L.tts.stop(); return; }
    const now = performance.now(); taps = taps.filter(t => now - t < 1500); taps.push(now);
    if (taps.length >= 6) { taps = []; L.sound.chirp('annoyed'); F.setEmotion('dizzy', 2200); U.bubble('', L.t(['Eh, geli la!', 'Pening saya!', 'Okay okay, saya bangun!'][Math.floor(Math.random() * 3)]), 2200); }
    else if (taps.length >= 4) { L.sound.chirp('annoyed'); F.setEmotion('annoyed', 1300); }
    else { const p = [['happy', 'giggle'], ['laugh', 'giggle'], ['love', 'love'], ['wink', 'tap'], ['surprised', 'surprise'], ['shy', 'tap']][Math.floor(Math.random() * 6)]; L.sound.chirp(p[1]); F.setEmotion(p[0], 1600); }
  });

  /* ---------------- butang ---------------- */
  $('btnTalk').addEventListener('click', () => {
    U.showControls();
    if (mode === 'listen') { L.stt.stop(); mode = 'idle'; scheduleWake(); return; }
    if (mode === 'talk') { L.tts.stop(); return; }
    if (mode === 'think') return;
    followUp = false; startConversation('');
  });

  /* ---------------- earbud Bluetooth ---------------- */
  const E = L.earbud = { active: false, info: {} };
  window.MatLexNative.onAudioRoute = (json, why) => {
    let s = {}; try { s = JSON.parse(json || '{}'); } catch (e) {}
    const was = E.active; E.info = s; E.active = !!s.active;
    L.diag && L.diag.mark('earbud', `${why} · ${s.earbud ? (s.name || 'ada') : 'tiada'} · ${s.state || ''}${s.perm === false ? ' · tiada kebenaran' : ''}`);
    if (started && E.active && !was) U.toast(L.t('Earbud disambung: mic dan suara MatLex di earbud'));
    else if (started && was && !E.active && !s.earbud) U.toast(L.t('Earbud terputus: guna mic dan speaker phone'));
    L.emit('earbud', s);
  };
  /* tap earbud (main/jeda) atau butang pembantu earbud: sama macam butang cakap */
  window.MatLexNative.onEarbud = (kind, key) => {
    L.diag && L.diag.mark('earbud: ' + kind, key || '');
    if (!started) return;
    /* MatLex baru dibuka oleh butang earbud: beri Hub masa bersambung dahulu supaya alat PC ada */
    if (kind === 'voice' && key === 'start' && L.link && L.link.supported && !L.link.connected && L.S.hub && L.S.hub.token) { const t0 = Date.now(); const wait = () => (L.link.connected || Date.now() - t0 > 5000) ? window.MatLexNative.onEarbud('voice', 'ready') : setTimeout(wait, 250); wait(); return; }
    if (U.alarmOn()) { U.stopAlarm(false); return; }
    if (U.confirmOpen()) return;   // jangan jawab "ya" tanpa sengaja (contoh: hantar emel)
    activity();
    if (mode === 'talk') { L.tts.stop(); return; }
    if (mode === 'listen') { L.stt.stop(); mode = 'idle'; scheduleWake(); return; }
    if (mode === 'think') return;
    if (L.sound.playing()) { L.sound.stopAudio(); $('audioBar').hidden = true; A.resumeListening('audio'); return; }
    if (U.screen() !== 'home') U.show('home');
    followUp = false; F.setEmotion('surprised', 700); startConversation('');
  };
  E.sync = () => {
    if (!L.native || !L.native.setAudioRoute) return;
    try { L.native.setAudioRoute(L.S.audioRoute || 'auto'); L.native.setEarbudTap(L.S.earbudTap !== false); } catch (e) {}
  };
  function openType() { paused.add('typing'); L.stt.stop(); $('typebar').classList.add('on'); setTimeout(() => $('typeInput').focus(), 50); }
  function closeType() { $('typebar').classList.remove('on'); $('typeInput').blur(); paused.delete('typing'); scheduleWake(); }
  $('btnType').addEventListener('click', openType);
  $('btnDeck').addEventListener('click', () => U.show('deck'));
  $('btnMenu').addEventListener('click', () => { $('menu').hidden = !$('menu').hidden; U.showControls(); });
  $('typebar').addEventListener('submit', (e) => { e.preventDefault(); const v = $('typeInput').value.trim(); $('typeInput').value = ''; closeType(); if (v) handleInput(v, 'typed'); });
  $('typeInput').addEventListener('blur', () => setTimeout(() => { if ($('typebar').classList.contains('on') && document.activeElement !== $('typeInput')) closeType(); }, 200));
  L.on('screen', (s) => { if (s === 'home') scheduleWake(); else { L.stt.stop(); if (mode === 'listen') mode = 'idle'; } });
  $('appClose').addEventListener('click', () => setTimeout(scheduleWake, 100));

  /* ---------------- isyarat tangan ---------------- */
  L.on('gesture', (g) => {
    if (!started) return;
    if (U.confirmOpen()) { if (g === 'Thumb_Up') U.answerConfirm(true); if (g === 'Thumb_Down') U.answerConfirm(false); return; }
    if (U.alarmOn() && g === 'Open_Palm') { U.stopAlarm(false); return; }
    if (g === 'Open_Palm') {
      if (mode === 'talk') { L.tts.stop(); return; }
      if (L.sound.playing()) { L.sound.stopAudio(); $('audioBar').hidden = true; A.resumeListening('audio'); return; }
      if (mode === 'idle' && U.screen() === 'home') { L.sound.chirp('wake'); F.setEmotion('surprised', 700); startConversation(''); }
    } else if (g === 'ILoveYou') { F.setEmotion('love', 2500); L.sound.chirp('love'); }
    else if (g === 'Victory') { F.setEmotion('wink', 1500); }
  });
  L.on('faceReturn', () => { if (mode === 'idle' && !sleeping) { F.setEmotion('happy', 1800); L.sound.chirp('love'); } });
  L.on('faceClose', () => { if (mode === 'idle') { F.setEmotion('surprised', 1200); L.sound.chirp('surprise'); } });

  /* ---------------- alarm, reminder, solat, Pomodoro ---------------- */
  async function announce(text, emotion = 'excited', exact = false) {
    text = exact ? L.tExact(text) : L.t(text);
    L.stt.stop(); activity(); F.setEmotion(emotion, 4000); U.bubble('', text);
    mode = 'talk'; refreshStatus(); await L.tts.speak(text); U.bubble(null, null, 6000);
    /* AI masih menjawab soalan tadi: kekal "Berfikir", jangan hidupkan wake word */
    if (busy) { mode = 'think'; refreshStatus(); } else { mode = 'idle'; scheduleWake(); }
  }
  L.on('alarmStop', () => scheduleWake());
  L.on('missed', (it) => U.toast(L.t('Terlepas semasa phone mati') + `: ${it.text || it.kind}`, 8000));
  L.on('fire', (it) => {
    if (it.kind === 'reminder') { L.sound.chirp('chime'); setTimeout(() => announce(`Peringatan${L.S.userName ? ' ' + L.S.userName : ''}: ${it.text}`), 1400); }
    else { activity(); U.alarm(it); F.setEmotion('excited', 5000); }   // terangkan skrin (mod tidur malam)
  });
  L.on('prayerSoon', (p) => announce(`${L.S.prayerBefore} minit lagi masuk waktu ${p.name}.`, 'happy'));
  L.on('prayerTime', (p) => {
    activity();   // skrin tidur / malap: bangun untuk waktu solat
    U.bubble('', L.t(`Dah masuk waktu ${p.name}.`), 15000); F.setEmotion('happy', 6000);
    if (L.S.azan) { A.pauseListening('azan'); L.sound.azan(p.key === 'fajr', () => A.resumeListening('azan')); }
    else announce(`Dah masuk waktu ${p.name}.`, 'happy');
  });
  L.on('pomodoroEvent', (kind, p) => {
    L.sound.chirp('done');
    announce(kind === 'rest' ? `Bagus! Rehat ${p.rest} minit.` : kind === 'work' ? `Rehat dah habis. Fokus semula, pusingan ${p.round}.` : 'Pomodoro selesai. Tahniah!', kind === 'done' ? 'excited' : 'happy');
  });

  /* ---------------- mesej dari Hub PC ---------------- */
  L.on('hub:alert', (m) => { L.sound.chirp('done'); announce(m.text || m.title || 'Ada notifikasi dari PC.', m.level === 'error' ? 'sad' : 'excited', !!(m.text || m.title)); });
  L.on('hub:say', (m) => announce(m.text, m.emotion || 'happy', true));
  L.on('hub:emotion', (m) => F.setEmotion(m.name, m.ms || 2500));
  L.on('hub:focus', (m) => { if (m.op === 'distracted') announce(m.text || `Eh, ${m.app || 'tu'} bukan kerja! Fokus dulu ya.`, 'annoyed'); });
  L.on('hub:typing', (m) => { if (mode === 'idle' && m.active) F.setEmotion('focus', 3000); });
  L.on('hub:command', (m) => { if (m.name === 'listen') startConversation(''); if (m.name === 'stop') { L.stt.stop(); L.tts.stop(); } if (m.name === 'look' && m.look) { L.S.look = m.look; L.save(); U.applyLook(); } });
  L.on('hub:chat', (m) => handleInput(m.text, 'typed'));
  L.on('hub:remind', (m) => {
    const r = L.tasks.add(['reminder', 'alarm', 'timer'].includes(m.kind) ? m.kind : 'reminder', { text: m.text, at: m.at, inMinutes: m.inMinutes, repeat: m.repeat });
    if (r.ok) { L.sound.chirp('done'); L.ui.toast(`Peringatan dari PC: ${m.text} (${r.when})`); }
  });
  L.on('confirmOpen', (text, speak) => { if (speak) L.tts.speak(L.t(text.split('\n')[0]) + ' ' + L.t('Ya atau tak?')).then(() => { if (U.confirmOpen()) listenCommand(false); }); });

  /* ---------------- pengawal mod: jangan biar MatLex tersangkut "Mendengar" / "Berfikir" / "Bercakap" ---------------- */
  let lastMode = '', modeSince = Date.now();
  setInterval(() => {
    if (!started) return;
    const now = Date.now();
    if (mode !== lastMode) { lastMode = mode; modeSince = now; return; }
    const age = now - modeSince, stuck = (why) => { L.diag && L.diag.mark('pengawal: tersangkut', `${mode} ${Math.round(age / 1000)} s · ${why}`); };
    if (mode === 'listen' && age > 35000 && !U.confirmOpen()) { stuck('pengecam tiada hasil'); try { L.native && L.native.resetSpeech && L.native.resetSpeech(); } catch (e) {} L.stt.stop(); mode = 'idle'; scheduleWake(); }
    /* AI di Hub dibenarkan sehingga 320 s (carian web / skill): jangan potong lebih awal */
    else if (mode === 'think' && age > 340000) { stuck('AI tiada jawapan'); busy = false; F.thinkingDots = false; L.busy && L.busy.clear('think'); mode = 'idle'; U.bubble(null, null, 1000); scheduleWake(); }
    else if (mode === 'talk' && age > 30000 && !L.tts.speaking) { stuck('suara sudah tamat'); mode = 'idle'; scheduleWake(); }
    else if (mode === 'talk' && age > 180000) { stuck('suara terlalu lama'); L.tts.stop(); mode = 'idle'; scheduleWake(); }
  }, 3000);

  /* ---------------- pengawal wake word: jangan biar MatLex berhenti mendengar ---------------- */
  setInterval(() => {
    if (!started || mode !== 'idle' || L.S.micMode !== 'wake' || !canListen()) return;
    const now = Date.now();
    if (L.stt.active() && !L.stt.continuous() && wakeSince && now - wakeSince > 20000) {          // pengecam Android tersangkut (tiada hasil/ralat)
      L.diag && L.diag.mark('wake: tersangkut 20 s, set semula pengecam');
      try { L.native && L.native.resetSpeech && L.native.resetSpeech(); } catch (e) {}
      L.stt.stop(); wakeSince = 0; recErrors = 0; setTimeout(scheduleWake, 800);
    } else if (!L.stt.active() && now - wakeSince > 15000) {             // gelung berhenti tanpa sebab
      L.diag && L.diag.mark('wake: tidak mendengar, mula semula'); wakeSince = now; recErrors = 0; scheduleWake();
    }
  }, 3000);

  /* ---------------- idle, malap, tidur ---------------- */
  setInterval(() => {
    if (!started) return;
    const idle = Date.now() - lastActivity, h = new Date().getHours();
    if (mode === 'idle' && U.screen() === 'home' && $('setup').hidden) {
      if (!F.hudMode && idle > L.S.idleSec * 1000) { U.setHud(true); U.hideBubble(); }
      if (L.S.dimIdle && idle > L.S.idleSec * 3000 && !$('dim').classList.contains('on') && !sleeping) setDim(1);
      const night = h >= 23 || h < 6;
      if (L.S.nightSleep && night && !sleeping && idle > L.S.idleSec * 2000) { sleeping = true; L.diag && L.diag.mark('tidur malam'); U.setHud(false); L.sound.chirp('sleep'); setDim(2); }
      if (sleeping && !night) { sleeping = false; setDim(0); }
    }
  }, 1000);

  /* ---------------- mula ---------------- */
  async function keepAwake() {
    if (L.native && L.native.setKeepAwake) { try { L.native.setKeepAwake(true); } catch (e) {} return; }
    try { if ('wakeLock' in navigator) { const w = await navigator.wakeLock.request('screen'); w.addEventListener('release', () => {}); } } catch (e) {}
  }
  function onVisibility() {
    if (!started) return;
    if (L.isHidden()) { L.stt.stop(); if (mode === 'listen') mode = 'idle'; if (L.electron) L.camera.stop('main', true); }
    else { keepAwake(); if (L.S.camera || L.S.gestures) L.camera.start('main'); scheduleWake(); }
  }
  document.addEventListener('visibilitychange', onVisibility);
  /* muka PC disorok / dipapar (Hub): hentikan kamera, mic & animasi semasa tersorok */
  if (L.electron && L.electron.onVisible) L.electron.onVisible(v => { L.desktopHidden = !v; L.diag && L.diag.mark('muka PC', v ? 'dipapar' : 'disorok'); onVisibility(); });
  async function start() {
    if (started) return;
    try { await start0(); }
    catch (e) {
      /* permulaan gagal: jangan tinggalkan skrin hitam / MatLex "beku" */
      L.diag && L.diag.mark('ralat mula', String(e && (e.stack || e.message) || e).slice(0, 300));
      const c = $('bootCover'); if (c) c.remove();
      mode = 'idle'; try { U.showControls(); scheduleWake(); } catch (x) {}
    }
  }
  async function start0() {
    if (started) return; started = true;
    $('start').style.display = 'none';
    L.sound.unlock();
    if (!L.native && !L.electron) { try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) {} }
    keepAwake(); U.applyLook();
    await playSplash('boot');
    if (!L.S.setupDone) await L.setup();
    L.weather.load(true); L.prayer.load();
    if (L.S.camera || L.S.gestures) L.camera.start('main');
    L.link.connect();
    E.sync();
    mode = 'talk'; L.sound.chirp('wake'); F.setEmotion('excited', 2500);
    const gt = L.brain.activationLine(); U.bubble('', gt); await L.tts.speak(gt, { lang: 'en-US' }); U.bubble(null, null, 3000);
    mode = 'idle'; U.showControls(); scheduleWake();
    if (L.S.camNotice) { L.S.camNotice = false; L.save(); setTimeout(() => U.toast(L.t('Kamera latar dimatikan untuk elak MatLex tertutup sendiri. Boleh hidupkan semula di Settings › Kamera.'), 9000), 2500); }
    if (L.stt.wakeEngine() === 'offline' && !L.S.wakeCal && !L.S.wakeCalHinted) { L.S.wakeCalHinted = true; L.save(); setTimeout(() => U.toast(L.t('Wake word kini offline. Ajar sebutan nama di Settings › Suara supaya MatLex lebih mudah dengar.'), 8000), 1500); }
  }
  U.applyLook();
  $('start').addEventListener('click', start);
  if (L.native || L.electron || new URLSearchParams(location.search).has('autostart')) setTimeout(start, 120);
  else { const c = $('bootCover'); if (c) c.remove(); }
  window.MatLexNative.onBack = () => {
    /* tutup lapisan yang terbuka dahulu; jika tidak app ke latar dengan alarm/kamera/kompas masih hidup */
    if (U.alarmOn()) { U.stopAlarm(false); return true; }
    if (!$('confirm').hidden) { U.answerConfirm(false); return true; }
    if ($('camView').classList.contains('on')) { L.emit('camShot', 'cancel'); return true; }
    if ($('qrScan').classList.contains('on')) { $('qrScan').classList.remove('on'); return true; }
    if (!$('qiblaView').hidden) { L.qibla.close(); return true; }
    if ($('typebar').classList.contains('on')) { closeType(); return true; }
    if (!$('menu').hidden) { $('menu').hidden = true; return true; }
    if (!$('appViewer').hidden) { U.closeApp(); scheduleWake(); return true; }
    if (U.screen() !== 'home') { U.show('home'); return true; }
    if (F.hudMode) { U.setHud(false); return true; }
    /* skrin utama: tekan Kembali dua kali untuk sorok MatLex (dulu sekali tekan / leret tepi = app hilang, disangka tutup) */
    const n = Date.now();
    if (n - lastBack > 2500) { lastBack = n; U.toast(L.t('Tekan Kembali sekali lagi untuk sorok MatLex')); return true; }
    return false;
  };
  let lastBack = 0;
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !L.native) navigator.serviceWorker.register('sw.js').catch(() => {});
  window.MatLex = L; /* untuk ujian & debugging */
})();
