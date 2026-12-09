# MatLex · nota untuk Claude Code

Pemilik: azizdigital (Malaysia, BM + English). Jawab dalam Bahasa Melayu santai kecuali diminta lain.
MATLEX = Modular Adaptive Thinking, Learning & Execution. Disalin dari Lekir (azizdigital/lekir @ 9cd168c) dan diubah; kedua-dua app boleh dipasang serentak.

## Struktur
- `app/` — MatLex web (vanilla JS, tiada build). Ruang nama global `window.L`. Urutan muat dalam `app/index.html`: build → splash → apps-data → core → i18n → status → face → sound → speech → tasks → offline-qa → qa/* → solat-kira → prayer → link → camera → tools → brain → deck → meeting → ui → settings → audiotest → app. Senarai fail juga dalam `app/sw.js`.
- `android/` — WebView memuat `app/` (disalin oleh tugas Gradle `copyWebApp`). Pakej `my.matlex.app`. Jambatan JS: `AndroidBridge` (Bridge.java), panggilan balik melalui `window.MatLexNative.*`. Storan web: kunci `matlex.*`.
- `hub/` — MatLex Hub (Electron). `src/server.js` (wss + API tempatan), `src/ai.js` (pilih engine), `src/codex.js` (ChatGPT melalui Codex CLI), `src/claude.js` (Claude Code), `src/whisper.js`, `src/pc.js` + `src/ps/*.ps1`, `ui/panel.*`, `mcp/matlex-mcp.js`. Port 8797 (wss) / 8798 (API tempatan); Lekir Hub guna 8787/8788.
- Protokol: `docs/PROTOCOL.md`. Kemas kini dokumen ini bila menambah mesej.

## Otak AI (tiada kunci API)
- Phone tiada AI sendiri. `L.brain.ask` → arahan pantas tempatan → bank offline → `L.link.request('ai', {engine, system, prompt, image})` ke Hub.
- `engine`: `chatgpt` (lalai) atau `claude`. "guna Claude, ..." = satu soalan; "guna Claude" sahaja = soalan seterusnya; "tukar ke Claude" / "tukar ke ChatGPT" = kekal (`L.S.aiEngine`). Jangan tukar automatik ke Claude bila ChatGPT gagal (pilihan pemilik): beri mesej ralat.
- ChatGPT: `codex exec` dalam folder kosong Hub, `--sandbox read-only`, `--skip-git-repo-check`, `--ephemeral`, `-c web_search=live`, prompt melalui stdin (`-`), jawapan dari `--output-last-message`. Bendera yang tidak dikenali versi Codex lama dibuang dan dicuba semula (`codex.dropped`). Log masuk: `codex login` (pelayar, akaun ChatGPT); semak `codex login status`.
- Claude: `claude -p` (pelan Pro), skill pemilik boleh digunakan.
- Ralat Hub dibalas dengan `code` (`nologin`, `notinstalled`, `quota`, `timeout`, `disabled`, `server`); `brain.friendly()` tukar ke ayat BM. PC tiada = `nopc` ("PC belum bersambung"); bank offline guna padanan longgar bila PC tiada.
- `dev`, `job`, butang deck AI dan minit mesyuarat juga ikut engine.

## Suara & dengar
- Dengar: Google SpeechRecognizer (`SpeechHelper.java`). Wake word offline "MatLex": `WakeSpotter.java` + kelas `com.k2fsa.sherpa.onnx.KeywordSpotter*`/`Online*` (salinan KeywordSpotter.kt v1.13.8). Model gigaspeech KWS dibungkus oleh `scripts/kws/fetch-kws.sh`; sebutan dalam `scripts/kws/keywords.txt` & `probe.txt` (token BPE: ▁MA T LE X, ▁MA T ▁LE X, ...). Ujian: `.github/workflows/kws-test.yml`. Mic KWS mesti dilepaskan sebelum Google guna mic.
- Suara: Google TTS, atau suara offline sherpa-onnx (`VoiceEngine.java`, `MalayText.java`, salinan Tts.kt v1.13.8: nama medan mesti sama dengan JNI). Model TIDAK dalam APK: dimuat turun dalam app dari release `voices-v1` (`voice-ms.zip`, `voice-en_male.zip`, `voice-en_female.zip`, `voice-espeak.zip`, dibina oleh `.github/workflows/voices.yml`) ke `files/voices`, penanda `<pek>.ok`. Jangan naik ke sherpa-onnx v2 tanpa uji.
- Earbud Bluetooth: `AudioRoute.java` (SCO + MediaSession tap earbud → `MatLexNative.onEarbud`). Kebenaran BLUETOOTH/BLUETOOTH_CONNECT wajib.
- Penapis mic 16 kHz `L.Down16k` (core.js) untuk ujian suara dan rakaman mesyuarat: jangan buang.
- Ujian suara & bunyi di Settings: `app/js/audiotest.js` (speaker/earbud, rakam + main balik, Google STT, ajar sebutan wake word).

## Muka
- `face.js`: gaya `matlex` (lalai: mata bilah menyala seperti logo, `logoEye()`), `minimal`, `hud`, `pixel`. Ikon & `app/icons/logo.png` dijana dari logo pemilik.

## Mesyuarat
- Phone merakam (`MeetingStore.java`, `meeting.js`). Tiada Whisper dalam phone. Hub transkrip dengan whisper.cpp; jika PC tiada, fail dihantar bila bersambung. Rakaman di phone dipadam hanya selepas `recSaved` dengan `complete` dan `seconds` sepadan.

## Ketahanan (ranap)
- Kamera latar (mata ikut muka, isyarat tangan) MATI secara lalai: kamera WebView ranap (SIGABRT, benang `VideoCaptureCam`, "destroyed mutex") bila dihentikan/dimulakan. Jangan hidupkan semula secara lalai tanpa uji tahan lama.
- Renderer mati: `MainActivity` bina semula WebView sahaja (jeda makin panjang, `?safe=1` selepas 3 kali); jangan guna `recreate()`.
- Diagnosis: `Diag.java` (sentinel sesi, jejak langkah native, logcat sendiri), `Bridge.lastCrash` + `ApplicationExitInfo` (Android 11+) → baris "DIBUKA SEMULA" dalam log diagnostik. Hub: `ralat.log`, `chromium.log`, minidump dalam `<data>/crash`.
- Uji tahan lama: `.github/workflows/apk-soak.yml` (`scripts/ci/soak-apk.sh`); setiap APK juga dibuka dalam emulator (job `smoke` dalam `android.yml`) sebelum Release.
- Fon dibungkus dalam `app/fonts` (tiada Google Fonts: permintaan tergantung = skrin hitam).

## Peraturan
- Jangan commit rahsia: keystore, `.env`, kunci API, `config.json` hub. Keystore dalam repo hanya versi disulitkan (`android/signing/matlex.jks.enc`, kunci sama dengan Lekir, alias `lekir`, rahsia CI `MATLEX_SIGN_PASS` diset oleh pemilik).
- Tindakan berisiko (tutup PC, emel, push, taip) mesti ada pengesahan pemilik.
- Hub hanya terima sambungan dari hotspot PC, USB, atau WiFi dipercayai. Jangan longgarkan semakan `net.allowed`.
- Fakta ingatan `secret: true` tidak boleh dihantar ke mana-mana AI (`L.tasks.promptFacts()` sudah menapis).
- Teks UI ditulis dalam Bahasa Melayu. Setiap teks baharu perlu terjemahan English dalam `app/js/i18n.js` (phone) atau `hub/ui/panel-i18n.js` (panel Hub).
- Bank jawapan offline: `app/js/qa/*.js` (250 entri; `qa/knowledge.js` simpan entri Hang Lekir). Hanya fakta yang jarang berubah.
- Teks yang digabung dengan nilai tak dapat diterjemah: panggil `L.t()` pada bahagian tetap sahaja, atau tambah corak regex dalam `i18n.js`. Kunci kamus tidak boleh berakhir dengan ruang.
- Tarikh harian guna `L.localDay()` (bukan `toISOString()`).
- Langkah CI yang guna paip dengan `grep`: tetapkan `shell: bash` (pipefail) dan elak `grep -q` (SIGPIPE).
- CI: jangan namakan semula `.github/workflows/android.yml` (versionCode APK = nombor run). Release `hub`, `voices-v1`, `whisper-win` ialah prerelease dan hanya diterbitkan dari `main`; `releases/latest` mesti APK.

## Uji
- Hub: `cd hub && ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm ci && npm test` (server, whisper, codex dengan `codex` palsu).
- Bank offline: `node scripts/test-offline-qa.js`.
- APK: `.github/workflows/android.yml` (cabang `main` terbit Release; `wip/**` artifact sahaja). Semak dengan `gh api repos/azizdigital/matlex/actions/runs`.
- App web: `app/index.html?autostart` melalui pelayan statik.

## Alat MatLex dalam Claude Code
Jika MCP `matlex` dipasang (Panel Hub › Otak AI › Sambungkan Claude Code dengan MatLex), gunakan `matlex_alert` bila kerja panjang siap dan `matlex_remind` bila pemilik minta peringatan.
