# MatLex · status kerja (Bahagian 1 belum siap)

Disalin dari Lekir (azizdigital/lekir @ 9cd168c), kemudian diubah. Cabang ini kerja separuh jalan, belum diuji.

## Keputusan pemilik
- AI: ChatGPT (Codex CLI di Hub PC, plan Free/Go) = lalai; Claude (Claude Code di Hub PC) hanya bila pemilik sebut "guna Claude" / "tukar ke Claude". Tiada kunci API.
- PC tutup → mod offline sahaja (jam, timer, alarm, solat, kiblat, bank jawapan offline).
- Dengar: Google SpeechRecognizer dalam phone. Wake word offline "MatLex" (sherpa-onnx KWS).
- Suara: Google TTS; suara offline dimuat turun dalam app (Bahagian 3).
- Mesyuarat: phone rakam, Whisper di Hub PC sahaja.
- Ciri dibawa: teras, Hub PC, mesyuarat, kamera. Buang yang berat.
- Repo baru azizdigital/matlex; MatLex Hub baru (port lain, boleh jalan sebelah Lekir Hub).
- Logo: pemilik akan beri; animasikan dari logo (Bahagian 3).
- MATLEX = Modular Adaptive Thinking, Learning & Execution.

## Sudah dibuat
- Buang: live.js, translate.js, Whisper dalam phone (cpp, WhisperEngine/Native), TranslateHelper + ML Kit, ujian Gemini dalam audiotest, persona British/Taktikal, kunci Gemini/Groq/Claude.
- brain.js: `hubAi(engine)` → `L.link.request('ai', {engine, system, prompt, image})`; `pickEngine()`; arahan "guna/tukar ke Claude|ChatGPT"; mesej ralat nopc/nologin/notinstalled/quota/timeout.
- meeting.js: Hub sahaja; settings.js, ui.js, app.js, tools.js, status.js, core.js dibersihkan.
- QA: entri Lekir/Gemini/Live/terjemah ditulis semula; `qa/lekir.js` → `qa/matlex.js`.
- Gradle: tiada whisper/ML Kit; abiFilters arm64.
- KWS: `scripts/kws/keywords.txt` & `probe.txt` untuk MATLEX (token BPE disahkan dengan bpe.model).
- Nama: semua Lekir → MatLex (pakej `my.matlex.app`, `window.MatLexNative`, storan `matlex.*`). Alias keystore kekal `lekir`; fail `android/signing/matlex.jks.enc` = kunci yang sama dengan Lekir (rahsia `MATLEX_SIGN_PASS` = kata laluan sama, diset oleh pemilik).

## Belum dibuat (Bahagian 1)
- index.html: semak rujukan `css/lekir.css` → `css/matlex.css`, `qa/lekir.js` → `qa/matlex.js` (sed sudah ubah teks; sahkan).
- android.yml: buang langkah suara offline (fetch-voices) & whisper.cpp; kekalkan sherpa jniLibs + KWS; buang semakan liblekirwhisper/voices model/OpenMP; nama APK `MatLex.apk`.
- Buang workflow tts-test (atau ubah untuk Bahagian 3), whisper-windows kekal untuk Hub.
- i18n: buang kunci mati (Live/Gemini/terjemah), tambah English untuk teks baharu (Otak AI, mesej ralat AI, mesyuarat, tukar AI).
- splash: "MATLEX OS"; ikon sementara (logo pemilik nanti).
- `docs/PROTOCOL.md`: mesej `ai` {engine, system, prompt, image} → {text} / {error, code}.
- README, CLAUDE.md, THIRD_PARTY ditulis semula untuk MatLex.
- Ujian: node --check, test-offline-qa, Playwright (salin dari /home/claude/test2 Lekir), kws-test CI.

## Bahagian 2: MatLex Hub
- Port lain dari Lekir Hub; nama/ikon; mesej `ai` dengan engine chatgpt (`codex exec`, log masuk ChatGPT) & claude (`claude -p`); semakan pemasangan/log masuk; buang Gemini dari minit mesyuarat.

## Bahagian 3
- Suara offline dimuat turun dalam app (VoiceEngine baca dari filesDir), logo animasi, panduan setup.
