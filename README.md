# MatLex

<img src="app/icons/icon-192.png" width="96" alt="Logo MatLex">

**MATLEX** — *Logical Engine for Knowledge, Intelligence & Reasoning*, sempena Hang Lekir. Direka oleh **Aziz Mohamad**.

MatLex ialah robot teman di phone Android lama: mata animasi, berbual dalam BM dan English, waktu solat, peringatan, kamera "ini apa?", terjemah, stream deck, dan banyak lagi. **MatLex Hub** di PC Windows memberi kuasa tambahan: kawal PC, Claude Code (pelan Claude Pro awak), transkrip mesyuarat offline dan emel.

```
Phone (APK MatLex)  ──wss + sijil dipin──►  MatLex Hub (PC Windows, Electron)
  mata, suara, Gemini Live                   kawalan PC, stream deck, OBS
  solat, peringatan, kamera                  Claude Code + MCP, Whisper, Gmail
  terjemah offline (ML Kit)                  kerja berjadual, mod fokus
```

Phone tetap berfungsi sepenuhnya tanpa PC. Hub hanya menambah ciri.

---

## 0. Sekali sahaja: kunci tandatangan APK (kata laluan sendiri)

1. GitHub repo › **Settings › Secrets and variables › Actions › New repository secret**. Nama: `MATLEX_SIGN_PASS`. Nilai: kata laluan pilihan awak (minimum 6 aksara; 8-10 aksara pun boleh).
2. Tab **Actions › Jana kunci tandatangan APK › Run workflow**, taip `YA`.
3. GitHub jana kunci baharu dengan kata laluan awak dan terus bina APK semula. Tunggu "Bina APK MatLex" siap (±5 minit).

Buat ini **sebelum** pasang APK kali pertama. Simpan kata laluan itu baik-baik; awak tak perlu menaipnya lagi kecuali mahu tukar kunci.

## 1. Pasang MatLex di phone (Huawei P30 atau Android 8+)

1. Di phone, buka **https://github.com/azizdigital/matlex/releases/latest** dan muat turun **MatLex.apk**.
2. Buka fail itu. Bila ditanya, benarkan *Pasang app tidak diketahui* untuk pelayar/Files.
3. Buka MatLex. Ikut 7 langkah persediaan (nama, gaya mata, kunci AI, bandar, pair PC, kebenaran).
4. **Huawei P30:** Settings › Battery › App launch › MatLex › *Manage manually* dan hidupkan ketiga-tiga suis. Tanpa ini, EMUI akan mematikan MatLex dan alarm.
5. Suara: pasang **Speech Services by Google** dan **Google** dari Play Store / AppGallery, kemudian Settings › Bahasa & input › Text-to-speech › pilih Google. Muat turun suara Bahasa Melayu atau Indonesia.

> Mahu MatLex jadi skrin utama phone (mod kiosk)? Settings MatLex › Android › *Jadikan MatLex skrin utama*.

### Kunci AI (percuma)

| Kunci | Dari mana | Untuk |
|---|---|---|
| Gemini (wajib) | https://aistudio.google.com/apikey | Mod Live (perbualan suara), vision, terjemah |
| Groq (pilihan) | https://console.groq.com/keys | Otak sandaran bila Gemini sibuk |
| Claude API (pilihan) | https://console.anthropic.com | Hanya jika tiada Hub PC. Dengan Hub, MatLex guna Claude Code pelan Pro awak |

Masukkan kunci di MatLex › Settings › Otak AI, atau sekali sahaja di Hub PC (Hub akan kongsi ke phone yang dipair). **Jangan kongsi kunci dengan sesiapa.**

---

## 2. Pasang MatLex Hub di PC Windows

Perlu: Windows 10/11, [Node.js LTS](https://nodejs.org) (versi 20 atau lebih baharu).

1. Muat turun repo ini: butang hijau **Code › Download ZIP**, kemudian extract (contoh ke `Documents\matlex`).
2. Buka folder `hub` dan klik dua kali **`Mula MatLex Hub.cmd`**. Kali pertama ia akan memasang (beberapa minit).
3. Panel MatLex Hub akan terbuka dan ikon MatLex muncul di tray (sebelah jam).

Atau melalui terminal:

```powershell
cd matlex\hub
npm install
npm start
```

### Installer / portable sendiri (`npm run dist`, pilihan)

Daripada jalankan dari folder kod setiap kali, awak boleh bina MatLex Hub jadi aplikasi Windows biasa. Perlu Node.js (sama seperti di atas). Dalam PowerShell:

```
cd C:\MatLex\matlex-main\hub
npm install
npm run dist
```

Kali pertama ia muat turun Electron dan alat pembungkus (~150 MB, 3–10 minit). Hasilnya dalam `hub\dist`:

- `MatLex-Hub-Setup-<versi>.exe`: installer (Start Menu, Uninstall, buka laju).
- `MatLex-Hub-Portable-<versi>.exe`: satu fail, klik terus jalan (buka lebih lambat ~5–10 s).

Windows SmartScreen mungkin tulis *Unknown publisher* (fail tidak ditandatangan): **More info › Run anyway**. Tetapan, token pair dan model whisper kekal dalam `%APPDATA%\MatLexHub`, jadi tak perlu pair semula.

**Mod data pendrive (portable sahaja):** buat folder **`MatLexHub-data`** di sebelah `MatLex-Hub-Portable-<versi>.exe` dalam pendrive. Hub akan simpan SEMUA data di situ: `MatLexHub-data\hub` (tetapan, kunci AI, kata laluan Gmail, token, sijil, model whisper) dan `MatLexHub-data\Dokumen` (mesyuarat, minit, gambar skrin). Untuk bawa data sedia ada: tutup Hub, salin isi `%APPDATA%\MatLexHub` ke `MatLexHub-data\hub` dan isi `Documents\MatLex` ke `MatLexHub-data\Dokumen`.

> ⚠️ Pendrive ini akan mengandungi kunci dan rakaman mesyuarat. **Wajib** hidupkan BitLocker To Go (klik kanan pemacu › Turn on BitLocker). Claude Code perlu dipasang dan log masuk pada setiap PC yang digunakan; sambungan Claude Code dengan MatLex (MCP) perlukan Node.js pada PC itu dan didaftar semula secara automatik bila huruf pemacu pendrive berubah.

### Pair phone dengan PC

MatLex Hub hanya menerima phone melalui rangkaian yang awak percaya:

| Cara | Bila guna | Langkah |
|---|---|---|
| **Hotspot PC** | Kafe, tempat awam (paling selamat) | Windows Settings › Network & internet › Mobile hotspot › On. Sambungkan phone ke hotspot itu |
| **WiFi rumah** | Di rumah | Panel Hub › Tetapan › *Tambah WiFi semasa* |
| **Kabel USB** | Tiada WiFi | Hidupkan USB debugging, kemudian `adb reverse tcp:8787 tcp:8787` |

Kemudian: Panel Hub › **Pair phone** › di phone: MatLex › Settings › Hub PC › **Pair dengan PC (imbas QR)**.

Sambungan disulitkan (TLS) dan phone menyemak cap jari sijil hub dari QR, jadi PC lain di WiFi yang sama tidak boleh menyamar jadi hub. Boleh pair banyak phone/tablet; ingatan dikongsi antara semuanya.

### Claude Code (pelan Claude Pro)

1. Buka PowerShell dan pasang Claude Code: `irm https://claude.ai/install.ps1 | iex` (panduan penuh: https://code.claude.com/docs/en/setup).
2. Buka tetingkap PowerShell baharu, taip `claude` dan log masuk dengan akaun Claude Pro.
3. Panel Hub › Claude Code › **Sambungkan Claude Code dengan MatLex**.

Selepas itu:
- Soalan susah dari MatLex dijawab oleh Claude (Settings MatLex › Otak AI › *Soalan susah guna Claude melalui pelan Pro*).
- "MatLex, ubah app OceanWATCH, tukar warna tajuk jadi biru" → Claude Code ubah salinan di PC, MatLex bacakan ringkasan, dan **hanya push ke GitHub bila awak kata Ya**. Perlu [Git](https://git-scm.com) yang sudah log masuk GitHub.
- MatLex boleh guna **skill Claude** awak (skill akaun claude.ai yang Claude Code salin ke PC, skill dalam `~/.claude/skills`, dan skill plugin Claude Code). Senarai dan suis ada di Panel Hub › Claude Code.
- Dalam Claude Code, Claude boleh guna `matlex_say`, `matlex_alert`, `matlex_remind`, `matlex_emotion`, `matlex_status`, dan MatLex akan beritahu awak bila Claude Code siap kerja.

Pelan Claude Pro untuk kegunaan peribadi. Jangan kongsi Hub dengan orang lain.

### Mesyuarat (transkrip offline)

**100% offline di phone (tanpa PC, tanpa WiFi):** MatLex › Tetapan › *Transkrip mesyuarat offline* › pilih `base` › **Muat turun model ini** (sekali, ~142 MB, guna WiFi). Kemudian di bilik mesyuarat: "MatLex, mula rakam mesyuarat". Transkrip keluar semasa mesyuarat (setiap ~30 s), dan selepas "berhenti rakam" MatLex *kemas* semula seluruh rakaman supaya lebih tepat. Bila phone bersambung semula ke Hub, audio + transkrip dihantar ke PC, minit dibuat, dan barulah audio di phone dipadam.

**Dengan PC:** Panel Hub › Mesyuarat › **Pasang / muat turun model** (sekali, model `small` 466 MB). Jika phone bersambung ke Hub semasa mula rakam, audio dihantar terus ke PC dan ditranskrip oleh whisper.cpp di PC. Jika sambungan putus di tengah mesyuarat, rakaman diteruskan dalam phone dan dihantar penuh kemudian (tiada rakaman terbelah).

Hasil di `Documents\MatLex\Mesyuarat` (.txt, .srt, .wav). Butang *Buat minit* menulis minit mesyuarat dengan Claude/Gemini (perlu PC/internet).

Transkrip dalam phone perlukan phone 64-bit (arm64) dengan ARMv8.2 (fp16 + dotprod) — Huawei P30 (Kirin 980) ada. Phone lain akan tetap merakam dan menghantar ke PC untuk ditranskrip.

### Emel, OBS, stream deck

- **Gmail:** buat [kata laluan app](https://myaccount.google.com/apppasswords) (perlu 2-Step Verification), isi di Panel Hub › Tetapan. MatLex sentiasa tunjuk draf dan minta "Ya" sebelum hantar.
- **OBS:** OBS › Tools › WebSocket Server Settings › Enable. Isi kata laluan di Tetapan Hub.
- **Stream deck:** Panel Hub › Stream deck. Setiap butang boleh dipanggil dengan suara: "MatLex, mute mic".

---

## 3. Apa yang MatLex boleh buat

- Skrin boot HUD "MATLEX OS" (±5 saat, bunyi boot) dengan logo, maksud MATLEX, versi dan *Designed by Aziz Mohamad*. Lepas boot: "Assalamualaikum Aziz. MATLEX is online. All systems operational." (juga bila cakap "MatLex, activate"). Cakap "MatLex, reboot your memory" untuk pertunjukan depan kawan (tiada data dipadam).
- UI dalam Bahasa Melayu atau English (Settings › Bahasa / Language; panel Hub: butang BM/EN).
- 250 soal jawab offline (sembang & emosi, pengetahuan am & Malaysia, cara guna MatLex) dijawab terus tanpa internet. Dicuba dulu sebelum AI dalam mod biasa dan bila menaip; dalam Mod Live, Gemini menjawab terus.
- Berbual dengan suara (Gemini Live, 8 suara lelaki/perempuan; asal: Charon), faham BM + English bercampur. Mod klasik (STT → AI → TTS) sebagai sandaran.
- Suara offline dalam APK (tanpa internet, tanpa Google): Bahasa Melayu (Meta MMS) dan English British lelaki/perempuan (Piper), melalui sherpa-onnx. Nombor, masa dan RM dibaca sebagai perkataan BM. Enjin Google kekal sebagai sandaran.
- Persona asli: **MatLex** (asal), **British** (lelaki, tenang & formal) dan **Taktikal** (perempuan, tegas & cekap), dengan nama pilihan sendiri. Persona mengubah gaya jawapan, suara Mod Live dan suara offline. Ini gaya ciptaan sendiri, bukan tiruan suara pelakon atau watak filem.
- Tiga gaya mata: Minimal, HUD, Pixel. Boleh tukar ikut masa.
- Waktu solat JAKIM ikut zon, azan, peringatan sebelum waktu, briefing pagi, cuaca.
- Peringatan, alarm, timer dan Pomodoro dengan suara (berbunyi walaupun skrin tutup).
- "Ini apa?" — kamera + AI. Isyarat tangan: 👍 ya dan 👎 tak (semasa MatLex bertanya), ✋ panggil MatLex / hentikan cakap atau alarm, 🤟 sayang.
- Ingatan tempatan. Fakta "rahsia" tidak pernah dihantar ke AI.
- Terjemah BM / English / Mandarin / Tamil / Arab, termasuk offline (ML Kit) dan suara.
- Buka app GitHub awak, mainkan audio dari app Wirid.
- Kawal PC: volume, mic, muzik, kunci, tangkap skrin, buka app/laman, taip teks.
- Mod fokus: MatLex tegur bila awak buka YouTube semasa Pomodoro.
- Kerja berjadual: "setiap pagi hari bekerja pukul 8, ringkaskan berita teknologi".

## 4. Keselamatan

- Hub hanya terima phone dari hotspot PC, USB, atau WiFi yang awak tanda dipercayai. Di WiFi kafe, hub tidak terima sambungan.
- Setiap phone perlukan token dari QR. *Tukar token* di panel memutuskan semua phone serta-merta.
- Tindakan berisiko (tutup PC, emel, push ke GitHub) perlu pengesahan. *Tutup PC* dan *restart* dimatikan secara asal.
- Kunci API di PC disulitkan dengan Windows DPAPI.

## 5. Kredit & lesen komponen

- **sherpa-onnx** v1.13.8 (k2-fsa, Apache-2.0): enjin suara offline. Kelas Java dalam `android/app/src/main/java/com/k2fsa/` ialah salinan antara muka Kotlinnya.
- **Meta MMS-TTS** Bahasa Melayu (`zlm`, CC-BY-NC-4.0): suara BM offline. **Bukan komersial sahaja** — sesuai untuk kegunaan peribadi; jangan jual atau edar APK ini secara komersial. Model ONNX dari willwade/mms-tts-multilingual-models-onnx.
- **Piper** (rhasspy) `en_GB-alan-medium` dan `en_GB-jenny_dioco-medium`: suara English British. Semak kad model setiap suara di huggingface.co/rhasspy/piper-voices sebelum sebarang kegunaan selain peribadi.
- **whisper.cpp** v1.9.5 (MIT): transkrip mesyuarat offline. Model `ggml-base` (MIT, OpenAI Whisper).

## 6. Struktur repo

| Folder | Isi |
|---|---|
| `app/` | MatLex (HTML/JS): muka, suara, otak, alat. Dikongsi oleh APK dan muka desktop |
| `android/` | Projek APK (WebView + jambatan native: STT/TTS, alarm, ML Kit, soket berpin) |
| `hub/` | MatLex Hub (Electron): pelayan, kawalan PC, Claude Code, Whisper, panel |
| `docs/` | [Protokol](docs/PROTOCOL.md), [masalah biasa](docs/TROUBLESHOOTING.md) |

APK dibina automatik oleh GitHub Actions setiap kali `app/` atau `android/` berubah.

Lihat [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) jika ada masalah, dan [THIRD_PARTY.md](THIRD_PARTY.md) untuk lesen komponen luar.
