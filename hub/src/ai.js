/* MatLex Hub · otak AI: ChatGPT (Codex CLI) atau Claude (Claude Code). Kedua-duanya guna akaun langganan pemilik
   yang log masuk di PC ini. Tiada kunci API, tiada Gemini/Groq.
   Pilihan pemilik dihormati: tiada tukar automatik ke Claude bila ChatGPT gagal (mesej ralat beritahu cara tukar). */
'use strict';
const ENGINES = ['chatgpt', 'claude'];
const NAME = { chatgpt: 'ChatGPT', claude: 'Claude' };
const engineOf = (e, fallback = 'chatgpt') => ENGINES.includes(e) ? e : fallback;

/* soalan perbualan dari phone: {system, prompt, image} -> teks */
async function ask(engine, req, { claude, codex }) {
  engine = engineOf(engine);
  if (engine === 'claude') return claude.ask(req);
  return codex.ask(req);
}

/* kerja hub (minit mesyuarat, kerja berjadual, butang deck): prompt -> {text, via} */
async function think(prompt, { engine, claude, codex } = {}) {
  engine = engineOf(engine);
  if (engine === 'claude') {
    const r = await claude.call(prompt, { tools: 'WebSearch,WebFetch', maxTurns: 8, timeout: 300000 });
    return { text: r.text, via: 'claude' };
  }
  const r = await codex.exec(prompt, { timeout: 300000 });
  return { text: r.text, via: 'chatgpt' };
}

/* kod ralat untuk phone */
const code = (e) => (e && e.code && ['notinstalled', 'nologin', 'quota', 'timeout', 'disabled', 'server'].includes(e.code)) ? e.code : 'server';

/* arahan gaya jawapan yang akan dibacakan oleh phone (ikut bahasa panel Hub) */
function spokenNote(lang, max) {
  return lang === 'en'
    ? `(Answer briefly in English, suitable for MatLex to read aloud.${max ? ` At most ${max} sentences.` : ''} No markdown.)`
    : `(Jawab ringkas dalam Bahasa Melayu santai, sesuai untuk dibacakan oleh MatLex.${max ? ` Maksimum ${max} ayat.` : ''} Tiada markdown.)`;
}

module.exports = { ENGINES, NAME, engineOf, ask, think, code, spokenNote };
