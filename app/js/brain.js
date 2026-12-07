/* MatLex · otak: arahan pantas tempatan & bank jawapan offline, kemudian ChatGPT (atau Claude bila diminta) melalui Hub PC. */
(function () {
  'use strict';
  const L = window.L;
  const EMO_TAGS = ['happy', 'laugh', 'excited', 'love', 'surprised', 'thinking', 'sad', 'angry', 'shy', 'confused', 'sleepy', 'wink', 'neutral'];
  const PERSONALITY = {
    campur: 'Your mood adapts: usually cheerful and playful, calm and gentle when the owner seems tired, sad or serious, and now and then cheeky with light friendly teasing.',
    ceria: 'You are cheerful, upbeat and funny, love light jokes and get excited easily.',
    tenang: 'You are calm, polite and gentle, like a thoughtful personal assistant.',
    nakal: 'You are cheeky and witty, tease the owner a little (never mean) with playful comebacks, but always help properly.'
  };
  /* BM/English guna huruf Latin; teks yang kebanyakannya tulisan lain = salah dengar */
  /* tulisan bukan Latin/Arab: Cina, Jepun, Korea, India, Thai */
  const FOREIGN = /[\u0900-\u0dff\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]{2,}/;
  const ASKED_LANG = /\b(cina|mandarin|chinese|tamil|hindi|jepun|japanese|korea|korean|thai|terjemah\w*|translate|translation)\b/i;
  const latinish = (s) => { const letters = String(s || '').match(/\p{L}/gu) || []; if (!letters.length) return true; const lat = String(s).match(/[A-Za-z\u00C0-\u024F]/g) || []; return lat.length / letters.length >= 0.8; };
  let history = L.store.get('history', []).filter(m => m && latinish(m.content) && !(L.tasks && L.tasks.hasSecret(m.content)));
  const saveHistory = () => { while (history.length > 20) history.shift(); while (history.length && history[0].role !== 'user') history.shift(); L.store.set('history', history); };

  function context() {
    const now = new Date(), lines = [];
    lines.push(`Now: ${L.fmtDate(now)} ${L.fmtTime(now)} (${L.tz()}).`);
    if (L.S.cityLabel || L.S.city) lines.push(`Owner location: ${L.S.cityLabel || L.S.city}, Malaysia.`);
    if (L.weather.now) lines.push(`Weather: ${L.weather.now.prompt}.`);
    if (L.prayer.ready) { lines.push(`Prayer times today (${L.prayer.zone}): ${L.prayer.summary()}.`); const n = L.prayer.next(); if (n) lines.push(`Next prayer: ${n.name} at ${L.fmtTime(new Date(n.at))}.`); }
    const items = L.tasks.items().slice(0, 6);
    if (items.length) lines.push('Upcoming: ' + items.map(i => `${i.kind} "${i.text}" ${new Date(i.at).toLocaleString('ms-MY')}${i.repeat ? ' (' + i.repeat + ')' : ''}`).join('; ') + '.');
    const p = L.tasks.pomodoro(); if (p) lines.push(`Pomodoro running: ${p.phase}, round ${p.round}/${p.rounds}, ends ${L.fmtTime(new Date(p.endsAt))}.`);
    const f = L.tasks.promptFacts(); if (f) lines.push('Things you remember about the owner:\n' + f);
    if (L.link.connected) {
      lines.push(`PC hub "${L.link.hubName}" is connected.`);
      if (L.link.stats) lines.push(`PC: CPU ${L.link.stats.cpu}%, RAM ${L.link.stats.ram}%${L.link.stats.battery != null ? ', battery ' + L.link.stats.battery + '%' : ''}.`);
      if (L.link.media && L.link.media.title) lines.push(`Playing on PC: ${L.link.media.title}${L.link.media.artist ? ' - ' + L.link.media.artist : ''}.`);
    } else lines.push('PC hub is NOT connected (PC tools unavailable).');
    if (L.deck) { const names = L.deck.names(); if (names.length) lines.push('Deck buttons: ' + names.join(', ') + '.'); }
    return lines.join('\n');
  }

  function systemPrompt() {
    const who = L.S.userName ? ` named ${L.S.userName}` : '';
    const base = [
      `You are ${L.S.botName}, a small desk companion robot living in the owner's phone. MATLEX stands for "Modular Adaptive Thinking, Learning & Execution". You were designed by Aziz Mohamad. Your face is your animated logo.`,
      `If the owner says "activate", "MatLex activate", "MatLex online" or "bangun MatLex", reply with exactly: "${activationLine()}"`,
      `You chat with your owner${who}, answer questions, look things up and help with daily life, prayer times, reminders and the owner's PC.`,
      `Personality: ${PERSONALITY[L.S.personality] || PERSONALITY.campur}`,
      'Language: reply in the language mix the owner uses: casual Malaysian Malay, English, or a natural mix of both (use Mandarin, Tamil or another language ONLY when the owner explicitly asks for a translation or for words in that language; never because speech recognition produced odd words). Use Malaysian Malay words and spelling, never Indonesian.' + (L.S.uiLang === 'en' ? ' The owner chose an English interface, so default to English when unsure.' : ''),
      'Replies are spoken aloud: keep them short (1 to 3 sentences, about 60 words at most unless asked for detail), plain text, no markdown, no lists, no emoji, no URLs. Say numbers and times naturally.',
      'When asked to do something, acknowledge briefly ("Beres!", "Okay bos!") and say in one short sentence what you did.',
      'Only claim you did something (set a reminder, controlled the PC, sent an email) when the tool result says it worked.',
      context()
    ];
    {   // AI berjalan di Hub PC (Codex / Claude Code): alat melalui baris ACTIONS
      base.push('You run inside MatLex Hub on the owner\'s PC, but you are talking to the owner through the phone robot: do NOT edit files or run commands on the PC unless the owner asks for PC work; use the ACTIONS line for phone tools.');
      base.push(`Start every reply with exactly one emotion tag from: ${EMO_TAGS.map(e => '[' + e + ']').join(' ')}.`);
      base.push('To use a tool, end your reply with ONE final line exactly like: ACTIONS: [{"tool":"set_reminder","args":{"text":"ambil barang","at":"2026-12-05T17:00"}}]. Only add that line when a tool is needed. Available tools:\n' +
        L.tools.list.map(t => `- ${t.name}: ${t.description} args: ${Object.keys(t.parameters.properties).join(', ') || 'none'}`).join('\n'));
      base.push('For current facts (news, prices, schedules) use the search_web tool or your own web search if you have one.');
    }
    return base.join('\n');
  }

  /* ---------------- AI: ChatGPT (Codex) & Claude (Claude Code), kedua-duanya melalui Hub PC ---------------- */
  const ENGINE_NAME = { chatgpt: 'ChatGPT', claude: 'Claude' };
  async function hubAi(engine, messages, system, imageB64) {
    if (!L.link.connected) throw { code: 'nopc' };
    const convo = messages.filter(m => !L.tasks.hasSecret(m.content)).slice(-8).map(m => `${m.role === 'user' ? 'Owner' : (L.S.botName || 'MatLex')}: ${m.content}`).join('\n');
    let r;
    try { r = await L.link.request('ai', { engine, system, prompt: convo, image: imageB64 || null }, 320000); }   // Hub beri AI sehingga 300 s (skill/carian)
    catch (e) { const m = e && e.message; throw { code: m === 'timeout' ? 'timeout' : m === 'hub-offline' ? 'nopc' : (e && e.code) || 'server', engine, detail: e && (e.friendly || m) }; }
    if (r && r.error) throw { code: r.code || 'server', engine, detail: r.error };
    L.usage(engine);
    return (r && r.text) || '';
  }
  /* ---------------- tafsir jawapan ---------------- */
  function parseReply(raw) {
    let text = raw || '', actions = [];
    const m = text.match(/(?:```\w*\s*)?ACTIONS:\s*(\[[\s\S]*\])\s*(?:```)?\s*$/);
    let broken = false;
    if (m) { try { actions = JSON.parse(m[1]); } catch (e) { actions = []; broken = true; L.diag && L.diag.mark('ai: ACTIONS rosak', m[1].slice(0, 80)); } text = text.slice(0, m.index); }
    let emotion = 'neutral';
    const em = text.match(/^\s*\[(\w+)\]/); if (em && EMO_TAGS.includes(em[1].toLowerCase())) emotion = em[1].toLowerCase();
    text = text.replace(/\[(\w+)\]/g, (all, w) => EMO_TAGS.includes(w.toLowerCase()) ? '' : all)
      .replace(/https?:\/\/\S+/g, '').replace(/[*_#`>]/g, '').replace(/\s+/g, ' ').trim();
    return { text, emotion, broken, actions: Array.isArray(actions) ? actions.filter(a => a && a.tool) : [] };
  }

  /* ---------------- arahan pantas (tanpa AI, juga offline) ---------------- */
  function parseClock(h, m, part) {
    h = parseInt(h, 10); m = parseInt(m || '0', 10);
    if (part) {
      part = part.toLowerCase();
      if (/tengah ?malam/.test(part)) { if (h === 12) h = 0; }
      else { if (/petang|malam|pm/.test(part) && h < 12) h += 12; if (/tengah ?hari/.test(part) && h < 11) h += 12; if (/pagi|am/.test(part) && h === 12) h = 0; if (/malam/.test(part) && h === 12) h = 0; }
    }
    else if (h < 7) h += 12;
    const d = new Date(); d.setHours(h, m, 0, 0); if (d.getTime() < Date.now()) d.setDate(d.getDate() + 1);
    return d.getTime();
  }
  /* ayat "online" MatLex (ketika mula dan bila diaktifkan) */
  function activationLine() {
    const n = (L.S.userName || '').trim();
    return `Assalamualaikum${n ? ' ' + n : ''}. ${String(L.S.botName || 'MatLex').toUpperCase()} is online. All systems operational.`;
  }
  const ACTIVATE = /^(?:(?:hey|hei|ok|okay)\s+)?(?:matlex[,.!]?\s*)?(?:activate|aktifkan|aktif|online|system online|systems online|bangun|wake up|power up|boot up)(?:\s+matlex)?[.!]?$/i;
  function local(text) {
    const t = text.toLowerCase().trim();
    let m;
    /* tukar AI: "guna Claude" / "tukar ke ChatGPT" */
    if ((m = stripName(text).match(SWITCH))) {
      L.S.aiEngine = engineOf(m[1] || m[2]); L.save(); L.emit('aiEngine', L.S.aiEngine); onceNext = null;
      return { text: L.S.aiEngine === 'claude' ? 'Okay, saya guna Claude sekarang. Sebut "tukar ke ChatGPT" untuk tukar balik.' : 'Okay, saya guna ChatGPT sekarang.', emotion: 'happy' };
    }
    /* "guna Claude" tanpa soalan: soalan seterusnya sahaja */
    if ((m = stripName(text).match(ONCE_ALONE))) {
      if (!L.link.connected) return { text: friendly({ code: 'nopc' }), emotion: 'sad' };
      onceNext = engineOf(m[1]);
      return { text: onceNext === 'claude' ? 'Okay, soalan seterusnya saya tanya Claude. Apa soalannya?' : 'Okay, soalan seterusnya saya tanya ChatGPT. Apa soalannya?', emotion: 'happy', keepOnce: true };
    }
    if (ACTIVATE.test(t.replace(new RegExp('^' + L.normalize(L.S.botName || 'matlex') + '\\b[, ]*'), 'matlex '))) return { text: activationLine(), emotion: 'excited', activate: true };
    if (/\b(reboot|restart|reset)\s+(your\s+|ur\s+|semula\s+)?(memory|memori|system|sistem|otak|brain)\b|\breboot\s+(diri|awak|kau)\b/.test(t)) {
      setTimeout(() => L.app.rebootMemory(), 60);
      return { text: '', emotion: 'surprised', silent: true };
    }
    /* waktu solat: internet hanya bila diarah */
    if (/\b(kemas\s*kini|update|muat(\s+turun)?|ambil|dapatkan|refresh|segarkan)\b.*\b(waktu\s+)?solat\b|\bwaktu\s+solat\b.*\b(jakim|rasmi|online|internet)\b|\bupdate\s+prayer\s+times?\b/.test(t)) {
      L.prayer.updateOnline().then(msg => { msg = L.t(msg); L.ui.toast && L.ui.toast(msg, 5000); L.tts.speak(msg); })
        .catch(e => { L.diag && L.diag.mark('solat: kemas kini gagal', String(e && e.message || e)); const m = L.t('Gagal kemas kini waktu solat. Cuba lagi bila ada internet.'); L.ui.toast && L.ui.toast(m, 5000); L.tts.speak(m); });
      return { text: 'Okay, saya muat waktu solat rasmi JAKIM sekarang.', emotion: 'happy' };
    }
    /* status sambungan Hub PC: "dah connect ke PC belum?", "is the PC connected?" → jawab status sebenar (dulu bank offline beri cara pair) */
    const PCW = '(?:pc|hub|komputer|computer|laptop|pisi)', CONW = '(?:connect(?:ed)?|konek|sambung|bersambung|disambung|pair(?:ed)?)';
    const PCST = new RegExp(`\\b${CONW}\\s+(?:(?:ke|dengan|ngan|to|with|kat|pada|the|belum|dah|lagi|yet|already|matlex)\\s+){0,3}${PCW}\\b|\\b${PCW}\\s+(?:(?:dah|sudah|ke|is|tak|belum|masih|still|awak|kau|kita|already)\\s+){0,2}(?:${CONW}|online)\\b`);
    if (PCST.test(t) && /\b(dah|sudah|belum|ke|tak|ka|kah|is|are|yet|still|status|masih|tau|tahu)\b|\?/.test(t) && !/\b(macam\s+mana|camne|cara|how\s+(to|do|can)|bagaimana|tolong\s+sambung|putus(kan)?|disconnect)\b/.test(t)) {
      const K = L.link, name = K.hubName || (L.S.hub && L.S.hub.name) || 'PC';
      if (K.connected) return { text: `Ya, dah bersambung dengan Hub PC ${name}.`, emotion: 'happy' };
      if (L.S.hub && L.S.hub.token) return { text: 'Belum. Saya cuba sambung ke Hub PC tapi tak dapat. Pastikan MatLex Hub dibuka di PC dan phone guna hotspot PC atau WiFi yang dipercayai.', emotion: 'sad' };
      return { text: 'Belum. Phone ini belum di-pair dengan PC. Buka MatLex Hub di PC, kemudian Settings › Hub PC › Pair dengan PC dan imbas QR.', emotion: 'neutral' };
    }
    /* arah kiblat (kiraan dalam phone, tanpa internet) */
    if (/\b(arah\s+)?kiblat\b|\bqibla\b|\bqiblah\b/.test(t)) { setTimeout(() => L.qibla.open(), 300); return { text: L.qibla.text(), emotion: 'happy' }; }
    /* kamera depan/belakang: "guna kamera belakang", "use the back camera", "tukar kamera"; "tengok belakang, ini apa?" terus ke AI */
    const CAM_BACK = /\b(?:(?:guna|pakai|tukar\s+ke|buka|on)\s+kamera\s+belakang|kamera\s+belakang|tengok\s+(?:guna\s+)?belakang|(?:use|switch\s+to|open)\s+(?:the\s+)?(?:back|rear)\s+camera|(?:back|rear)\s+camera)\b/;
    const CAM_FRONT = /\b(?:(?:guna|pakai|tukar\s+ke|buka|on)\s+kamera\s+depan|kamera\s+depan|(?:use|switch\s+to|open)\s+(?:the\s+)?(?:front|selfie)\s+camera|(?:front|selfie)\s+camera)\b/;
    const CAM_FLIP = /\b(?:tukar|pusing|terbalikkan)\s+kamera\b|\b(?:switch|flip)\s+(?:the\s+)?camera\b/;
    if (CAM_BACK.test(t) || CAM_FRONT.test(t) || CAM_FLIP.test(t)) {
      const f = CAM_BACK.test(t) ? 'environment' : CAM_FRONT.test(t) ? 'user' : (L.camera.preferred() === 'user' ? 'environment' : 'user');
      L.camera.prefer(f);
      if (/(ini apa|apa (ni|ini|tu|itu)|apakah ini|what(?:'s| is) (this|that)|tengok ni|baca (ni|ini|tulisan)|read this)/.test(t)) return null;   // terus ambil gambar melalui AI
      return { text: f === 'environment' ? 'Okay, kamera belakang. Tanya "ini apa?" bila dah sedia.' : 'Okay, kamera depan.', emotion: 'happy' };
    }
    /* ingatan rahsia: kekal dalam phone, tidak ke AI, Hub atau log */
    const s0 = stripName(text).replace(/^(?:boleh\s+tak\s+|tolong\s+|please\s+|can\s+you\s+)+/i, '');
    if ((m = s0.match(/^(?:ingat|simpan)(?:kan)?\s+(?:ini\s+|yang\s+ini\s+)?(?:secara\s+)?(?:sebagai\s+)?rahsia(?:\s+ya)?[,:.]?\s+(?:yang\s+|bahawa\s+)?(.{3,})$/i) || s0.match(/^remember\s+(?:this\s+)?(?:secretly|as\s+(?:a\s+)?secret|(?:a\s+)?secret)[,:.]?\s+(?:that\s+)?(.{3,})$/i) || s0.match(/^(?:ini\s+)?rahsia[,:]\s+(?:ingat\s+)?(.{3,})$/i))) {
      L.tasks.remember(m[1], true);
      return { text: /^remember/i.test(s0) ? 'Saved secretly on this phone. It will never be sent to any AI.' : 'Disimpan secara rahsia dalam phone ini. Ia tak akan dihantar ke mana-mana AI.', emotion: 'wink', private: true };
    }
    /* ada kata "rahsia/secret" + "ingat/simpan" tapi bentuk ayat tak dikenali: jangan hantar ke AI */
    if (/\b(rahsia|secret(?:ly)?)\b/i.test(s0) && /\b(ingat|simpan|remember|save|store)\b/i.test(s0)) {
      return { text: 'Untuk simpan rahsia, sebut: "ingat rahsia, ..." diikuti fakta itu. Ayat tadi tak saya hantar ke mana-mana AI.', emotion: 'neutral', private: true };
    }
    /* kamera: "ini apa?" / "what is this?" bila PC bersambung → AI (alat look), bukan bank jawapan */
    if (L.link.connected && /^(?:ini apa|apa (?:ni|ini|tu|itu)|apakah ini|benda apa (?:ni|ini)|what(?:'s| is) (?:this|that)|tengok (?:ni|ini)|baca (?:ni|ini|tulisan ini)|read this)\b[?.! ]*(?:ya|ye)?[?.! ]*$/i.test(stripName(text))) return { look: true };
    /* cuaca (Open-Meteo dalam phone, tanpa PC): soalan ringkas tentang bandar sendiri sahaja; bandar lain → AI */
    const wq = L.normalize(stripName(text));
    if (/^(?:(?:hari ni|hari ini|esok)\s+)?(?:(?:macam mana|bagaimana|camne|apa|what s the|what is the|how s the|how is the|what s|what is)\s+)?(?:cuaca|weather|ramalan cuaca|weather forecast)(?:\s+(?:like|hari ni|hari ini|harini|sekarang|today|now|esok|tomorrow|macam mana|bagaimana|camne|apa|macam ni))*$|^(?:hari ni|hari ini|esok|today|tomorrow)?\s*(?:nak hujan tak|hujan tak|akan hujan tak|will it rain(?: today| tomorrow)?)(?:\s+(?:hari ni|hari ini|esok|today|tomorrow))?$/.test(wq)) {
      const w = L.weather && L.weather.now;
      if (w && w.ts && Date.now() - w.ts < 6 * 3600000) {
        const en = L.S.uiLang === 'en', tmr = /\b(esok|tomorrow)\b/.test(wq) && w.tomorrow;
        const place = w.place ? (en ? ` in ${w.place}` : ` di ${w.place}`) : '';
        const text = tmr
          ? (en ? `Tomorrow${place}: ${L.t(w.tomorrow.desc).toLowerCase()}, ${w.tomorrow.min}–${w.tomorrow.max}°C, ${w.tomorrow.rain}% chance of rain.` : `Esok${place}: ${w.tomorrow.desc.toLowerCase()}, ${w.tomorrow.min}–${w.tomorrow.max}°C, peluang hujan ${w.tomorrow.rain}%.`)
          : (en ? `Right now${place}: ${w.temp}°C, ${L.t(w.desc).toLowerCase()}. Today ${w.min}–${w.max}°C, ${w.rain}% chance of rain.` : `Sekarang${place}: ${w.short}. Hari ini ${w.min}–${w.max}°C, peluang hujan ${w.rain}%.`);
        return { text, emotion: (tmr ? w.tomorrow.rain : w.rain) >= 60 ? 'neutral' : 'happy' };
      }
      if (!L.link.connected && L.online && L.online()) L.weather.load(true);   // cuba ambil untuk soalan seterusnya
    }
    if (/(pukul berapa|jam berapa|what time is it|what's the time)/.test(t)) return { text: `Sekarang pukul ${L.fmtTime12(new Date())}.`, emotion: 'happy' };
    if (/(hari ni hari apa|hari ini hari apa|tarikh hari ini|tarikh hari ni|what day is it|what'?s the date)/.test(t)) return { text: `Hari ini ${L.fmtDate(new Date())}.`, emotion: 'happy' };
    /* kad waktu solat di skrin jam: disorok, papar bila diminta (30 s) */
    if (/\b(sorok|sembunyi|tutup|hide|buang)\b.*\b(waktu solat|prayer times?)\b/.test(t)) { L.emit('hidePrayer'); return { text: 'Okay, waktu solat disorok.', emotion: 'happy' }; }
    if (/\b(tunjuk|papar|paparkan|show|display|keluarkan|buka)\b.*\b(waktu solat|prayer times?)\b/.test(t)) {
      L.emit('showPrayer');
      if (!L.prayer.ready) return { text: 'Ini waktu solat. Data sedang dimuatkan.', emotion: 'happy' };
      const n = L.prayer.next(); return { text: `Waktu solat hari ini: ${L.prayer.summary()}.${n ? ` Seterusnya ${n.name}, dalam ${L.fmtDur(n.at - Date.now())}.` : ''}`, emotion: 'happy' };
    }
    if ((m = t.match(/(?:bila|pukul berapa)\s+(?:waktu\s+)?(subuh|zohor|zuhur|asar|maghrib|isyak|isya|jumaat)/)) || /waktu solat/.test(t)) {
      if (!L.prayer.ready) return null;
      if (!m) { const n = L.prayer.next(); return { text: `Waktu solat hari ini: ${L.prayer.summary()}.${n ? ` Seterusnya ${n.name}, dalam ${L.fmtDur(n.at - Date.now())}.` : ''}`, emotion: 'happy' }; }
      const want = m[1].replace('zuhur', 'zohor').replace('isya', 'isyak').replace('isyakk', 'isyak');
      const p = L.prayer.today.find(x => L.normalize(x.name) === want || (want === 'jumaat' && x.key === 'dhuhr') || (want === 'zohor' && x.key === 'dhuhr'));
      if (p) return { text: `${p.name} hari ini pukul ${L.fmtTime(new Date(p.at))}.`, emotion: 'happy' };
    }
    if ((m = t.match(/(?:set\s+)?(?:timer|pemasa)\s+(\d+(?:[.,]\d+)?)\s*(minit|min|minutes?|saat|seconds?)/)) || (m = t.match(/(\d+(?:[.,]\d+)?)\s*(minit|min|minutes?|saat|seconds?)\s+(?:timer|pemasa)/))) {
      const n = parseFloat(m[1].replace(',', '.')), mins = /saat|sec/.test(m[2]) ? n / 60 : n;
      L.tasks.add('timer', { text: 'Timer', inMinutes: mins });
      return { text: `Beres! Timer ${m[1]} ${/saat|sec/.test(m[2]) ? 'saat' : 'minit'} bermula.`, emotion: 'happy' };
    }
    if ((m = t.match(/^(?:tolong\s+)?ingatkan\s+(?:saya|aku)\s+(.+?)\s+dalam\s+(\d+)\s*(minit|min|jam)/))) {
      const mins = parseInt(m[2], 10) * (m[3] === 'jam' ? 60 : 1);
      L.tasks.add('reminder', { text: m[1], inMinutes: mins });
      return { text: `Okay, saya ingatkan awak ${m[1]} dalam ${m[2]} ${m[3] === 'jam' ? 'jam' : 'minit'}.`, emotion: 'happy' };
    }
    if ((m = t.match(/^(?:tolong\s+)?ingatkan\s+(?:saya|aku)\s+(.+?)\s+(?:pukul|jam)\s+(\d{1,2})(?:[:.](\d{2}))?\s*(pagi|tengah ?hari|petang|malam|am|pm)?\s*$/))) {
      const at = parseClock(m[2], m[3], m[4]); L.tasks.add('reminder', { text: m[1], at });
      return { text: `Beres! Saya ingatkan ${m[1]} pukul ${L.fmtTime12(new Date(at))}.`, emotion: 'happy' };
    }
    /* batal: mesti arahan (di awal ayat), bukan sebarang ayat yang ada "buang semua …" */
    if ((m = t.match(/^(?:matlex[, ]+)?(?:tolong\s+)?(?:batal(?:kan)?|cancel|padam(?:kan)?|hentikan|stop)\s+(?:semua\s+)?(timer|pemasa|alarm|peringatan|reminder|pomodoro)(?:\s+(?:pukul|jam|at)\s+(\d{1,2})(?:[:.](\d{2}))?\s*(pagi|tengah ?hari|petang|malam|am|pm)?)?\b/) || t.match(/^(?:matlex[, ]+)?(?:tolong\s+)?(?:batal(?:kan)?|cancel)\s+(semua)\s*$/))) {
      const map = { pemasa: 'timer', peringatan: 'reminder', semua: 'all' }, w = map[m[1]] || m[1];
      if (m[2] && w !== 'pomodoro' && w !== 'all') {   // "batal alarm pukul 7": hanya yang pada jam itu
        const at = new Date(parseClock(m[2], m[3], m[4] || (parseInt(m[2], 10) < 12 ? 'pagi' : '')));
        const hit = L.tasks.items().filter(i => i.kind === w && new Date(i.at).getHours() === at.getHours() && new Date(i.at).getMinutes() === at.getMinutes());
        hit.forEach(i => L.tasks.remove(i.id));
        return { text: hit.length ? `Okay, ${hit.length} ${m[1]} pukul ${L.fmtTime12(at)} dibatalkan.` : `Tiada ${m[1]} pukul ${L.fmtTime12(at)}.`, emotion: 'neutral' };
      }
      const r = w === 'pomodoro' ? L.tasks.pomodoroStop() : L.tasks.cancel(w);
      return { text: `Okay, dah batal${r.cancelled != null ? ' ' + r.cancelled : ''}.`, emotion: 'neutral' };
    }
    /* "alarm 10 minit (lagi)" = alarm dalam 10 minit, bukan pukul 10 */
    if ((m = t.match(/(?:set\s+)?alarm\s+(?:dalam\s+)?(\d+(?:[.,]\d+)?)\s*(minit|min|minutes?|jam|hours?)\b/))) {
      const n = parseFloat(m[1].replace(',', '.')), mins = /jam|hour/.test(m[2]) ? n * 60 : n;
      L.tasks.add('alarm', { text: 'Alarm', inMinutes: mins });
      return { text: `Alarm dalam ${m[1]} ${/jam|hour/.test(m[2]) ? 'jam' : 'minit'} dah set.`, emotion: 'happy' };
    }
    if ((m = t.match(/(?:kejutkan|bangunkan)\s+(?:saya|aku)\s+(?:pukul|jam)\s+(\d{1,2})(?:[:.](\d{2}))?\s*(pagi|tengah ?hari|petang|malam|am|pm)?/) || t.match(/(?:set\s+)?alarm\s+(?:pukul|jam)?\s*(\d{1,2})(?:[:.](\d{2}))?\s*(pagi|tengah ?hari|petang|malam|am|pm)?/))) {
      const at = parseClock(m[1], m[2], m[3] || (parseInt(m[1], 10) < 12 ? 'pagi' : '')); L.tasks.add('alarm', { text: 'Alarm', at });
      return { text: `Alarm pukul ${L.fmtTime12(new Date(at))} dah set.`, emotion: 'happy' };
    }
    if ((m = t.match(/tukar\s+(?:gaya|rupa|style)\s+(?:ke\s+)?(matlex|minimal|hud|pixel|piksel)/))) {
      L.S.look = m[1] === 'piksel' ? 'pixel' : m[1]; L.save(); L.ui.applyLook();
      return { text: 'Macam mana rupa baru saya?', emotion: 'excited' };
    }
    if ((m = t.match(/^(?:tolong\s+)?buka\s+(?:app\s+)?(.+)$/))) {
      const app = L.tools.findApp(m[1]); if (app) { L.ui.openApp(app); return { text: `Buka ${app.name}.`, emotion: 'happy' }; }
    }
    if ((m = t.match(/^(?:tolong\s+)?(?:bacakan|mainkan|pasang)\s+(.+)$/))) {
      const url = L.tools.findAudio(m[1]); if (url) { L.ui.playAudio(url, m[1]); return { text: '', emotion: 'love', silent: true }; }
    }
    /* butang "Ini apa?" disebut dengan suara: terus ke AI (alat look → kamera), bukan tekan butang (ia tanya semula & diabaikan kerana sibuk) */
    if (L.deck) { const b = L.deck.match(t); if (b && b.id !== 'matlex:look') { L.deck.press(b); return { text: `${L.t(b.label)}.`, emotion: 'happy' }; } }
    const secret = L.tasks.localSecretAnswer(text); if (secret) return { text: `Yang saya ingat: ${secret}.`, emotion: 'wink', private: true };
    return null;
  }

  function friendly(err) {
    const c = err && err.code, who = ENGINE_NAME[err && err.engine] || 'AI';
    if (c === 'nopc') return 'PC belum bersambung. Tanpa PC, saya boleh buat jam, timer, alarm, peringatan, waktu solat dan jawapan offline.';
    if (c === 'nologin') return `${who} belum log masuk di PC. Buka MatLex Hub di PC dan ikut langkah log masuk.`;
    if (c === 'notinstalled') return `${who} belum dipasang di PC. Buka MatLex Hub di PC untuk pasang.`;
    if (c === 'quota') return err.engine === 'chatgpt' ? 'Had ChatGPT dah habis buat masa ni. Sebut "guna Claude" kalau nak Claude jawab.' : 'Had Claude dah habis buat masa ni. Cuba lagi kemudian.';
    if (c === 'timeout') return `${who} lambat sangat menjawab. Cuba lagi?`;
    if (c === 'disabled') return `${who} dimatikan di MatLex Hub.`;
    if (err && err.detail) L.diag && L.diag.mark('ai: ralat', `${c || '?'} · ${String(err.detail).slice(0, 120)}`);
    return `Alamak, ${who} di PC ada masalah sekejap. Cuba lagi?`;
  }

  /* ---------------- pilih AI ---------------- */
  /* "guna Claude ..." / "tanya Claude ..." = soalan ini sahaja; "tukar ke Claude" = seterusnya (sehingga "tukar ke ChatGPT") */
  const AI_W = '(claude|chat\\s?gpt|gpt)';
  /* kekal: "tukar ke Claude", "switch to ChatGPT", "guna Claude mulai sekarang" */
  const SWITCH = new RegExp(`^(?:tolong\\s+)?(?:(?:tukar|switch|beralih)\\s+(?:ke\\s+|to\\s+)?${AI_W}|(?:guna|pakai|use)\\s+${AI_W}\\s+(?:terus|mulai\\s+sekarang|selepas\\s+ini|lepas\\s+ni|from\\s+now(?:\\s+on)?))[.!]?$`, 'i');
  /* satu soalan: "guna Claude, ...", "tanya ChatGPT ..." */
  const ONCE = new RegExp(`^(?:tolong\\s+)?(?:guna|pakai|tanya|use|ask)\\s+${AI_W}\\b[,:.]?\\s*`, 'i');
  const ONCE_ALONE = new RegExp(`^(?:tolong\\s+)?(?:guna|pakai|tanya|use|ask)\\s+${AI_W}[.!?]?$`, 'i');
  let onceNext = null;   // "guna Claude" tanpa soalan: untuk soalan seterusnya
  const engineOf = (w) => /claude/i.test(w || '') ? 'claude' : 'chatgpt';
  const stripName = (s) => String(s || '').trim().replace(new RegExp('^(?:hey\\s+|hei\\s+|ok\\s+)?' + L.normalize(L.S.botName || 'matlex') + '\\b[,.!]?\\s*', 'i'), '');
  /* {engine, text}: text tanpa "guna Claude" di depan */
  function pickEngine(text) {
    const s = stripName(text), m = s.match(ONCE);
    if (m) { onceNext = null; return { engine: engineOf(m[1] || m[2]), text: s.slice(m[0].length).trim() || s, explicit: true }; }
    if (onceNext) { const e = onceNext; onceNext = null; return { engine: e, text }; }
    return { engine: L.S.aiEngine === 'claude' ? 'claude' : 'chatgpt', text };
  }
  async function chain(messages, system, imageB64, engine) {
    return { raw: await hubAi(engine, messages, system, imageB64), via: engine };
  }

  const B = L.brain = {
    activationLine, isActivate: t => ACTIVATE.test(String(t || '').toLowerCase().trim()),
    history: () => history.slice(),
    clear() { history = []; saveHistory(); },
    systemPrompt, context, local, friendly, latinish,
    async search(q) {
      if (L.link.connected) { const r = await L.link.request('search', { q }, 30000); L.usage('search'); return r.results || []; }
      const res = await L.http('https://html.duckduckgo.com/html/?q=' + encodeURIComponent(q), { native: !!L.native, timeout: 20000 });
      const html = await res.text(); L.usage('search');
      const out = []; const re = /<a[^>]+class="result__a"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g; let m;
      while ((m = re.exec(html)) && out.length < 5) out.push({ title: m[1].replace(/<[^>]+>/g, '').trim(), snippet: m[2].replace(/<[^>]+>/g, '').trim() });
      return out;
    },
    /* soalan → {text, emotion} */
    async ask(text, opts = {}) {
      const quick = opts.skipLocal ? null : local(text);
      if (quick && quick.look) {   // "ini apa?": terus ambil gambar dan tanya AI
        const img = await L.camera.snapshot({ hint: 'Tunjuk benda tu, kemudian tekan butang bulat' });
        if (!img) return { text: L.t('Okay, tak jadi ambil gambar.'), emotion: 'neutral' };
        return B.ask(text, { image: img, skipLocal: true, engine: opts.engine });
      }
      if (quick && quick.text) quick.text = L.t(quick.text);
      if (quick) { if (!quick.keepOnce) onceNext = null; if (!quick.private) { remember('user', text); if (quick.text) remember('assistant', `[${quick.emotion}] ${quick.text}`); } return quick; }
      /* "guna Claude, ..." dikenal pasti dulu: soalan untuk AI tertentu tidak dijawab oleh bank offline */
      const pick = opts.engine ? { engine: opts.engine, text, explicit: true } : pickEngine(text), engine = pick.engine;
      /* bank jawapan offline: dicuba dulu (pilihan pemilik), AI hanya jika tiada padanan */
      const qa = !opts.image && !opts.skipLocal && !pick.explicit && L.qa ? L.qa.match(text, { online: L.link.connected }) : null;   // PC bersambung: padanan ketat; tanpa PC: padanan longgar
      if (qa) { onceNext = null; remember('user', text); remember('assistant', `[${qa.emotion}] ${qa.text}`); L.usage && L.usage('offline'); return { text: qa.text, emotion: qa.emotion, offline: true }; }
      if (!L.link.connected) return { text: L.t(friendly({ code: 'nopc' })), emotion: 'sad' };
      remember('user', opts.image ? pick.text + ' [gambar dari kamera]' : pick.text);
      const sys = systemPrompt();
      let msgs = history.map(m => ({ role: m.role, content: m.content }));
      let out;
      try { out = await chain(msgs, sys, opts.image, engine); }
      catch (e) { history.pop(); saveHistory(); return { text: L.t(friendly(e)), emotion: 'sad', error: true }; }
      let reply = parseReply(out.raw);
      /* jalankan alat; jika perlu, tanya sekali lagi dengan keputusan */
      if (reply.actions.length) {
        const results = [];
        let needImage = false;
        for (const a of reply.actions.slice(0, 4)) {
          const r = await L.tools.run(a.tool, a.args || {}, { mode: 'hub', engine });
          if (r && r.needImage) needImage = true;
          results.push({ tool: a.tool, result: r });
        }
        if (needImage && !opts.image) {
          const img = await L.camera.snapshot({ hint: 'Tunjuk benda tu, kemudian tekan butang bulat' });
          if (img) { history.pop(); return B.ask(pick.text, { image: img, skipLocal: true, engine }); }
          history.pop(); return { text: L.t('Okay, tak jadi ambil gambar.'), emotion: 'neutral' };
        }
        const needsFollow = results.some(r => ['list_reminders', 'search_web', 'modify_app'].includes(r.tool) || (r.result && r.result.ok === false));
        if (needsFollow) {
          const follow = msgs.concat([{ role: 'assistant', content: out.raw }, { role: 'user', content: 'TOOL RESULTS (answer the owner now, short, no ACTIONS line): ' + JSON.stringify(results).slice(0, 6000) }]);
          try { const o2 = await chain(follow, sys, null, engine); const r2 = parseReply(o2.raw); reply = { text: r2.text, emotion: r2.emotion || reply.emotion, actions: [] }; }
          catch (e) { reply = { text: L.t(friendly(e)), emotion: 'sad', actions: [], error: true }; }
        }
      }
      /* jawapan dalam tulisan asing (Cina/Korea/India/Thai) sedangkan pemilik tak minta terjemahan: minta semula sekali */
      if (FOREIGN.test(reply.text || '') && !ASKED_LANG.test(text)) {
        L.diag && L.diag.mark('ai: jawapan bahasa lain, minta semula', (reply.text || '').slice(0, 60));
        try {
          const o3 = await chain(msgs.concat([{ role: 'assistant', content: out.raw }, { role: 'user', content: 'Reply again to my previous message ONLY in ' + (L.S.uiLang === 'en' ? 'English' : 'Malaysian Malay') + '. Do not use any other language.' }]), sys, null, engine);
          const r3 = parseReply(o3.raw); if (r3.text && !FOREIGN.test(r3.text)) reply = { text: r3.text, emotion: r3.emotion || reply.emotion, actions: [] };
        } catch (e) {}
        if (FOREIGN.test(reply.text || '')) reply = { text: L.t('Maaf, saya tersasul bahasa. Boleh ulang soalan tadi?'), emotion: 'sad', actions: [] };
      }
      if (reply.broken && !reply.actions.length) reply = { text: L.t('Maaf, saya tak dapat jalankan arahan tadi. Cuba sebut sekali lagi?'), emotion: 'confused', actions: [] };
      if (!reply.text) reply.text = L.t('Okay.');
      remember('assistant', `[${reply.emotion}] ${reply.text}`);
      reply.via = out.via;
      return reply;
    },
    note(role, text) { remember(role, text); }
  };
  /* bar status + log masa untuk setiap soalan (mod biasa / menaip) */
  const askRaw = B.ask;
  B.ask = async function (text, opts = {}) {
    const t0 = Date.now(), hide = s => (L.tasks.hasSecret(s) || /\b(rahsia|secret)\b/i.test(s)) ? '(rahsia)' : String(s).slice(0, 80);
    L.diag && L.diag.mark('soalan', hide(text));
    if (!opts.skipLocal) L.busy && L.busy.set('think', 'Berfikir…');
    try {
      const r = await askRaw.call(B, text, opts);
      L.diag && L.diag.mark('jawapan', `${((Date.now() - t0) / 1000).toFixed(1)} s · ${r && r.private ? '(rahsia)' : hide(String(r && r.text || '')).slice(0, 60)}`);
      return r;
    } finally { if (!opts.skipLocal) L.busy && L.busy.clear('think'); }
  };
  function remember(role, content) { history.push({ role, content }); saveHistory(); }
})();
