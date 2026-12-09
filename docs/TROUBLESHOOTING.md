# Masalah biasa

## Phone

**MatLex tertutup sendiri / skrin hitam.** Lepas MatLex dibuka semula, Settings › Diagnostik › *Salin log sesi ini* dan tampal kepada pembangun: baris *DIBUKA SEMULA* menunjukkan sebabnya (ranap native, memori, beku, renderer). Kamera latar (mata ikut muka, isyarat tangan) kini mati secara lalai kerana kamera WebView boleh meranapkan app; jika awak hidupkan semula di Settings › Kamera dan MatLex mula tertutup sendiri, matikan semula.

**MatLex tak dengar "MatLex" / wake word berhenti.** Huawei: Settings › Battery › App launch › MatLex › Manage manually (hidupkan semua). Pastikan MatLex ada kebenaran mikrofon. Mod mikrofon boleh ditukar ke *Tekan untuk cakap sahaja* di Settings › Suara › Mikrofon.

**Bunyi "tit" setiap kali MatLex mula dengar.** MatLex senyapkan bunyi itu secara automatik dalam mod wake word. Jika masih ada, Google app › Settings › Voice › matikan bunyi.

**"PC belum bersambung" untuk setiap soalan.** Otak MatLex (ChatGPT/Claude) di PC. Buka MatLex Hub dan pastikan phone dipair (Settings › Hub PC). Tanpa PC, MatLex masih jawab jam, alarm, solat, kiblat dan 250 soalan offline.

**"ChatGPT belum log masuk di PC" / "Had ChatGPT dah habis".** Panel Hub › Otak AI › Log masuk ChatGPT, kemudian Semak semula. Plan Free/Go ada had penggunaan: sebut "guna Claude, ..." untuk satu soalan atau "tukar ke Claude".

**Suara MatLex pelik / bahasa Inggeris.** Pasang Speech Services by Google dan muat turun suara Melayu atau Indonesia, atau Settings › Suara offline › Muat turun suara offline (BM + English, ~170 MB).

**Muat turun suara offline gagal.** Perlu internet ke github.com dan ~400 MB ruang kosong. Tekan Muat turun sekali lagi; pek yang sudah siap tidak dimuat turun semula.

**Alarm tak berbunyi bila skrin tutup.** Benarkan *Alarms & reminders* untuk MatLex (Android 12+) dan matikan pengoptimuman bateri.

**Tak boleh pasang APK baharu ("app not installed").** APK lama ditandatangani dengan kunci lain. Buang MatLex lama dulu (ingatan dalam phone akan hilang; ingatan dikongsi di Hub kekal).

## Sambungan PC

**MatLex Hub tertutup sendiri / tetingkap hitam.** Butiran disimpan dalam folder data Hub (Panel › Tetapan › Folder data hub): `ralat.log`, `chromium.log` dan folder `crash`. Cuba Panel › Tetapan › *Matikan pecutan GPU*, kemudian mula semula Hub.

**Phone tak boleh sambung ke Hub.**
1. Panel Hub › Utama: semakan "Rangkaian selamat" mesti ✓. Di kafe, guna hotspot PC.
2. Phone dan PC dalam rangkaian yang sama (hotspot PC atau WiFi dipercayai).
3. Windows Firewall: kali pertama Hub dibuka, Windows tanya; pilih *Private networks* dan benarkan. Jika terlepas: Windows Security › Firewall › Allow an app › Electron / MatLex Hub.
4. Imbas QR baharu (Pair phone › Muat semula QR).

**"Sijil PC tak sepadan".** Sijil hub dijana semula atau phone dipair dengan PC lain. Imbas QR semula.

**Port 8797 sedang digunakan.** MatLex Hub mungkin sudah berjalan (lihat tray). Atau ubah `port` dalam `%APPDATA%\MatLexHub\config.json`.

**USB.** Pasang [Android platform-tools](https://developer.android.com/tools/releases/platform-tools), hidupkan USB debugging, kemudian `adb reverse tcp:8797 tcp:8797`. Ulang setiap kali kabel dicabut.

## Hub PC

**Kawalan PC tak jalan.** PowerShell mungkin disekat oleh antivirus. Panel › Log akan tunjuk ralat `[agent]`. Hub guna `powershell.exe -ExecutionPolicy Bypass` untuk skripnya sahaja.

**ChatGPT tak jawab / "Codex belum dipasang".** Pasang Node.js LTS, kemudian Panel › Otak AI › Pasang ChatGPT (Codex) dan Log masuk ChatGPT. Uji di *Cuba tanya ChatGPT*. Jika `codex` tidak dijumpai selepas pasang, tutup dan buka semula MatLex Hub (PATH baharu).

**Claude Code "belum log masuk".** Panel › Otak AI › Log masuk Claude (atau PowerShell: `claude`), log masuk dengan akaun Claude Pro, kemudian Semak semula.

**Push ke GitHub gagal.** Pasang Git for Windows (termasuk Git Credential Manager), kemudian dalam PowerShell: `git config --global user.name "Nama"`, `git config --global user.email "emel@contoh.com"`, dan cuba `git push` sekali di mana-mana repo untuk log masuk.

**Whisper perlahan.** Tukar model ke `base` atau `tiny` di Panel › Mesyuarat. Transkrip tetap disimpan walaupun lambat; ia akan siap selepas mesyuarat tamat.



**Mesyuarat tidak dihantar ke PC.** Pastikan phone bersambung ke Hub (ikon hijau). Senarai di skrin Mesyuarat menunjukkan *Menunggu PC* / *Menghantar ke PC %* / *Disimpan di PC ✓*. Jika sambungan putus semasa menghantar, ia bermula semula secara automatik. Audio di phone hanya dipadam selepas PC sahkan fail disimpan.

**Model gagal dimuat turun.** Perlu internet (huggingface.co). Ruang kosong sekurang-kurangnya 300 MB untuk `base`.

**Emel gagal.** Gmail perlukan *kata laluan app* (bukan kata laluan biasa) dan 2-Step Verification. Panel › Tetapan › Uji Gmail.

**OBS tak bersambung.** OBS › Tools › WebSocket Server Settings › Enable WebSocket server. Port asal 4455.

## Data

- Phone: tetapan, ingatan dan sejarah sembang disimpan dalam app sahaja (Settings › Data › Padam sejarah sembang; ingatan boleh dilihat dan dipadam di skrin Ingatan).
- PC: `%APPDATA%\MatLexHub` (tetapan, sijil, token, salinan repo, whisper) dan `Documents\MatLex` (mesyuarat, tangkapan skrin dalam `Pictures\MatLex`).

**Transkrip mesyuarat gagal serta-merta di PC lama.** whisper.cpp untuk Hub memerlukan CPU dengan AVX2 (kebanyakan PC sejak 2013). Pada PC tanpa AVX2, transkrip tidak dapat dibuat; rakaman tetap disimpan dalam `Documents\MatLex\Mesyuarat`.

**Release "Latest" bukan APK.** Pastikan rahsia `MATLEX_SIGN_PASS` sudah diset dan APK dibina dari cabang `main` (README langkah 0). Pautan terus: releases/latest/download/MatLex.apk.
