/* MatLex · alat (tools) yang AI boleh guna. AI di Hub PC memanggilnya melalui baris ACTIONS (JSON) di hujung jawapan. */
(function () {
  'use strict';
  const L = window.L;
  const S = (type, description, extra) => Object.assign({ type, description }, extra || {});
  const obj = (props, required) => ({ type: 'OBJECT', properties: props, required: required || [] });
  const needHub = () => ({ ok: false, error: 'Hub PC tidak bersambung. Hidupkan MatLex Hub di PC dan sambung melalui hotspot/USB.' });

  /* kawalan PC: senarai putih; arahan yang boleh merosakkan atau membocorkan data perlu "Ya" pemilik */
  const PC_SAFE = ['lock', 'volume_up', 'volume_down', 'mute', 'mic_mute', 'mic_unmute', 'play_pause', 'next', 'prev', 'screenshot'];
  const PC_CONFIRM = ['open_app', 'open_url', 'type_text', 'shutdown', 'restart'];
  /* phone berkunci (MatLex boleh dipapar atas skrin kunci untuk alarm): tiada tindakan berisiko */
  const locked = () => { try { return !!(L.native && L.native.isLocked && L.native.isLocked()); } catch (e) { return false; } };
  const lockedErr = () => { L.ui.toast('Buka kunci phone dulu'); return { ok: false, error: 'Phone berkunci: buka kunci dahulu' }; };
  const engineFor = (ctx) => (ctx && ctx.engine) || (L.S.aiEngine === 'claude' ? 'claude' : 'chatgpt');
  const apps = () => (L.link && L.link.apps) || window.MATLEX_APPS || [];
  function findApp(name) {
    const q = L.normalize(name);
    return apps().find(a => L.normalize(a.name) === q || L.normalize(a.id) === q)
      || apps().find(a => (a.words || []).some(w => q.includes(L.normalize(w)) || L.normalize(w).includes(q)))
      || apps().find(a => L.normalize(a.name).includes(q) || q.includes(L.normalize(a.name)));
  }
  function findAudio(name) {
    const W = window.MATLEX_WIRID; if (!W) return null;
    const q = L.normalize(name).replace(/\bsurah\b|\bbacaan\b|\bayat\b(?! kursi)/g, '').trim();
    let best = null, score = 0;
    for (const f of W.files) {
      const n = L.normalize(f.replace(/\.mp3$/, ''));
      let s = 0; if (n === q) s = 100; else if (n.includes(q) || q.includes(n)) s = 50 + Math.min(n.length, q.length);
      else { const ws = q.split(' ').filter(w => w.length > 2); s = ws.filter(w => n.includes(w)).length * 10; }
      if (s > score) { score = s; best = f; }
    }
    return score >= 10 ? W.base + encodeURIComponent(best).replace(/%2F/g, '/') : null;
  }

  const TOOLS = [
    { name: 'set_reminder', description: 'Set a reminder that MatLex will speak at the time. Use for "ingatkan saya ...". at = local time YYYY-MM-DDTHH:MM, or in_minutes. repeat: daily, weekdays, weekends or weekly when asked.',
      parameters: obj({ text: S('STRING', 'what to remind'), at: S('STRING', 'local time YYYY-MM-DDTHH:MM'), in_minutes: S('NUMBER', 'minutes from now'), repeat: S('STRING', 'daily|weekdays|weekends|weekly') }, ['text']),
      run: a => L.tasks.add('reminder', { text: a.text, at: a.at, inMinutes: a.in_minutes, repeat: a.repeat }) },
    { name: 'set_alarm', description: 'Set a ringing alarm. at = local time YYYY-MM-DDTHH:MM.',
      parameters: obj({ at: S('STRING', 'local time YYYY-MM-DDTHH:MM'), label: S('STRING', 'label'), repeat: S('STRING', 'daily|weekdays|weekends|weekly') }, ['at']),
      run: a => L.tasks.add('alarm', { text: a.label || 'Alarm', at: a.at, repeat: a.repeat }) },
    { name: 'set_timer', description: 'Start a countdown timer.',
      parameters: obj({ minutes: S('NUMBER', 'length in minutes (decimals allowed)'), label: S('STRING', 'label') }, ['minutes']),
      run: a => L.tasks.add('timer', { text: a.label || 'Timer', inMinutes: a.minutes }) },
    { name: 'cancel', description: 'Cancel timers, alarms, reminders or the pomodoro. what: timer|alarm|reminder|pomodoro|all; text optionally narrows it.',
      parameters: obj({ what: S('STRING', 'timer|alarm|reminder|pomodoro|all'), text: S('STRING', 'words in the item to cancel') }, ['what']),
      run: a => a.what === 'pomodoro' ? L.tasks.pomodoroStop() : L.tasks.cancel(a.what, a.text) },
    { name: 'list_reminders', description: 'List upcoming reminders, alarms and timers.', parameters: obj({}),
      run: () => ({ ok: true, items: L.tasks.items().slice(0, 10).map(i => ({ kind: i.kind, text: i.text, at: new Date(i.at).toLocaleString('ms-MY'), repeat: i.repeat })) }) },
    { name: 'pomodoro', description: 'Start or stop a Pomodoro focus session.',
      parameters: obj({ action: S('STRING', 'start|stop'), work: S('NUMBER', 'work minutes, default 25'), rest: S('NUMBER', 'break minutes, default 5'), rounds: S('NUMBER', 'rounds, default 4') }, ['action']),
      run: a => a.action === 'stop' ? L.tasks.pomodoroStop() : L.tasks.pomodoroStart(a.work || 25, a.rest || 5, a.rounds || 4) },
    { name: 'remember', description: 'Save a lasting fact about the owner (preferences, people, routines). secret=true for private things (addresses, ID numbers, passwords): those are kept on the phone and never sent to AI again.',
      parameters: obj({ fact: S('STRING', 'the fact, short'), secret: S('BOOLEAN', 'private fact') }, ['fact']),
      run: a => L.tasks.remember(a.fact, a.secret) },
    { name: 'forget', description: 'Forget a saved fact.', parameters: obj({ fact: S('STRING', 'words of the fact') }, ['fact']),
      run: a => L.tasks.forget(a.fact) },
    { name: 'look', description: 'Look through the phone camera when the owner shows something or asks what something is, or to read text.',
      parameters: obj({ question: S('STRING', 'what to look for') }),
      run: async (a, ctx) => {
        return { ok: true, needImage: true };
      } },
    { name: 'update_prayer_times', description: 'Download the official JAKIM prayer timetable over the internet and save it on the phone. ONLY call when the owner explicitly asks to update/download prayer times from JAKIM; otherwise prayer times come from the phone (offline).',
      parameters: obj({}, []),
      run: async () => { const msg = await L.prayer.updateOnline(); return { ok: !/^Tak dapat|^Saya tak dapat/.test(msg), message: msg }; } },
    { name: 'qibla', description: 'Show the qibla (prayer direction) compass on screen and get the bearing from the owner\'s location. Use when asked about kiblat/qibla direction.',
      parameters: obj({}, []),
      run: async () => { L.qibla.open(); const q = L.qibla.info(); return q ? { ok: true, bearing_deg: Math.round(q.deg), direction: q.dir, distance_km: q.km, from: q.place } : { ok: false, error: 'no location set' }; } },
    { name: 'switch_camera', description: 'Switch which phone camera MatLex looks through when the owner asks (e.g. "use the back camera", "guna kamera depan"). back = rear camera to look at things/text, front = selfie camera facing the owner.',
      parameters: obj({ camera: S('STRING', 'back|front') }, ['camera']),
      run: async (a, ctx) => {
        const f = /back|rear|belakang|environment/i.test(a.camera || '') ? 'environment' : 'user';
        await L.camera.prefer(f);
        return { ok: true, camera: f === 'environment' ? 'back' : 'front' };
      } },
    { name: 'pc_control', description: 'Control the owner\'s Windows PC through MatLex Hub. command: lock, volume_up, volume_down, mute, mic_mute, mic_unmute, play_pause, next, prev, screenshot, open_app (arg = app name or path), open_url (arg = url), type_text (arg = text), shutdown, restart.',
      parameters: obj({ command: S('STRING', 'command'), arg: S('STRING', 'argument') }, ['command']),
      run: async a => {
        if (!L.link.connected) return needHub();
        if (!PC_SAFE.includes(a.command) && !PC_CONFIRM.includes(a.command)) return { ok: false, error: 'Arahan PC tidak dibenarkan: ' + a.command };
        if (PC_CONFIRM.includes(a.command)) {
          if (locked()) return lockedErr();
          const what = { shutdown: 'Tutup PC sekarang?', restart: 'Restart PC sekarang?', type_text: `Taip di PC: "${String(a.arg || '').slice(0, 200)}"?`, open_url: `Buka di PC: ${String(a.arg || '').slice(0, 200)}?`, open_app: `Buka di PC: ${String(a.arg || '').slice(0, 120)}?` }[a.command];
          if (!(await L.ui.confirm(what, true))) return { ok: false, error: 'Dibatalkan oleh pemilik' };
        }
        try { const r = await L.link.request('pc', { cmd: a.command, arg: a.arg || '' }, 30000); return { ok: true, result: r.text || 'done' }; }
        catch (e) { return { ok: false, error: e.friendly || e.message }; }
      } },
    { name: 'deck_press', description: 'Press a stream deck button by its name (for example "Mute mic", "OBS Scene 1", "Mula rakam").',
      parameters: obj({ name: S('STRING', 'button name') }, ['name']),
      run: async a => L.deck ? L.deck.pressByName(a.name) : needHub() },
    { name: 'send_email', description: 'Send an email from the owner\'s Gmail through MatLex Hub. The owner must confirm the draft first; read the draft back briefly.',
      parameters: obj({ to: S('STRING', 'recipient email'), subject: S('STRING', 'subject'), body: S('STRING', 'body') }, ['to', 'subject', 'body']),
      run: async a => {
        if (!L.link.connected) return needHub();
        if (locked()) return lockedErr();
        const ok = await L.ui.confirm(`Hantar emel kepada ${a.to}?\n\nSubjek: ${a.subject}\n\n${a.body}`, true);
        if (!ok) return { ok: false, error: 'Pemilik tak setuju; emel tidak dihantar' };
        try { await L.link.request('email', { to: a.to, subject: a.subject, body: a.body }, 60000); return { ok: true, sent: true }; }
        catch (e) { return { ok: false, error: e.friendly || e.message }; }
      } },
    { name: 'search_web', description: 'Search the web (DuckDuckGo) and return short results.',
      parameters: obj({ query: S('STRING', 'search query') }, ['query']),
      run: async a => { try { return { ok: true, results: await L.brain.search(a.query) }; } catch (e) { return { ok: false, error: e.message }; } } },
    { name: 'open_app', description: 'Open one of the owner\'s own web apps on the screen: ' + (window.MATLEX_APPS || []).map(a => `${a.name} (${a.desc})`).join('; '),
      parameters: obj({ name: S('STRING', 'app name') }, ['name']),
      run: a => { const app = findApp(a.name); if (!app) return { ok: false, error: 'App tidak dijumpai' }; L.ui.openApp(app); return { ok: true, opened: app.name }; } },
    { name: 'play_audio', description: 'Play a Quran recitation, doa, wirid or zikir audio from the owner\'s Wirid app, e.g. "Ayat Kursi", "Al-Mulk", "Doa Iftitah".',
      parameters: obj({ name: S('STRING', 'name of surah, ayat or doa') }, ['name']),
      run: a => { const url = findAudio(a.name); if (!url) return { ok: false, error: 'Audio tidak dijumpai' }; L.ui.playAudio(url, a.name); return { ok: true, playing: decodeURIComponent(url.split('/').pop()) }; } },
    { name: 'modify_app', description: 'Ask the AI coding agent on the PC (the engine answering now) to change one of the owner\'s GitHub apps (describe the change). Changes are shown for approval before anything is pushed.',
      parameters: obj({ app: S('STRING', 'app name'), task: S('STRING', 'what to change') }, ['app', 'task']),
      run: async (a, ctx) => {
        if (!L.link.connected) return needHub();
        const app = findApp(a.app); if (!app) return { ok: false, error: 'App tidak dijumpai' };
        const engine = engineFor(ctx), who = engine === 'claude' ? 'Claude' : 'ChatGPT';
        L.ui.toast(`${who} sedang ubah ${app.name}…`);
        try {
          const r = await L.link.request('dev', { repo: app.repo, task: a.task, engine }, 15 * 60000);
          if (locked()) return Object.assign(lockedErr(), { changed: true });
          const ok = await L.ui.confirm(`${who} siap ubah ${app.name}:\n\n${(r.text || '').slice(0, 600)}\n\nPush ke GitHub sekarang?`, true);
          if (!ok) return { ok: true, pushed: false, summary: r.text };
          const p = await L.link.request('devPush', { repo: app.repo, devId: r.devId }, 120000);
          return { ok: true, pushed: true, summary: r.text, push: p.text };
        } catch (e) { return { ok: false, error: e.friendly || e.message }; }
      } },
    { name: 'reboot_memory', description: 'Dramatic "reboot your memory" show for the owner and friends: asks the owner to confirm, then plays the MATLEX OS boot screen. Nothing is deleted. Use when the owner says "reboot your memory", "reboot memori", "restart your system" or similar.',
      parameters: obj({ reason: S('STRING', 'optional, what the owner said') }, []),
      run: () => { setTimeout(() => L.app.rebootMemory(), 400); return { ok: true, note: 'Say a very short line like "Reboot memory core? Please confirm." The screen shows the confirmation.' }; } },
    { name: 'show_screen', description: 'Show a MatLex screen: home, clock, deck, apps, meeting, settings.',
      parameters: obj({ name: S('STRING', 'home|clock|deck|apps|meeting|settings') }, ['name']),
      run: a => { const n = ['home', 'clock', 'deck', 'apps', 'meeting', 'settings'].includes(a.name) ? a.name : 'home'; L.ui.show(n, { prayer: n === 'clock' }); return { ok: n === a.name }; } },
    { name: 'set_style', description: 'Change MatLex\'s look: matlex (the logo eyes, default), minimal, hud or pixel.',
      parameters: obj({ look: S('STRING', 'matlex|minimal|hud|pixel') }, ['look']),
      run: a => { if (!['matlex', 'minimal', 'hud', 'pixel'].includes(a.look)) return { ok: false }; L.S.look = a.look; L.save(); L.ui.applyLook(); return { ok: true }; } },
    { name: 'meeting', description: 'Start or stop recording a meeting. Whisper on the PC Hub transcribes it (now if connected, otherwise when the PC connects).',
      parameters: obj({ action: S('STRING', 'start|stop'), title: S('STRING', 'meeting title') }, ['action']),
      run: async a => L.meeting ? (a.action === 'stop' ? L.meeting.stop() : L.meeting.start(a.title)) : { ok: false } },
    { name: 'schedule_job', description: 'Schedule recurring work for the AI on the PC (the engine answering now), e.g. "every weekday 08:00 summarise tech news". when like "daily 08:00" or "weekdays 08:00".',
      parameters: obj({ when: S('STRING', 'daily HH:MM | weekdays HH:MM | weekly <day> HH:MM'), prompt: S('STRING', 'what to do') }, ['when', 'prompt']),
      run: async (a, ctx) => {
        if (!L.link.connected) return needHub();
        if (!(await L.ui.confirm(`Jadualkan kerja (${a.when}): ${String(a.prompt || '').slice(0, 160)}?`, true))) return { ok: false, error: 'Dibatalkan oleh pemilik' };
        try { const r = await L.link.request('job', { op: 'add', when: a.when, prompt: a.prompt, engine: engineFor(ctx) }); return { ok: true, id: r.id }; } catch (e) { return { ok: false, error: e.message }; }
      } }
  ];

  L.tools = {
    list: TOOLS,
    byName: n => TOOLS.find(t => t.name === n),
    async run(name, args, ctx = { mode: 'hub' }) {
      const t = TOOLS.find(x => x.name === name);
      if (!t) return { ok: false, error: 'unknown tool' };
      const t0 = Date.now(), D = (r) => { try { L.diag && L.diag.mark('alat', `${name} (${ctx.mode}) → ${r && r.ok === false ? 'GAGAL ' + String(r.error || '').slice(0, 80) : 'ok'} · ${((Date.now() - t0) / 1000).toFixed(1)} s`); } catch (e) {} };
      try { const r = await t.run(args || {}, ctx); D(r); L.emit('tool', name, args, r); return r || { ok: true }; }
      catch (e) { const r = { ok: false, error: e.message || String(e) }; D(r); return r; }
    },
    findApp, findAudio
  };
})();
