/* MatLex Hub · bahasa panel: BM (asal) atau English. Teks ditulis dalam BM; kamus ini menterjemah DOM bila English dipilih. */
'use strict';
(function () {
  const D = {
    'Utama': 'Home', 'Pair phone': 'Pair phone', 'Stream deck': 'Stream deck', 'Mesyuarat': 'Meetings', 'Ingatan': 'Memory', 'Tetapan': 'Settings', 'Log': 'Log',
    'Muka MatLex di PC': 'MatLex face on PC', 'Selamat datang': 'Welcome', 'Peranti bersambung': 'Connected devices', 'Belum ada phone': 'No phone yet', 'Rangkaian': 'Network', 'Peranti': 'Devices',
    'Tiada phone bersambung. Pergi ke': 'No phone connected. Go to', 'Cakap melalui MatLex': 'Speak through MatLex', 'Taip sesuatu dan phone MatLex akan menyebutnya.': 'Type something and the MatLex phone will say it.',
    'Contoh: Dah masuk waktu rehat!': 'Example: Break time!', 'Sebut': 'Say it', 'Panggil MatLex': 'Call MatLex', 'Senyap': 'Quiet', 'Semakan': 'Checklist',
    'Pair phone dengan QR': 'Pair a phone with QR', 'Phone: MatLex › Settings › Hub PC ›': 'Phone: MatLex › Settings › PC Hub ›', 'Pair dengan PC (imbas QR)': 'Pair with PC (scan QR)',
    'Muat semula QR': 'Refresh QR', 'Tukar token (putuskan semua)': 'Change token (disconnect all)', 'Cara sambung': 'How to connect', 'Hotspot PC': 'PC hotspot',
    '(paling selamat di kafe): Windows Settings › Network › Mobile hotspot › On. Sambungkan phone ke hotspot itu.': '(safest at a cafe): Windows Settings › Network › Mobile hotspot › On. Connect the phone to that hotspot.',
    'WiFi rumah': 'Home WiFi', ': tanda WiFi itu sebagai dipercayai di bawah, kemudian phone dan PC guna WiFi yang sama.': ': mark that WiFi as trusted below, then use the same WiFi on the phone and PC.',
    'Kabel USB': 'USB cable', ': hidupkan USB debugging di phone, kemudian jalankan': ': enable USB debugging on the phone, then run', 'Alamat dalam QR': 'Addresses in the QR', 'Cap jari sijil:': 'Certificate fingerprint:',
    'Butang ini muncul di phone (leret ke kiri dari muka MatLex) dan boleh dipanggil dengan suara: "MatLex,': 'These buttons appear on the phone (swipe left from MatLex\'s face) and work by voice: "MatLex,',
    'nama butang': 'button name', '+ Halaman': '+ Page', 'Namakan': 'Rename', 'Padam': 'Delete', '+ Butang': '+ Button', 'Set asal': 'Reset', 'Simpan ke phone': 'Save to phones', 'Butang': 'Button',
    'Pilih butang untuk diubah.': 'Choose a button to edit.', 'Status': 'Status', 'Menyemak…': 'Checking…', 'Pasang Claude Code: buka PowerShell dan taip': 'Install Claude Code: open PowerShell and type',
    'Buka PowerShell baharu, taip': 'Open a new PowerShell, type', 'sekali dan log masuk dengan akaun Claude Pro awak.': 'once and sign in with your Claude Pro account.',
    'Tekan butang di bawah supaya Claude Code boleh bercakap dengan MatLex (MCP) dan beritahu MatLex bila kerja siap.': 'Press the button below so Claude Code can talk to MatLex (MCP) and tell MatLex when work is done.',
    'Sambungkan Claude Code dengan MatLex': 'Connect Claude Code to MatLex', 'Semak semula': 'Check again', 'Pelan Claude Pro untuk kegunaan peribadi awak sahaja. Jangan kongsi hub ini dengan orang lain.': 'The Claude Pro plan is for your personal use only. Do not share this hub with others.',
    'Skill Claude': 'Claude skills', 'Benarkan MatLex guna skill Claude awak': 'Let MatLex use your Claude skills', 'Termasuk skill akaun claude.ai yang disalin oleh Claude Code ke PC ini, skill dalam ~/.claude/skills, dan skill dari plugin Claude Code.': 'Includes claude.ai account skills synced by Claude Code to this PC, skills in ~/.claude/skills, and skills from Claude Code plugins.',
    'Cuba tanya': 'Try a question', 'Contoh: terangkan apa itu MCP dalam 3 ayat': 'Example: explain MCP in 3 sentences', 'Tanya': 'Ask', 'Kerja berjadual': 'Scheduled jobs',
    'MatLex akan buat dan bacakan hasilnya. Contoh masa:': 'MatLex runs it and reads you the result. Time examples:', 'Bila': 'When', 'Apa yang perlu dibuat': 'What to do', 'Tambah': 'Add', 'App GitHub awak': 'Your GitHub apps',
    'Cakap di phone: "MatLex, ubah app Dashboard Cuaca, tambah butang refresh". Claude Code ubah di PC, MatLex tunjuk ringkasan, dan hanya push bila awak kata Ya. Perlu Git di PC yang sudah log masuk GitHub.': 'Say on the phone: "MatLex, modify the Dashboard Cuaca app, add a refresh button". Claude Code edits it on the PC, MatLex shows a summary, and it is pushed only when you say yes. Needs Git on the PC signed in to GitHub.',
    'Mesyuarat (transkrip offline)': 'Meetings (offline transcripts)', 'Model': 'Model', 'Bahasa': 'Language', 'Auto (BM + English bercampur)': 'Auto (mixed Malay + English)', 'Bahasa Melayu': 'Malay', 'Arab': 'Arabic',
    'Buat minit mesyuarat secara automatik bila tamat': 'Write meeting minutes automatically when done', 'Pasang / muat turun model': 'Install / download model', 'Buka folder': 'Open folder',
    'Audio dan transkrip disimpan di PC sahaja (Documents\\MatLex\\Mesyuarat). Pastikan semua peserta tahu mesyuarat dirakam.': 'Audio and transcripts stay on this PC (Documents\\MatLex\\Mesyuarat). Make sure everyone knows the meeting is recorded.',
    'Rakaman': 'Recordings', 'Ingatan MatLex': 'MatLex\'s memory', 'Dikongsi antara semua phone yang dipair. Fakta bertanda 🔒 rahsia: tidak pernah dihantar ke mana-mana AI.': 'Shared between all paired phones. Facts marked 🔒 are secret and never sent to any AI.',
    'Rangkaian dipercayai': 'Trusted networks', 'Hub hanya terima phone melalui hotspot PC, kabel USB, atau WiFi dalam senarai ini. Di kafe, jangan tambah WiFi kafe.': 'The hub only accepts phones over the PC hotspot, USB cable, or WiFi in this list. At a cafe, do not add the cafe WiFi.',
    'Nama WiFi (SSID)': 'WiFi name (SSID)', 'Tambah WiFi semasa': 'Add current WiFi', 'Benarkan hotspot PC (192.168.137.x)': 'Allow PC hotspot (192.168.137.x)', 'Benarkan kabel USB (adb reverse)': 'Allow USB cable (adb reverse)',
    'Kebenaran kawalan PC': 'PC control permissions', 'Benarkan = phone sahaja sudah cukup · Tanya di PC = keluar tetingkap di PC juga · Tutup = tidak dibenarkan.': 'Allow = the phone is enough · Ask on PC = also confirm on the PC screen · Off = not allowed.',
    'tidak berubah jika kosong': 'unchanged if empty', 
    'Gmail (hantar emel melalui MatLex)': 'Gmail (send email through MatLex)', 'Alamat Gmail': 'Gmail address',
    'Kata laluan app Google': 'Google app password', '16 huruf dari myaccount.google.com/apppasswords': '16 letters from myaccount.google.com/apppasswords', 'Uji Gmail': 'Test Gmail',
    'Alamat WebSocket': 'WebSocket address', 'Kata laluan OBS': 'OBS password', 'Umum': 'General', 'Nama hub': 'Hub name', 'Nama awak (untuk phone baharu)': 'Your name (for new phones)',
    'Perkataan gangguan untuk mod fokus': 'Distraction words for focus mode', 'Buka muka MatLex bila hub bermula': 'Open MatLex\'s face when the hub starts', 'Mulakan MatLex Hub bila Windows dihidupkan': 'Start MatLex Hub with Windows',
    'Simpan': 'Save', 'Folder data hub': 'Hub data folder', 'Batal': 'Cancel', 'Bahasa panel': 'Panel language',
    'Hotspot PC aktif': 'PC hotspot on', 'Tiada WiFi': 'No WiFi', 'Hotspot': 'Hotspot', 'Disekat': 'Blocked', 'USB sahaja': 'USB only', 'Phone boleh bersambung': 'Phones can connect', 'Hanya hotspot PC / USB diterima': 'Only PC hotspot / USB accepted',
    'Sedia': 'Ready', 'Belum': 'Not yet', 'Kawalan PC sedia': 'PC control ready', 'Kawalan PC sedang bermula…': 'PC control starting…', 'Kawalan PC hanya untuk Windows': 'PC control is Windows only',
    'Rangkaian selamat untuk phone': 'Network is safe for phones', 'Hidupkan hotspot PC atau tanda WiFi rumah sebagai dipercayai': 'Turn on the PC hotspot or mark your home WiFi as trusted', 'Phone MatLex bersambung': 'MatLex phone connected',
    'Claude Code dijumpai': 'Claude Code found', 'Claude Code belum dipasang (pilihan)': 'Claude Code not installed (optional)', 'Whisper sedia untuk mesyuarat': 'Whisper ready for meetings', 'Whisper belum dipasang (pilihan)': 'Whisper not installed (optional)',
    'Gmail disediakan': 'Gmail set up', 'Gmail belum disediakan (pilihan)': 'Gmail not set up (optional)',
    'Putuskan': 'Disconnect', 'Sekat': 'Block', 'Sekat peranti ini? Ia tidak boleh sambung lagi sehingga dibuka di tetapan.': 'Block this device? It cannot connect again until unblocked in settings.', 'Dihantar': 'Sent',
    'Tiada hotspot PC atau WiFi dipercayai sekarang. QR ini hanya untuk kabel USB. Hidupkan hotspot PC atau tanda WiFi rumah di Tetapan, kemudian muat semula QR.': 'No PC hotspot or trusted WiFi right now. This QR only works over USB. Turn on the PC hotspot or mark your home WiFi in Settings, then refresh the QR.',
    'Phone boleh bersambung melalui hotspot PC ini.': 'Phones can connect through this PC hotspot.', 'Tukar token? Semua phone akan terputus dan perlu imbas QR baharu.': 'Change the token? All phones will disconnect and must scan the new QR.', 'Token ditukar': 'Token changed',
    'Mic hidup/tutup': 'Mic on/off', 'Tutup mic': 'Mute mic', 'Buka mic': 'Unmute mic', 'Volume naik': 'Volume up', 'Volume turun': 'Volume down', 'Main / jeda': 'Play / pause', 'Lagu seterusnya': 'Next song', 'Lagu sebelum': 'Previous song',
    'Henti muzik': 'Stop music', 'Tangkap skrin': 'Screenshot', 'Kunci PC': 'Lock PC', 'Buka folder MatLex': 'Open MatLex folder', 'Tutup PC': 'Shut down PC', 'Restart PC': 'Restart PC', 'Batal tutup PC': 'Cancel shutdown',
    'Mula/henti rakam': 'Start/stop recording', 'Mula/henti live': 'Start/stop stream', 'Jeda rakaman': 'Pause recording', 'Tukar scene': 'Switch scene', 'Mute input (mic)': 'Mute input (mic)',
    'Kawalan PC': 'PC control', 'Buka laman web': 'Open website', 'Buka app': 'Open app', 'Taip teks': 'Type text', 'Tekan kekunci': 'Press keys', 'tiada tindakan': 'no action',
    'Halaman kosong.': 'Empty page.', 'Butang baharu': 'New button', 'Nama halaman:': 'Page name:', 'Padam halaman ini?': 'Delete this page?', 'Deck disimpan dan dihantar ke phone': 'Deck saved and sent to phones',
    'Kembalikan deck asal? Perubahan awak akan hilang.': 'Restore the default deck? Your changes will be lost.', 'Deck asal dipulihkan': 'Default deck restored', 'Arahan': 'Command', 'Tindakan OBS': 'OBS action', 'Nama scene': 'Scene name',
    'Ambil senarai scene dari OBS': 'Get scenes from OBS', 'Nama input': 'Input name', 'Alamat': 'Address', 'Nama app (seperti dalam Start Menu)': 'App name (as in the Start Menu)', 'Teks': 'Text',
    'Kekunci (^ = Ctrl, % = Alt, + = Shift, {ENTER}, {F5})': 'Keys (^ = Ctrl, % = Alt, + = Shift, {ENTER}, {F5})', 
    'Label': 'Label', 'Ikon': 'Icon', 'Perkataan suara lain (pisahkan dengan koma)': 'Other voice phrases (comma separated)', 'Jenis tindakan': 'Action type', 'Uji sekarang': 'Test now', 'Padam butang': 'Delete button',
    'Tekan "Simpan ke phone" selepas selesai.': 'Press "Save to phones" when done.', 'Padam butang ini?': 'Delete this button?', 'Claude Code belum dijumpai di PC ini.': 'Claude Code was not found on this PC.',
    'akaun claude.ai': 'claude.ai account', 'peribadi': 'personal', 'Tiada skill dijumpai lagi. Skill akaun claude.ai akan muncul selepas Claude Code log masuk dengan akaun awak dan dibuka sekali.': 'No skills found yet. claude.ai account skills appear after Claude Code signs in with your account and is opened once.',
    'MatLex boleh guna skill': 'MatLex can use skills', 'Skill dimatikan untuk MatLex': 'Skills turned off for MatLex', 'Claude Code disambungkan dengan MatLex': 'Claude Code connected to MatLex', 'Ada langkah yang gagal, lihat di bawah': 'Some steps failed, see below',
    'Claude sedang berfikir…': 'Claude is thinking…', '(gagal)': '(failed)', 'Jalankan': 'Run', 'Tiada kerja berjadual. Boleh juga minta dari phone: "MatLex, setiap pagi hari bekerja pukul 8 ringkaskan berita teknologi".': 'No scheduled jobs. You can also ask from the phone: "MatLex, every weekday at 8 am summarise tech news".',
    'Ditambah': 'Added', 'Sedang dijalankan…': 'Running…', 'Padam kerja ini?': 'Delete this job?', 'Belum ada rakaman. Di phone: "MatLex, mula rakam mesyuarat".': 'No recordings yet. On the phone: "MatLex, start recording the meeting".',
    'Whisper sedia': 'Whisper ready', 'Transkrip siap': 'Transcript ready', 'Sedang menulis…': 'Writing…', 'Minit siap': 'Minutes ready', 'Buka': 'Open', 'Minit': 'Minutes', 'Transkrip': 'Transcribe', 'Buat minit': 'Write minutes',
    'transkrip ✓': 'transcript ✓', 'belum ditranskrip': 'not transcribed', '· minit ✓': '· minutes ✓', 'Lupakan': 'Forget', 'Belum ada. Di phone: "MatLex, ingat yang saya suka kopi tanpa gula".': 'Nothing yet. On the phone: "MatLex, remember that I like coffee without sugar".',
    'Lupakan fakta ini di semua phone?': 'Forget this fact on all phones?', 'Muzik (main/jeda/lagu)': 'Music (play/pause/songs)', 'Volume': 'Volume', 'Mic PC': 'PC mic', 
    'Hantar emel': 'Send email', 'Ubah app GitHub': 'Modify GitHub apps', 'Benarkan': 'Allow', 'Tanya di PC': 'Ask on PC', 'Tutup': 'Off', '•••••••• (sudah disimpan; isi untuk tukar)': '•••••••• (saved; type to replace)',
    'Tiada WiFi dipercayai.': 'No trusted WiFi.', 'PC tidak bersambung ke WiFi': 'The PC is not on WiFi', 'Tetapan disimpan': 'Settings saved', 'Buang': 'Remove',
    'Gmail OK': 'Gmail OK', 'Peranti disekat': 'Blocked devices', 'Buka sekatan': 'Unblock', 'Sekatan dibuka': 'Unblocked', 'Sekat peranti ini? Ia tidak boleh sambung lagi sehingga sekatan dibuka di bawah senarai ini.': 'Block this device? It cannot connect again until it is unblocked below this list.', 'Tiada cara phone boleh bersambung sekarang. Hidupkan hotspot PC, tanda WiFi rumah atau benarkan kabel USB di Tetapan, kemudian muat semula QR.': 'No way for a phone to connect right now. Turn on the PC hotspot, trust your home WiFi or allow the USB cable in Settings, then refresh the QR.', 'Senyapkan PC': 'Mute PC', 'Halaman': 'Page', 'Mencari whisper.cpp untuk Windows…': 'Looking for whisper.cpp for Windows…', 'Membuka zip…': 'Unzipping…', 'Whisper sedia ✓': 'Whisper ready ✓', 'Mentranskrip… (boleh ambil masa)': 'Transcribing… (this can take a while)', 'Whisper belum dipasang': 'Whisper is not installed', 'Apa yang perlu dibuat?': 'What should be done?', 'Masa tidak difahami. Contoh: "daily 08:00", "weekdays 7:30", "jumaat 21:00", "2026-12-31 20:00"': 'Time not understood. Examples: "daily 08:00", "weekdays 7:30", "friday 21:00", "2026-12-31 20:00"', 'Butang tiada di hub': 'Button not found in the hub', 'PC tidak menjawab': 'The PC did not respond', 'Ejen PC belum sedia': 'The PC agent is not ready yet', 'deck tidak sah': 'invalid deck', 'OBS tidak dapat dihubungi. Pastikan OBS dibuka dan WebSocket Server dihidupkan.': 'Cannot reach OBS. Make sure OBS is open and the WebSocket Server is on.', 'OBS terputus': 'OBS disconnected', '✗ Claude Code tidak dijumpai. Pasang dulu, kemudian jalankan semula.': '✗ Claude Code not found. Install it first, then run again.', '✗ Node.js tidak dijumpai. Pasang Node.js LTS dari https://nodejs.org, kemudian jalankan semula.': '✗ Node.js not found. Install Node.js LTS from https://nodejs.org, then run again.', '✓ MCP "matlex" didaftarkan (Claude Code boleh guna matlex_say, matlex_alert, matlex_remind, matlex_emotion, matlex_status)': '✓ MCP "matlex" registered (Claude Code can use matlex_say, matlex_alert, matlex_remind, matlex_emotion, matlex_status)', '✓ Hook dipasang: MatLex akan beritahu bila Claude Code siap atau perlukan perhatian': '✓ Hook installed: MatLex will tell you when Claude Code is done or needs attention', 'Siap! Mulakan semula sesi Claude Code yang sedang dibuka.': 'Done! Restart any open Claude Code session.', 'Ada langkah yang gagal.': 'Some steps failed.', 'Bunyi PC disenyapkan': 'PC sound muted', 'Bunyi PC dibuka': 'PC sound on', 'Mic PC ditutup': 'PC mic off', 'Mic PC dibuka': 'PC mic on', 'Muzik dihentikan': 'Music stopped', 'PC dikunci': 'PC locked', 'Laman dibuka': 'Page opened', 'Folder dibuka': 'Folder opened', 'Ditaip': 'Typed', 'PC akan ditutup dalam 30 saat': 'The PC will shut down in 30 seconds', 'PC akan restart dalam 30 saat': 'The PC will restart in 30 seconds', 'Tutup PC dibatalkan': 'PC shutdown cancelled', 'Whisper belum dipasang di PC. Audio tetap disimpan; transkrip boleh dibuat kemudian dari panel Hub.': 'Whisper is not installed on the PC. The audio is still saved; you can transcribe it later from the Hub panel.', 'Claude Code belum dipasang di PC. Pasang dulu, kemudian log masuk dengan akaun Claude Pro.': 'Claude Code is not installed on the PC. Install it, then sign in with your Claude Pro account.',
    'Tiada phone MatLex bersambung': 'No MatLex phone connected', 'panduan': 'guide',
    /* --- MatLex: Otak AI (ChatGPT melalui Codex, Claude melalui Claude Code) --- */
    'Otak AI': 'AI brain', 'ChatGPT (Codex) · AI utama': 'ChatGPT (Codex) · main AI', 'Pasang Node.js LTS dari': 'Install Node.js LTS from', '(jika belum ada).': '(if you do not have it yet).', 'Tekan': 'Press',
    'Pasang ChatGPT (Codex)': 'Install ChatGPT (Codex)', '. Satu tetingkap hitam akan pasang Codex CLI. Tunggu sampai tertulis Siap.': '. A black window installs the Codex CLI. Wait until it says Siap (done).',
    'Log masuk ChatGPT': 'Sign in to ChatGPT', '. Pelayar akan buka: pilih': '. A browser opens: choose',
    'dan log masuk dengan akaun ChatGPT awak (Free atau Go pun boleh). Kata laluan dimasukkan dalam pelayar, bukan dalam Hub.': 'and sign in with your ChatGPT account (Free or Go is fine). The password goes into the browser, never into the Hub.',
    '. Status patut tertulis': '. The status should say', 'log masuk ✓': 'signed in ✓', 'ChatGPT boleh cari di internet (berita, harga, jadual)': 'ChatGPT can search the internet (news, prices, schedules)',
    'AI untuk kerja Hub': 'AI for Hub tasks', 'Phone pilih AI untuk setiap soalan: ChatGPT, kecuali awak sebut "guna Claude, ..." (satu soalan) atau "tukar ke Claude". Tetapan di bawah untuk kerja yang Hub buat sendiri.': 'The phone picks the AI for each question: ChatGPT, unless you say "guna Claude, ..." (one question) or "tukar ke Claude". The settings below are for work the Hub does itself.',
    'Minit mesyuarat': 'Meeting minutes', 'Butang deck "Tanya AI"': 'Deck button "Ask AI"', 'Cuba tanya ChatGPT': 'Try asking ChatGPT', 'Cuba tanya Claude': 'Try asking Claude',
    'Claude (Claude Code) · bila diminta': 'Claude (Claude Code) · when asked', 'Log masuk Claude': 'Sign in to Claude', '(atau buka PowerShell baharu dan taip': '(or open a new PowerShell and type',
    ') dan log masuk dengan akaun Claude Pro awak.': ') and sign in with your Claude Pro account.',
    'Cakap di phone: "MatLex, ubah app Dashboard Cuaca, tambah butang refresh". ChatGPT (atau Claude jika awak pilih) ubah di PC, MatLex tunjuk ringkasan, dan hanya push bila awak kata Ya. Perlu Git di PC yang sudah log masuk GitHub.': 'Say on the phone: "MatLex, ubah app Dashboard Cuaca, tambah butang refresh". ChatGPT (or Claude if you chose it) edits it on the PC, MatLex shows a summary, and pushes only when you say yes. Needs Git on the PC signed in to GitHub.',
    'ChatGPT sedia': 'ChatGPT ready', 'Log masuk ChatGPT di tab Otak AI': 'Sign in to ChatGPT in the AI brain tab', 'Pasang ChatGPT di tab Otak AI': 'Install ChatGPT in the AI brain tab',
    'ChatGPT belum log masuk (tab Otak AI)': 'ChatGPT not signed in (AI brain tab)', 'ChatGPT (Codex) belum dipasang (tab Otak AI)': 'ChatGPT (Codex) not installed (AI brain tab)', 'ChatGPT (Codex) sedia': 'ChatGPT (Codex) ready',
    '○ ChatGPT (Codex CLI) belum dipasang di PC ini.': '○ ChatGPT (Codex CLI) is not installed on this PC.', 'belum log masuk': 'not signed in', 'Tetingkap pemasangan dibuka': 'Install window opened',
    'Log masuk dalam pelayar yang dibuka': 'Sign in in the browser that opened', 'ChatGPT sedang berfikir…': 'ChatGPT is thinking…', 'Log masuk dalam tetingkap yang dibuka': 'Sign in in the window that opened', 'Disimpan': 'Saved',
    'Claude ada': 'Claude available', 'Claude tiada': 'Claude not installed', 'Benarkan ChatGPT (Codex) menjawab': 'Allow ChatGPT (Codex) to answer', 'Model ChatGPT (kosong = lalai Codex)': 'ChatGPT model (empty = Codex default)', 'lalai': 'default',
    'log masuk dengan akaun ChatGPT awak. Plus atau lebih tinggi disyorkan: Free/Go mungkin terhad atau tiada Codex CLI. Kata laluan dimasukkan dalam pelayar, bukan dalam Hub.': 'and sign in with your ChatGPT account. Plus or higher is recommended: Free/Go may be limited or may not include the Codex CLI. The password goes into the browser, never into the Hub.',
    'ChatGPT belum log masuk di PC. Buka MatLex Hub › Otak AI › Log masuk ChatGPT.': 'ChatGPT is not signed in on the PC. Open MatLex Hub › AI brain › Sign in to ChatGPT.', 'Had ChatGPT dah habis buat masa ni.': 'The ChatGPT limit is used up for now.', 'ChatGPT ambil masa terlalu lama.': 'ChatGPT took too long.',
    'ChatGPT (Codex) dimatikan di Hub': 'ChatGPT (Codex) is turned off in the Hub', 'ChatGPT (Codex CLI) belum dipasang di PC. Buka MatLex Hub › Otak AI untuk pasang.': 'ChatGPT (Codex CLI) is not installed on the PC. Open MatLex Hub › AI brain to install it.', 'ChatGPT (Codex) tidak menjawab': 'ChatGPT (Codex) did not answer', 'Ditolak di PC': 'Declined on the PC',
    'Pasang Node.js LTS dahulu (pelayar dibuka), kemudian tutup dan buka semula MatLex Hub dan tekan Pasang ChatGPT sekali lagi.': 'Install Node.js LTS first (browser opened), then close and reopen MatLex Hub and press Install ChatGPT again.',
    'Tanya AI (ChatGPT / Claude)': 'Ask AI (ChatGPT / Claude)', 'Tanya Claude': 'Ask Claude', 'Arahan untuk AI (jawapan dibacakan MatLex)': 'Instruction for the AI (MatLex reads the answer aloud)', 'Ikut tetapan Otak AI': 'Follow the AI brain setting',
  };
  const P = [
    [/^WiFi dipercayai: (.+)$/, 'Trusted WiFi: $1'], [/^WiFi tidak dipercayai: (.+)$/, 'Untrusted WiFi: $1'],
    [/^WiFi "(.+)" dipercayai\. Phone dalam WiFi yang sama boleh bersambung\.$/, 'WiFi "$1" is trusted. Phones on the same WiFi can connect.'],
    [/^Percayai WiFi "(.+)"\? Jangan lakukan ini untuk WiFi kafe atau awam\.$/, 'Trust WiFi "$1"? Do not do this for cafe or public WiFi.'],
    [/^(\d+) jam$/, '$1 h'], [/^(\d+) scene dijumpai$/, '$1 scenes found'],
    [/^([✓○]) whisper\.cpp (ada|belum dipasang) · ([✓○]) model (\S+) (ada|belum dimuat turun)$/, (m, a, b, c, n, d) => `${a} whisper.cpp ${b === 'ada' ? 'installed' : 'not installed'} · ${c} model ${n} ${d === 'ada' ? 'ready' : 'not downloaded'}`],
    [/^Sedang merakam: (.+)$/, 'Recording now: $1'],
    [/^(ChatGPT|Claude(?: Code)?) sedang ubah (.+)…$/, '$1 is changing $2…'], [/^(ChatGPT|Claude(?: Code)?) selesai dengan (.+)$/, '$1 finished with $2'], [/^Hanya untuk Windows\. Jalankan sendiri: (.+)$/, 'Windows only. Run it yourself: $1'], [/^(ChatGPT|Claude) sedang buat…$/, '$1 is working…'],
    [/^Kebenaran "(.+)" dimatikan di Hub(?: PC)?$/, (m, k) => `Permission "${({ 'tutup PC': 'shut down PC', 'restart PC': 'restart PC', 'menaip di PC': 'typing on the PC', 'tekan kekunci di PC': 'pressing keys on the PC', 'buka app': 'open apps', 'buka laman': 'open websites', 'kunci PC': 'lock PC', 'tangkap skrin': 'screenshot', mic: 'mic', volume: 'volume', muzik: 'music' })[k] || k}" is turned off in the hub`],
    [/^Hari bekerja (\d\d:\d\d)$/, 'Weekdays $1'], [/^Setiap hari (\d\d:\d\d)$/, 'Every day $1'], [/^Hujung minggu (\d\d:\d\d)$/, 'Weekends $1'],
    [/^Terakhir: (.+)$/, 'Last: $1'],
    [/^Muat turun whisper\.cpp ?(\d+%)?$/, (m, p) => `Downloading whisper.cpp ${p || ''}`.trim()], [/^Siap: (\d+) segmen$/, 'Done: $1 segments'],
    [/^Volume (\d+)%$/, 'Volume $1%'], [/^Membuka (.+)$/, 'Opening $1'], [/^Tangkapan skrin disimpan: (.+)$/, 'Screenshot saved: $1'],
    [/^✓ Claude Code: (.+)$/, '✓ Claude Code: $1'], [/^✓ Node: (.+?)( \(Electron Hub sebagai Node\))?$/, (m, n, e) => `✓ Node: ${n}${e ? ' (Electron Hub as Node)' : ''}`],
    [/^✗ Gagal daftar MCP: (.*)$/s, '✗ Could not register MCP: $1'], [/^✓ Sandaran: (.+)$/, '✓ Backup: $1'], [/^✗ Hook: (.+)$/, '✗ Hook: $1'],
    [/^((?:Ahad|Isnin|Selasa|Rabu|Khamis|Jumaat|Sabtu)(?:, (?:Ahad|Isnin|Selasa|Rabu|Khamis|Jumaat|Sabtu))*) (\d\d:\d\d)$/, (m, d, t) => d.replace(/Ahad|Isnin|Selasa|Rabu|Khamis|Jumaat|Sabtu/g, x => ({ Ahad: 'Sun', Isnin: 'Mon', Selasa: 'Tue', Rabu: 'Wed', Khamis: 'Thu', Jumaat: 'Fri', Sabtu: 'Sat' })[x]) + ' ' + t],
    [/^· (akaun claude\.ai|peribadi|plugin)$/, (m, a) => '· ' + ({ 'akaun claude.ai': 'claude.ai account', peribadi: 'personal', plugin: 'plugin' })[a]],
    [/^transkrip ✓ · minit ✓$/, 'transcript ✓ · minutes ✓'],
    [/^(\S+) · ([\d.]+ [MG]B) · (.+)$/, (m, n, sz, d) => `${n} · ${sz} · ${({ 'laju, kurang tepat': 'fast, less accurate', laju: 'fast', 'seimbang (disyorkan)': 'balanced (recommended)', 'tepat, perlahan': 'accurate, slow', 'paling tepat untuk PC laju': 'most accurate for fast PCs', 'paling tepat, perlukan PC kuat': 'most accurate, needs a strong PC' })[d] || d}`]
  ];
  let lang = 'ms';
  function t(s) {
    if (lang !== 'en' || s == null) return s;
    const str = String(s), core = str.trim(); if (!core) return str;
    let out = D[core];
    if (out == null) for (const [re, rep] of P) if (re.test(core)) { out = core.replace(re, rep); break; }
    return out == null ? str : str.replace(core, out);
  }
  const O = '__lkOrig';
  function tr(n) {
    if (n.nodeType === 3) {
      const p = n.parentNode; if (!p || /^(SCRIPT|STYLE|CODE)$/.test(p.nodeName) || (p.closest && p.closest('#logList,[data-noi18n]'))) return;
      const out = t(n.data); if (out !== n.data) { n[O] = n.data; n.data = out; }
    } else if (n.nodeType === 1 && n.getAttribute) {
      for (const a of ['placeholder', 'title']) { const v = n.getAttribute(a); if (v) { const o = t(v); if (o !== v) { n[O + a] = v; n.setAttribute(a, o); } } }
    }
  }
  function walk(root) { tr(root); const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); let n; while ((n = w.nextNode())) tr(n); }
  function restore() {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); let n;
    while ((n = w.nextNode())) { if (n[O] != null) { n.data = n[O]; n[O] = null; } for (const a of ['placeholder', 'title']) if (n[O + a]) { n.setAttribute(a, n[O + a]); n[O + a] = null; } }
  }
  new MutationObserver(list => {
    if (lang !== 'en') return;
    for (const m of list) { if (m.type === 'childList') m.addedNodes.forEach(walk); else tr(m.target); }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title'] });
  const nativeConfirm = window.confirm.bind(window);
  window.confirm = msg => nativeConfirm(t(msg));
  window.panelI18n = {
    t, get lang() { return lang; },
    set(l) { lang = l === 'en' ? 'en' : 'ms'; document.documentElement.lang = lang; if (lang === 'en') walk(document.body); else restore(); }
  };
})();
