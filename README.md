# MatLex

<img src="app/icons/icon-192.png" width="96" alt="Logo MatLex">

**MATLEX** — *Modular Adaptive Thinking, Learning & Execution*. Direka oleh **Aziz Mohamad**.

MatLex ialah robot teman di phone Android: mata menyala seperti logo, berbual dalam BM dan English, waktu solat dan kiblat, peringatan, kamera "ini apa?", stream deck dan rakam mesyuarat. Otaknya ialah **ChatGPT** (lalai) atau **Claude**, kedua-duanya berjalan di PC melalui **MatLex Hub** dengan akaun langganan awak sendiri. Tiada kunci API.

```
Phone (APK MatLex, ~55 MB)     ──wss + sijil dipin──►   MatLex Hub (PC Windows, Electron)
  mata, wake word "MatLex"                               ChatGPT (Codex CLI, akaun ChatGPT)
  dengar: Google; suara: Google / offline               Claude (Claude Code, pelan Pro)
  solat, kiblat, alarm, bank 250 jawapan offline         kawalan PC, stream deck, OBS, Gmail
  rakam mesyuarat (simpan, hantar bila PC ada)           Whisper (transkrip) + minit mesyuarat
```

**PC tutup = mod offline:** jam, timer, alarm, peringatan, Pomodoro, waktu solat, kiblat, ingatan dan 250 jawapan offline. Soalan lain dijawab "PC belum bersambung".

MatLex boleh dipasang **di sebelah Lekir** (pakej `my.matlex.app`, port Hub 8797/8798, hotkey Ctrl+Alt+M / Ctrl+Alt+J).

---

## 0. Sekali sahaja: kunci tandatangan APK

MatLex guna **kunci yang sama dengan Lekir** (`android/signing/matlex.jks.enc` = salinan `lekir.jks.enc`, alias `lekir`).

1. GitHub repo matlex › **Settings › Secrets and variables › Actions › New repository secret**.
2. Name: `MATLEX_SIGN_PASS`. Secret: **kata laluan tandatangan yang sama dengan Lekir** (`LEKIR_SIGN_PASS`).
3. Tab **Actions › Bina APK MatLex › Run workflow**, pilih cabang **main**, Run workflow. APK bertandatangan terbit di Releases (±5 minit).
4. (Disyorkan) Settings › General › Default branch: tukar ke **main**.

> Jangan jalankan workflow *Jana kunci tandatangan APK*: kunci sudah ada (sama dengan Lekir). Workflow itu hanya untuk mengganti kunci dan menolak jalan tanpa `GANTI-KUNCI`.

## 1. Pasang MatLex di phone (Android 8+, arm64, contoh Huawei P30)

1. Di phone, buka **https://github.com/azizdigital/matlex/releases/latest/download/MatLex.apk** (muat turun terus). Sandaran: https://github.com/azizdigital/matlex/releases, cari *MatLex 1.0.x*.
2. Buka fail itu. Benarkan *Pasang app tidak diketahui* untuk pelayar/Files bila ditanya.
3. Buka MatLex dan ikut langkah persediaan (bahasa, nama, rupa mata, bandar, pair PC, kebenaran).
4. **Huawei P30:** Settings › Battery › App launch › MatLex › *Manage manually*, hidupkan ketiga-tiga suis. Tanpa ini EMUI mematikan MatLex dan alarm.
5. **Dengar:** perlu *Speech Services by Google* / app Google (pengecam suara Android).
6. **Wake word:** sebut "MatLex". Enjin offline dalam APK. Jika kurang dengar: Settings › **Ajar sebutan "MatLex"** (1 minit).
7. **Suara offline (pilihan):** Settings › *Suara offline* › **Muat turun suara offline** (~170 MB, guna WiFi). Selepas itu MatLex bercakap BM + English tanpa internet. Tanpa ini, MatLex guna suara Google.

## 2. Pasang MatLex Hub di PC Windows

Perlu: Windows 10/11 (x64). Untuk ChatGPT juga perlu [Node.js LTS](https://nodejs.org) (Codex CLI dipasang dengan npm).

1. Muat turun **MatLex-Hub-Setup.exe** dari https://github.com/azizdigital/matlex/releases/tag/hub (dibina oleh GitHub Actions setiap kali `hub/` atau `app/` berubah di `main`).
2. Buka fail itu. SmartScreen: **More info › Run anyway**. Ikut installer.
3. Panel MatLex Hub terbuka dan logo MatLex muncul di tray.

Pilihan lain: **MatLex-Hub-Portable.exe** (satu fail, terus jalan; mod pendrive: folder `MatLexHub-data` di sebelah exe, wajib BitLocker To Go), atau dari kod: Download ZIP › `hub` › `Mula MatLex Hub.cmd` (perlu Node.js).

### Otak AI: ChatGPT (utama)

Panel Hub › **Otak AI**:

1. **Pasang ChatGPT (Codex)**: tetingkap hitam jalankan `npm install -g @openai/codex`.
2. **Log masuk ChatGPT**: pelayar terbuka, pilih *Sign in with ChatGPT*, log masuk dengan akaun ChatGPT awak (Free atau Go). Kata laluan hanya dalam pelayar.
3. **Semak semula** → *log masuk ✓*. Cuba di kotak *Cuba tanya ChatGPT*.

ChatGPT dijalankan dengan `codex exec` dalam folder kosong, sandbox baca-sahaja (tidak ubah fail PC), carian web live (boleh dimatikan).

### Claude (bila diminta)

1. PowerShell: `irm https://claude.ai/install.ps1 | iex`, kemudian **Log masuk Claude** (atau taip `claude`) dengan akaun Claude Pro.
2. **Sambungkan Claude Code dengan MatLex** (MCP + notifikasi bila kerja siap).

Di phone:
- **"MatLex, guna Claude, terangkan …"** → soalan itu sahaja ke Claude.
- **"guna Claude"** sahaja → soalan seterusnya ke Claude.
- **"tukar ke Claude"** → semua soalan ke Claude sehingga **"tukar ke ChatGPT"**.

Skill Claude awak boleh digunakan bila Claude menjawab (Panel › Otak AI › Skill Claude).

### Pair phone dengan PC

| Cara | Bila | Langkah |
|---|---|---|
| **Hotspot PC** | Kafe / tempat awam (paling selamat) | Windows Settings › Network & internet › Mobile hotspot › On. Sambung phone ke hotspot |
| **WiFi rumah** | Di rumah | Panel Hub › Tetapan › *Tambah WiFi semasa* |
| **Kabel USB** | Tiada WiFi | USB debugging, kemudian `adb reverse tcp:8797 tcp:8797` |

Kemudian Panel Hub › **Pair phone** › di phone: MatLex › Settings › Hub PC › **Pair dengan PC (imbas QR)**. Sambungan TLS, phone semak cap jari sijil dari QR.

### Mesyuarat

Phone merakam. **Whisper di Hub PC** buat transkrip (Panel › Mesyuarat › *Pasang / muat turun model*, sekali). Jika PC tiada semasa mesyuarat, rakaman disimpan dalam phone dan dihantar bila PC bersambung; audio di phone dipadam hanya selepas PC sahkan rakaman lengkap. Minit mesyuarat ditulis oleh ChatGPT (atau Claude, pilih di Panel › Otak AI). Hasil di `Documents\MatLex\Mesyuarat`.

### Emel, OBS, stream deck, kerja berjadual

- **Gmail:** [kata laluan app](https://myaccount.google.com/apppasswords), isi di Panel › Tetapan. MatLex tunjuk draf dan minta "Ya" sebelum hantar.
- **OBS:** Tools › WebSocket Server Settings › Enable; kata laluan di Tetapan Hub.
- **Stream deck:** Panel › Stream deck. Setiap butang boleh dipanggil dengan suara.
- **Kerja berjadual:** "setiap pagi hari bekerja pukul 8, ringkaskan berita teknologi" (ChatGPT atau Claude).
- **Ubah app GitHub:** "MatLex, ubah app Dashboard Cuaca, tambah butang refresh" → AI ubah salinan di PC, MatLex bacakan ringkasan, push **hanya bila awak kata Ya**.

---

## 3. Apa yang MatLex boleh buat

- Skrin boot "MATLEX OS" dengan logo, versi dan *Designed by Aziz Mohamad*.
- Mata **MatLex** (bilah menyala seperti logo, lalai) atau Minimal / HUD / Pixel, 18 ekspresi, mata ikut muka, isyarat tangan.
- UI Bahasa Melayu atau English.
- 250 soal jawab offline (sembang, pengetahuan am & Malaysia, cara guna MatLex).
- Waktu solat JAKIM ikut zon (kiraan dalam phone), azan, kompas kiblat, cuaca, briefing pagi.
- Peringatan, alarm, timer, Pomodoro (berbunyi walaupun skrin tutup).
- "Ini apa?": kamera belakang + ChatGPT/Claude.
- Earbud Bluetooth: mic + suara di earbud, tap earbud = panggil MatLex.
- Ingatan dikongsi antara phone. Fakta "rahsia" tidak pernah dihantar ke AI.
- Kawal PC, mod fokus, OBS, emel, kerja berjadual.
- "MatLex, reboot your memory" untuk pertunjukan (tiada data dipadam).

## 4. Keselamatan

- Hub hanya terima phone dari hotspot PC, USB, atau WiFi dipercayai. Setiap phone perlukan token dari QR.
- Tiada kunci API. ChatGPT dan Claude log masuk di PC melalui pelayar/terminal rasmi mereka.
- Tindakan berisiko (tutup PC, emel, push GitHub) perlu pengesahan. Tutup PC/restart dimatikan secara asal.
- Kata laluan Gmail/OBS di PC disulitkan dengan Windows DPAPI.

## 5. Struktur repo

| Folder | Isi |
|---|---|
| `app/` | MatLex (HTML/JS): muka, suara, otak, alat. Dikongsi oleh APK dan muka desktop Hub |
| `android/` | APK (WebView + jambatan native: STT/TTS, wake word sherpa-onnx, alarm, earbud, soket berpin, muat turun suara) |
| `hub/` | MatLex Hub (Electron): pelayan, ChatGPT (Codex), Claude Code, Whisper, kawalan PC, panel |
| `docs/` | [Protokol](docs/PROTOCOL.md), [masalah biasa](docs/TROUBLESHOOTING.md) |

CI: `android.yml` (APK, terbit di Releases dari `main`; jangan namakan semula, versionCode = nombor run), `hub-dist.yml` (installer Hub, release `hub`), `voices.yml` (pek suara offline, release `voices-v1`), `whisper-windows.yml` (whisper.cpp untuk Hub, release `whisper-win`), `hub.yml`, `kws-test.yml`, `tts-test.yml` (ujian), `signing-key.yml` (ganti kunci sahaja). Release `hub`, `voices-v1` dan `whisper-win` ialah prerelease supaya *Latest* sentiasa APK.

Lesen komponen luar: [THIRD_PARTY.md](THIRD_PARTY.md).
