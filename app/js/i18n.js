/* MatLex · bahasa antara muka: Bahasa Melayu (asal) atau English.
   Teks UI ditulis dalam BM. Bila English dipilih, kamus di bawah menterjemah:
   - setiap nod teks & atribut (placeholder, title, aria-label) yang muncul dalam DOM (MutationObserver)
   - teks yang MatLex sebut sendiri (pengumuman, jawapan pantas) melalui L.t()
   Jawapan AI tidak disentuh (AI menjawab ikut bahasa pemilik). */
(function () {
  'use strict';
  const L = window.L;
  if (!L.S.uiLang) { L.S.uiLang = /^ms|^id/i.test(navigator.language || '') ? 'ms' : 'en'; L.save(); }

  const D = {
    /* --- skrin utama & HTML --- */
    'Waktu solat': 'Prayer times', 'Jam & solat': 'Clock & prayer', 'App saya': 'My apps', 'Ingatan': 'Memory',
    'Mula rakam': 'Start recording', 'Ingatan MatLex': 'MatLex\'s memory', 'Rahsia': 'Secret', 'Simpan': 'Save',
    'Fakta "rahsia" kekal dalam phone dan tidak dihantar kepada AI.': '"Secret" facts stay on this phone and are never sent to any AI.',
    'Jawab "ya" atau "tak", atau tunjuk ibu jari.': 'Answer "yes" or "no", or show a thumb.', 'Tak': 'No', 'Ya': 'Yes',
    'Tekan untuk henti': 'Tap to stop', 'Tunda 5 minit': 'Snooze 5 min', 'Halakan kamera ke QR di MatLex Hub (PC)': 'Point the camera at the QR in MatLex Hub (PC)', 'Batal': 'Cancel',
    'Tekan untuk bangunkan MatLex': 'Tap to wake MatLex', 'MatLex perlukan mikrofon dan kamera.': 'MatLex needs the microphone and camera.',
    'Muka MatLex': 'MatLex\'s face', 'Jam dan solat': 'Clock and prayer', 'Kawalan': 'Controls', 'Cakap': 'Talk', 'Taip': 'Type', 'Hantar': 'Send',
    'Kembali': 'Back', 'Dari': 'From', 'Ke': 'To', 
    'Tutup app': 'Close app', 'Henti audio': 'Stop audio', 'Imbas QR': 'Scan QR', 'Taip mesej...': 'Type a message...', 'Tambah fakta, contoh: Saya suka kopi tanpa gula': 'Add a fact, e.g. I like coffee without sugar',
    /* --- status & ui.js --- */
    'Mendengar…': 'Listening…', 'Merakam mesyuarat': 'Recording meeting', 'Ya?': 'Yes?', 'Mikrofon tidak dibenarkan': 'Microphone not allowed',
    'Pengecaman suara tiada; guna papan kekunci': 'Speech recognition unavailable; use the keyboard', 'Tak dengar la… cuba lagi?': 'Didn\'t catch that… try again?',
    'Kejap ya…': 'One moment…', 'Sekejap, saya cari…': 'Hang on, let me look…', 'Hmm, biar saya fikir…': 'Hmm, let me think…',
    
    'Eh, geli la!': 'Hey, that tickles!', 'Pening saya!': 'I\'m dizzy!', 'Okay okay, saya bangun!': 'Okay okay, I\'m awake!', 'Ada notifikasi dari PC.': 'There\'s a notification from your PC.',
    'Ya atau tak?': 'Yes or no?', 'Pomodoro selesai. Tahniah!': 'Pomodoro complete. Well done!', 'Masa tamat!': 'Time\'s up!', 'Selesai untuk hari ini': 'All done for today', 'Memuatkan…': 'Loading…', 'Tetapkan bandar di Settings': 'Set your city in Settings',
    'Sambung Hub PC untuk butang PC': 'Connect the PC Hub for PC buttons', 
    'Henti dan simpan': 'Stop and save', 
    'Transkrip akan muncul di sini.': 'The transcript will appear here.', 'Padam': 'Delete', 'Belum ada ingatan.': 'No memories yet.', 'Tahan butang ini untuk guna': 'Hold this button to use it',
    'Awak': 'You', 'Dia': 'Them', 'PC: terputus': 'PC: disconnected',
    'Reboot memori saya sekarang?': 'Reboot my memory core now?', 'Reboot selesai. Semua memori saya selamat, dan saya rasa segar semula!': 'Reboot complete. All my memories are safe, and I feel brand new!',
    'Fokus': 'Focus', 'Rehat': 'Break', 'Hub PC tidak bersambung': 'PC Hub not connected', 'Gagal': 'Failed', 'Timer 5 minit bermula': '5 minute timer started',
    'Sijil PC tak sepadan. Pair semula dengan QR.': 'PC certificate mismatch. Pair again with the QR.', 'Kamera tidak dibenarkan.': 'Camera not allowed.',
    'Mula rakam mesyuarat? Pastikan semua peserta tahu mesyuarat ini dirakam.': 'Start recording the meeting? Make sure everyone knows it is being recorded.', 'Dibatalkan': 'Cancelled',
    'Rakaman bermula; transkrip di PC.': 'Recording started; transcript on the PC.',
    'Buka kunci phone dulu': 'Unlock the phone first', 'Phone berkunci: buka kunci dahulu': 'Phone is locked: unlock it first', 'Dibatalkan oleh pemilik': 'Cancelled by the owner', 'PC terputus seketika: transkrip penuh dibuat selepas mesyuarat tamat': 'PC disconnected briefly: the full transcript is made after the meeting ends', 'Rakaman bermula; audio disimpan dalam phone. Transkrip dibuat bila PC bersambung.': 'Recording started; audio is kept on the phone. The transcript is made when the PC connects.', 'MatLex guna waktu solat dalam phone (tanpa internet). Untuk data rasmi JAKIM sebulan, cakap "MatLex, kemas kini waktu solat JAKIM".': 'MatLex uses prayer times calculated on the phone (no internet). For the official monthly JAKIM data, say "MatLex, update prayer times".', 'ChatGPT sedang buat…': 'ChatGPT is working on it…', 'tiada earbud': 'no earbuds', 'sedia': 'ready', 'MatLex di belakang': 'MatLex in background', 'menyambung': 'connecting', 'ralat Bluetooth': 'Bluetooth error', 'panggilan telefon': 'phone call', 'earbud tidak stabil: guna mic phone': 'earbuds unstable: using phone mic',
    'Okay, waktu solat disorok.': 'Okay, prayer times hidden.', 'Ini waktu solat. Data sedang dimuatkan.': 'Here are the prayer times. Data is loading.', 'Sentiasa tunjuk waktu solat di skrin jam': 'Always show prayer times on the clock screen', 'Bila dimatikan: sebut "tunjuk waktu solat" atau buka Menu › Jam & solat (dipapar 30 saat).': 'When off: say "show prayer times" or open Menu › Clock & prayer (shown for 30 seconds).',
    'Mod selamat: kamera latar dimatikan sementara': 'Safe mode: background camera turned off for now', 'Kamera latar dimatikan untuk elak MatLex tertutup sendiri. Boleh hidupkan semula di Settings › Kamera.': 'Background camera turned off to stop MatLex closing by itself. You can turn it back on in Settings › Camera.', 'Kamera latar (mata ikut muka, isyarat tangan) dimatikan secara lalai: pada sesetengah phone/tablet, kamera dalam WebView boleh menyebabkan MatLex tertutup sendiri. Hidupkan jika awak mahu cuba.': 'The background camera (eyes follow my face, hand gestures) is off by default: on some phones/tablets the WebView camera can make MatLex close by itself. Turn it on if you want to try.',
    'Tekan Kembali sekali lagi untuk sorok MatLex': 'Press Back again to hide MatLex',
    'Salin log sesi ini': 'Copy this session log', 'Maaf, saya tersasul bahasa. Boleh ulang soalan tadi?': 'Sorry, I slipped into another language. Could you repeat the question?', 'Belum. Saya cuba sambung ke Hub PC tapi tak dapat. Pastikan MatLex Hub dibuka di PC dan phone guna hotspot PC atau WiFi yang dipercayai.': 'Not yet. I am trying to reach the PC Hub but cannot. Make sure MatLex Hub is open on the PC and the phone is on the PC hotspot or a trusted WiFi.', 'Belum. Phone ini belum di-pair dengan PC. Buka MatLex Hub di PC, kemudian Settings › Hub PC › Pair dengan PC dan imbas QR.': 'Not yet. This phone is not paired with a PC. Open MatLex Hub on the PC, then Settings › PC Hub › Pair with PC and scan the QR.', 'Gagal kemas kini waktu solat. Cuba lagi bila ada internet.': 'Could not update prayer times. Try again when online.', '(kosong)': '(empty)', 'tahan': 'hold', 'rahsia': 'secret', 'Tutup': 'Close', 'Kompas kiblat': 'Qibla compass', 'ANDA': 'YOU', 'Hujan renyai': 'Light showers', 'Saya perlukan bandar awak dulu. Tetapkan di Settings.': 'I need your city first. Set it in Settings.', 'Cuaca, banjir, laut dan keadaan offshore ikut profil lokasi (Kemaman, Irong Barat dan lain-lain)': 'Weather, floods, sea and offshore conditions by location profile (Kemaman, Irong Barat and others)', 'Panduan dan pemantauan cuaca offshore: angin, ombak, swell, pasang surut, ribut petir, kapal': 'Offshore weather guide and monitoring: wind, waves, swell, tides, thunderstorms, vessels', 'Pemantauan banjir dan cuaca di darat: paras sungai JPS, hujan, risiko banjir, amaran MET': 'Onshore flood and weather monitoring: JPS river levels, rain, flood risk, MET warnings', 'Panduan doa solat, wirid dan zikir, doa harian': 'Guide to prayers in solat, wirid and zikir, daily duas', 'Doa dalam solat, wirid dan zikir selepas solat, doa harian, dengan audio bacaan': 'Prayers in solat, wirid and zikir after solat, daily duas, with recitation audio', 'Penjejak kecergasan harian': 'Daily fitness tracker', 'Sekejap, saya jawab soalan sebelum ini dulu.': 'One moment, I am answering the previous question first.', 'Terlepas semasa phone mati': 'Missed while the phone was off', 'Gagal simpan rakaman dalam pelayar': 'Could not save the recording in the browser', 'Storan phone penuh: rakaman mesyuarat mungkin tidak lengkap': 'Phone storage is full: the meeting recording may be incomplete', 'Rendah': 'Low', 'Tinggi': 'High', 'Sebut fakta yang hendak dilupakan dengan lebih jelas.': 'Say the fact to forget more clearly.', 'Fakta itu tiada dalam ingatan.': 'That fact is not in memory.', 'Wake word offline tiada dalam APK ini.': 'Offline wake word is not in this APK.', 'Bersedia: sebut': 'Get ready: say', 'sekali, macam biasa awak panggil': 'once, the way you normally call it', 'Sebut "MatLex" sekarang!': 'Say "MatLex" now!', 'Mic tak dapat dibuka': 'Could not open the mic', 'Tak dengar apa-apa. Cuba lagi dengan suara lebih kuat.': 'Heard nothing. Try again a bit louder.', 'Sekarang sebut ayat biasa TANPA nama, contohnya "Selamat pagi, hari ini cuaca panas"…': 'Now say a normal sentence WITHOUT the name, e.g. "Good morning, it is hot today"…', 'Cakap ayat biasa sekarang (tanpa "MatLex")': 'Say a normal sentence now (without "MatLex")', 'Menganalisis sebutan awak…': 'Analysing your pronunciation…', 'MatLex kenal sebutan awak': 'MatLex knows how you say it', 'dikesan': 'detected', 'ada salah dengar pada ayat biasa, cuba "Rendah"': 'it misheard a normal sentence, try "Low"', 'Kepekaan': 'Sensitivity', 'Kurang jelas': 'Not clear enough', 'Cuba lagi di tempat senyap, sebut dengan jelas. Atau guna Google untuk wake word.': 'Try again somewhere quiet and say it clearly. Or use Google for the wake word.', 'Enjin wake word': 'Wake word engine', 'Offline: dengar tanpa henti, tanpa internet': 'Offline: always listening, no internet', 'Google (online)': 'Google (online)', 'Kepekaan wake word': 'Wake word sensitivity', 'Rendah (kurang salah dengar)': 'Low (fewer false wakes)', 'Sederhana': 'Medium', 'Tinggi (lebih mudah dengar)': 'High (hears more easily)', 'Ajar sebutan "MatLex" (1 minit)': 'Teach how I say "MatLex" (1 minute)', 'Sekarang guna Google.': 'Using Google now.', 'Belum diajar. Tekan "Ajar sebutan" supaya MatLex kenal cara awak sebut namanya.': 'Not taught yet. Press "Teach" so MatLex learns how you say its name.', 'Sudah diajar': 'Taught', 'Wake word kini offline. Ajar sebutan nama di Settings › Suara supaya MatLex lebih mudah dengar.': 'The wake word is now offline. Teach it how you say the name in Settings › Voice so MatLex hears you more easily.', 'Maaf, ada ralat tadi. Cuba tanya sekali lagi.': 'Sorry, something went wrong. Please ask again.', 'Bahasa': 'Language', 'Bercakap sekarang': 'Speak now', 'Bunyi latar hampir sama kuat dengan suara: tempat bising atau mic kurang jelas.': 'Background noise is almost as loud as your voice: noisy place or unclear mic.', 'Bunyi sepatutnya keluar di': 'Sound should come out of', 'Dengar suara MatLex di tempat itu? Jika tidak, bunyi tersalah laluan: hantar log kepada pembangun (chat Claude Code).': 'Did you hear MatLex there? If not, sound is going the wrong way: send the log to the developer (Claude Code chat).', 'Dengar: bunyi "ding", kemudian MatLex bercakap.': 'Listen: a "ding", then MatLex speaks.', 'Earbud bersambung tapi tidak aktif': 'Earbuds connected but not active', 'Earbud': 'Earbuds', 'Google dengar': 'Google heard', 'Google tak dengar apa-apa. Cuba lebih dekat dengan mic, atau semak "Rakam 5 saat".': 'Google heard nothing. Get closer to the mic, or check "Record 5 seconds".', 'Mic OK: suara jelas dan cukup kuat.': 'Mic OK: voice is clear and loud enough.', 'Mic': 'Mic', 'Mikrofon tidak dapat dibuka': 'Could not open the microphone', 'Pengecaman suara Google tiada pada peranti ini.': 'Google speech recognition is not available on this device.', 'Peranti ini (penyemak imbas)': 'This device (browser)', 'Rakaman tadi jelas? Kalau pelik/berdesir, masalah pada mic. Kalau jelas, tekan "Uji Google dengar".': 'Was the recording clear? If it sounded odd or hissy, the mic is the problem. If clear, press "Test what Google hears".', 'Ralat': 'Error', 'Sekarang main balik versi 16 kHz (apa yang dihantar ke PC untuk transkrip)…': 'Now playing back the 16 kHz version (what is sent to the PC for transcripts)…', 'Semak kebenaran mikrofon untuk MatLex.': 'Check the microphone permission for MatLex.', 'Speaker phone': 'Phone speaker', 'Suara terlalu kuat sampai pecah: jauhkan sedikit.': 'Voice is so loud it distorts: move a little further away.', 'Suara terlalu perlahan: dekatkan mic / cakap lebih kuat.': 'Voice is too quiet: move closer to the mic / speak louder.', 'Suara': 'Voice', 'Tiada suara masuk langsung: mic mungkin salah (contoh earbud tak aktif) atau disekat.': 'No voice is coming in: wrong mic (e.g. earbuds not active) or blocked.', 'bunyi keluar': 'sound out', 'latar': 'background', 'pecah': 'distortion', 'sebut ayat biasa, contohnya "MatLex, apa cuaca hari ini?"': 'say a normal sentence, e.g. "MatLex, what is the weather today?"', 'suara': 'voice', 'Ujian suara & bunyi': 'Voice & sound tests', '1. Uji speaker / earbud': '1. Test speaker / earbuds', '2. Rakam 5 saat + main balik': '2. Record 5 seconds + play back', '3. Uji Google dengar': '3. Test what Google hears', 'Earbud Bluetooth': 'Bluetooth earbuds', 'Auto: mic + suara di earbud bila bersambung': 'Auto: mic + voice on earbuds when connected', 'Matikan (ikut Android)': 'Off (let Android decide)', 'Tap earbud = panggil / hentikan MatLex': 'Tap earbud = call / stop MatLex', 'Earbud disambung: mic dan suara MatLex di earbud': 'Earbuds connected: mic and MatLex\'s voice on earbuds', 'Earbud terputus: guna mic dan speaker phone': 'Earbuds disconnected: using phone mic and speaker', 'Benarkan "Peranti berdekatan" untuk MatLex di setting Android.': 'Allow "Nearby devices" for MatLex in Android settings.', 'Tiada earbud bersambung.': 'No earbuds connected.', 'Earbud:': 'Earbuds:', 'mic + suara di earbud': 'mic + voice on earbuds', 'Salin log 3 hari': 'Copy 3-day log', 'Pilih zon JAKIM di Settings': 'Pick a JAKIM zone in Settings', 'Muat waktu solat JAKIM…': 'Loading JAKIM prayer times…', 'Okay, saya muat waktu solat rasmi JAKIM sekarang.': 'Okay, loading the official JAKIM prayer times now.',
    'Saya tak dapat tentukan zon JAKIM. Pilih zon di Settings dulu.': 'I could not work out the JAKIM zone. Pick a zone in Settings first.', 'Tak dapat muat data JAKIM sekarang. Saya teruskan guna kiraan dalam phone.': 'Could not load JAKIM data right now. I will keep using the phone calculation.',
    'Kiblat': 'Qibla', 'Arah kiblat': 'Qibla direction', 'Zon JAKIM': 'JAKIM zone', 'Kiraan': 'Calculated',
    'Kiraan dalam phone (kaedah JAKIM, beza 1-2 minit). Data rasmi dimuat bila ada internet.': 'Calculated on the phone (JAKIM method, 1-2 minutes difference). Official data loads when online.',
    'Letak phone rata. Jauhkan dari besi/magnet. Jika jarum tak bergerak, halakan huruf U ke utara.': 'Hold the phone flat, away from metal/magnets. If the needle does not move, point the U to north.',
    'Kompas tidak dikesan. Halakan huruf U ke utara dengan kompas biasa; jarum hijau menunjukkan kiblat.': 'No compass detected. Point the U to north using a normal compass; the green needle shows the qibla.',
    'Phone menghadap kiblat.': 'The phone is facing the qibla.', 'Berfikir…': 'Thinking…', 
    'Tiada internet': 'No internet', 'Internet kembali': 'Internet is back', 
    'Diagnostik': 'Diagnostics', 'Salin log': 'Copy log', 'Tunjuk 30 baris terakhir': 'Show last 30 lines', 'Log disalin. Tampal dalam chat pembangun (Claude Code).': 'Log copied. Paste it into the developer chat (Claude Code).',
    'Tak dapat salin. Tekan "Tunjuk" dan ambil gambar skrin.': 'Could not copy. Tap "Show" and take a screenshot.',
    
    'Enjin Android (Google)': 'Android engine (Google)', 'Kamera belakang': 'Back camera', 'Kamera depan': 'Front camera', 'Tukar kamera': 'Switch camera', 'Ambil gambar': 'Take photo',     'Halakan kamera, kemudian tekan butang bulat': 'Aim the camera, then tap the round button', 'Tunjuk benda tu, kemudian tekan butang bulat': 'Show me the thing, then tap the round button',
    'Okay, tak jadi ambil gambar.': 'Okay, no photo then.',
    'Okay, kamera belakang. Tanya "ini apa?" bila dah sedia.': 'Okay, back camera. Ask "what is this?" when you\'re ready.', 'Okay, kamera depan.': 'Okay, front camera.', 'Fail azan disimpan': 'Azan file saved', 'Dipadam': 'Deleted',
    'QR ini bukan QR MatLex Hub': 'This is not a MatLex Hub QR', 'Terima kasih!': 'Thank you!', 'Kebenaran ditolak. Boleh benarkan kemudian di setting app.': 'Permission denied. You can allow it later in the app settings.',
    'Putuskan pairing dengan PC?': 'Unpair from the PC?', 'Padam sejarah sembang?': 'Delete chat history?',
    /* --- deck --- */
    'Pomodoro 25': 'Pomodoro 25', 'Timer 5 minit': '5 min timer', 'Rakam mesyuarat': 'Record meeting', 'Ini apa?': 'What is this?', 'Tukar gaya': 'Change look',
    'Mute mic': 'Mute mic', 'Volume turun': 'Volume down', 'Volume naik': 'Volume up', 'Senyap': 'Mute', 'Main / jeda': 'Play / pause', 'Lagu sebelum': 'Previous song', 'Lagu seterusnya': 'Next song',
    'Tangkap skrin': 'Screenshot', 'Kunci PC': 'Lock PC', 'Mula / henti rakam': 'Start / stop recording', 'Mula / henti live': 'Start / stop live', 'Mute mic OBS': 'Mute OBS mic', 'Jeda rakaman': 'Pause recording',
    'Simpan (Ctrl+S)': 'Save (Ctrl+S)', 'Taip salam': 'Type greeting', 'Folder MatLex': 'MatLex folder', 'Kerja': 'Work',
    /* --- settings --- */
    'Bahasa / Language': 'Language / Bahasa', 'Rupa': 'Look', 'Identiti': 'Identity', 'Otak AI': 'AI brain', 'Kamera': 'Camera', 'Solat & cuaca': 'Prayer & weather',
    'Hub PC': 'PC Hub', 'Penggunaan hari ini': 'Usage today', 'Data': 'Data',
    'Tukar gaya ikut masa (HUD siang, MatLex malam)': 'Change look by time (HUD by day, MatLex at night)', 'Warna mata': 'Eye colour', 'Ikut gaya': 'Match look', 'Hijau': 'Green', 'Hijau lembut': 'Soft green', 'Kuning': 'Yellow', 'Merah jambu': 'Pink', 'Ungu': 'Purple', 'Putih': 'White',
    'Lindungi skrin OLED (anjak sedikit setiap 2 minit)': 'Protect OLED screen (shift slightly every 2 minutes)', 'Malapkan skrin bila idle': 'Dim screen when idle', 'Tidur waktu malam (11 malam – 6 pagi), skrin gelap': 'Sleep at night (11 pm – 6 am), dark screen',
    'Tunjuk jam selepas idle (saat)': 'Show clock after idle (seconds)', 'Nama robot (juga wake word)': 'Robot name (also the wake word)', 'Nama awak': 'Your name', 'Personaliti': 'Personality',
    'Campur (ikut situasi)': 'Mixed (by situation)', 'Ceria & kelakar': 'Cheerful & funny', 'Tenang & sopan': 'Calm & polite', 'Nakal sikit': 'A bit cheeky', 'Nama phone ini': 'This phone\'s name', 'Contoh: P30 Meja kerja. Dipaparkan di Hub PC.': 'Example: P30 Desk. Shown in the PC Hub.',
    
    
    'Mikrofon': 'Microphone', 'Wake word (panggil nama)': 'Wake word (call my name)', 'Tekan untuk cakap sahaja': 'Push to talk only', 'Dengar terus (tanpa nama)': 'Always listening (no name)', 'Bahasa Melayu': 'Bahasa Melayu',
    'Kelajuan cakap (0.7 – 1.5)': 'Speech rate (0.7 – 1.5)', 'Nada suara (0.6 – 2)': 'Voice pitch (0.6 – 2)', 'Terus dengar selepas menjawab': 'Keep listening after answering', 'Bercakap juga bila saya taip': 'Speak replies when I type',
    'Buka setting suara Android (TTS)': 'Open Android voice settings (TTS)', 'Mata ikut muka saya': 'Eyes follow my face', 'Isyarat tangan: tapak tangan = panggil/berhenti, ibu jari = ya/tak': 'Hand gestures: palm = call/stop, thumbs = yes/no', 'Terbalikkan arah pandangan': 'Mirror gaze direction',
    'Bandar': 'City', 'Untuk cuaca dan zon solat automatik.': 'For weather and automatic prayer zone.',
    'Peringatan sebelum waktu (minit, 0 = tiada)': 'Reminder before prayer (minutes, 0 = none)', 'Mainkan azan bila masuk waktu': 'Play azan at prayer time', 'Pilih fail azan': 'Choose azan file', 'Fail azan Subuh': 'Subuh azan file',
    'Guna rakaman azan yang awak ada hak untuk guna. Tanpa fail, MatLex bunyikan loceng lembut.': 'Use an azan recording you have the right to use. Without a file, MatLex plays a soft chime.', 'Briefing pagi (cuaca, solat, peringatan)': 'Morning brief (weather, prayer, reminders)',
    'Belum dipair dengan PC.': 'Not paired with a PC yet.', 'Dipair dengan': 'Paired with', 'bersambung': 'connected', 'tidak bersambung': 'not connected', 'Ini muka MatLex di PC: bersambung terus ke Hub ini, tiada pairing diperlukan.': 'This is MatLex\'s face on the PC: connected directly to this Hub, no pairing needed.',
    'Pair semula (imbas QR)': 'Pair again (scan QR)', 'Pair dengan PC (imbas QR)': 'Pair with PC (scan QR)', 'Putuskan': 'Unpair', 'Sambungan PC perlukan APK MatLex (Chrome sekat PWA daripada bercakap dengan alamat dalam rumah).': 'PC connection needs the MatLex APK (Chrome blocks web apps from talking to home network addresses).',
    'soalan Claude': 'Claude questions', 'carian': 'searches', 'jawapan offline': 'offline answers',
    'Benarkan jalan di belakang (bateri)': 'Allow background running (battery)', 'Jadikan MatLex skrin utama': 'Make MatLex the home screen', 'Kebenaran app': 'App permissions',
    'Huawei: Settings › Apps › Launch › MatLex › "Manage manually", hidupkan ketiga-tiga suis.': 'Huawei: Settings › Apps › Launch › MatLex › "Manage manually", turn on all three switches.', 'Ulang setup': 'Run setup again', 'Padam sejarah sembang': 'Delete chat history',
    
    /* --- mesyuarat offline --- */
    
    '● Merakam': '● Recording', 'Menunggu PC': 'Waiting for PC', 'Menghantar ke PC': 'Sending to PC', 'PC sedang memproses': 'PC is processing',
    'Disimpan di PC ✓': 'Saved on PC ✓', 'Hantar ke PC': 'Send to PC', 'Belum ada rakaman.': 'No recordings yet.',
    'Rakaman ini belum disimpan di PC. Padam juga?': 'This recording is not saved on the PC yet. Delete anyway?',
    'Padam rakaman ini dari phone?': 'Delete this recording from the phone?', 'Mesyuarat': 'Meeting', 'Mesyuarat disimpan di PC ✓': 'Meeting saved on the PC ✓',
    
    
    
    
    'Bahasa mesyuarat': 'Meeting language', 'Auto (BM + English bercampur)': 'Auto (mixed Malay + English)', 
    /* --- setup --- */
    'Saya robot teman awak. Mari kita kenal dulu.': 'I am your companion robot. Let us get to know each other.', 'Nama saya (awak panggil nama ni untuk sembang)': 'My name (call this name to chat)',
    'Pilih rupa saya': 'Choose my look', 'Boleh tukar bila-bila masa, atau suruh saya: "tukar gaya HUD".': 'You can change it anytime, or tell me: "change style to HUD".', 
    'Buka': 'Open',
    'Awak tinggal di mana?': 'Where do you live?', 'Untuk cuaca dan waktu solat ikut zon JAKIM.': 'For weather and JAKIM prayer times.',
    'Bandar atau daerah': 'City or district', 'Sambung dengan PC?': 'Connect to a PC?', 
    'Muka desktop sudah bersambung terus ke Hub PC ini ✓': 'The desktop face is already connected to this PC Hub ✓', 'Dah dipair ✓ (imbas semula)': 'Paired ✓ (scan again)', 'Imbas QR di MatLex Hub': 'Scan the QR in MatLex Hub', 'Sambungan PC perlukan APK MatLex.': 'PC connection needs the MatLex APK.',
    'Kebenaran': 'Permissions', 'Saya perlukan mikrofon (dengar awak) dan kamera (nampak awak, isyarat tangan, "ini apa?").': 'I need the microphone (to hear you) and camera (to see you, hand gestures, "what is this?").', 'Benarkan mikrofon & kamera': 'Allow microphone & camera',
    'Untuk Huawei P30, benarkan juga saya jalan di belakang supaya alarm dan wake word tak dimatikan.': 'On a Huawei P30, also allow me to run in the background so alarms and the wake word are not killed.', 'Setting bateri': 'Battery settings', 'Siap!': 'All set!',
    'Mula': 'Start', 'Seterusnya': 'Next',
    /* --- tasks / pengumuman --- */
    'Peringatan MatLex': 'MatLex reminder', 'Timer MatLex': 'MatLex timer', 'Alarm MatLex': 'MatLex alarm', 'Masa tidak difahami atau sudah lepas': 'Time not understood or already passed', 'Pomodoro dihentikan': 'Pomodoro stopped',
    'Jumaat': 'Jumaat', 'Cerah': 'Clear', 'Cerah berawan': 'Partly cloudy', 'Mendung': 'Overcast', 'Berkabus': 'Foggy', 'Gerimis': 'Drizzle', 'Hujan': 'Rain', 'Salji': 'Snow', 'Hujan lebat': 'Heavy rain', 'Ribut petir': 'Thunderstorm',
    'Macam mana rupa baru saya?': 'How do I look now?', 
    'Tiada internet. Saya masih boleh buat jam, timer, reminder, waktu solat dan jawapan offline.': 'No internet. I can still do the clock, timers, reminders, prayer times and offline answers.', 'Alamak, otak saya tersangkut sekejap. Cuba lagi?': 'Oops, my brain got stuck for a moment. Try again?',
    'Disimpan secara rahsia dalam phone ini. Ia tak akan dihantar ke mana-mana AI.': 'Saved secretly on this phone. It will never be sent to any AI.',
    /* --- mesej dari Hub PC --- */
    'Minit mesyuarat siap dan disimpan di PC.': 'Meeting minutes are ready and saved on the PC.', 'Whisper belum dipasang di PC. Audio tetap disimpan; transkrip boleh dibuat kemudian dari panel Hub.': 'Whisper is not installed on the PC yet. The audio is still saved; you can transcribe it later from the Hub panel.',
    'Claude Code perlukan perhatian awak.': 'Claude Code needs your attention.', 'Claude sedang buat…': 'Claude is working on it…', 'Claude Code belum log masuk. Di PC buka terminal, taip "claude" dan log masuk dengan akaun Claude Pro.': 'Claude Code is not logged in. On the PC open a terminal, type "claude" and sign in with your Claude Pro account.',
    'Had penggunaan Claude Pro dah sampai. Cuba lagi nanti.': 'The Claude Pro usage limit has been reached. Try again later.', 'Tidak dibenarkan di PC': 'Not allowed on the PC', 'PC tidak menjawab': 'The PC did not respond',
    'Emel belum disediakan. Di panel Hub › Tetapan, isi alamat Gmail dan kata laluan app.': 'Email is not set up. In the Hub panel › Settings, enter your Gmail address and app password.',
    'Bunyi PC disenyapkan': 'PC sound muted', 'Bunyi PC dibuka': 'PC sound on', 'Mic PC ditutup': 'PC mic muted', 'Mic PC dibuka': 'PC mic on', 'PC dikunci': 'PC locked', 'Laman dibuka': 'Page opened', 'Folder dibuka': 'Folder opened', 'Ditaip': 'Typed',
    'Rakaman OBS bermula': 'OBS recording started', 'Rakaman OBS dihentikan': 'OBS recording stopped', 'Live OBS bermula': 'OBS stream started', 'Live OBS dihentikan': 'OBS stream stopped', 'Mic OBS disenyapkan': 'OBS mic muted', 'Mic OBS dibuka': 'OBS mic on',
    'Tutup PC dibatalkan': 'PC shutdown cancelled', 'PC akan ditutup dalam 30 saat': 'The PC will shut down in 30 seconds', 'PC akan restart dalam 30 saat': 'The PC will restart in 30 seconds',
    /* --- MatLex: otak AI melalui Hub PC (ChatGPT / Claude) --- */
    'AI utama': 'Main AI', 'ChatGPT (Codex di Hub PC)': 'ChatGPT (Codex on the PC Hub)', 'Claude (Claude Code di Hub PC)': 'Claude (Claude Code on the PC Hub)', 'soalan ChatGPT': 'ChatGPT questions',
    'Kedua-dua AI berjalan di PC melalui MatLex Hub, guna langganan awak. Sebut "guna Claude, ..." untuk satu soalan, atau "tukar ke Claude" / "tukar ke ChatGPT". Bila PC tiada, MatLex guna jawapan offline.': 'Both AIs run on the PC through MatLex Hub, using your own subscriptions. Say "use Claude, ..." for one question, or "switch to Claude" / "switch to ChatGPT" (Malay works too: "guna Claude", "tukar ke Claude"). When the PC is off, MatLex uses offline answers.',
    'Okay, saya guna ChatGPT sekarang.': 'Okay, I am using ChatGPT now.', 'Okay, saya guna Claude sekarang. Sebut "tukar ke ChatGPT" untuk tukar balik.': 'Okay, I am using Claude now. Say "switch to ChatGPT" to switch back.',
    'Okay, soalan seterusnya saya tanya ChatGPT. Apa soalannya?': 'Okay, I will ask ChatGPT your next question. What is it?', 'Okay, soalan seterusnya saya tanya Claude. Apa soalannya?': 'Okay, I will ask Claude your next question. What is it?',
    'PC belum bersambung. Tanpa PC, saya boleh buat jam, timer, alarm, peringatan, waktu solat dan jawapan offline.': 'The PC is not connected yet. Without the PC I can do the clock, timers, alarms, reminders, prayer times and offline answers.',
    'Had ChatGPT dah habis buat masa ni. Sebut "guna Claude" kalau nak Claude jawab.': 'The ChatGPT limit is used up for now. Say "use Claude" if you want Claude to answer.', 'Had Claude dah habis buat masa ni. Cuba lagi kemudian.': 'The Claude limit is used up for now. Try again later.',
    'Hub PC tidak bersambung. Hidupkan MatLex Hub di PC dan sambung melalui hotspot/USB.': 'PC Hub not connected. Start MatLex Hub on the PC and connect through the hotspot or USB.',
    'Otak saya (ChatGPT dan Claude) ada di PC melalui MatLex Hub. Hub juga kawal PC, stream deck dan transkrip mesyuarat. Tanpa PC, saya guna jawapan offline. Boleh pair kemudian di Settings.': 'My brain (ChatGPT and Claude) lives on the PC through MatLex Hub. The Hub also controls the PC, the stream deck and meeting transcripts. Without the PC I use offline answers. You can pair later in Settings.',
    /* --- MatLex: suara, mesyuarat, ujian --- */
    'Bahasa dengar': 'Listening language', 'Suara offline MatLex (BM + English)': 'MatLex offline voice (Malay + English)', 'Suara offline MatLex (belum dimuat turun)': 'MatLex offline voice (not downloaded yet)',
    'Phone merakam; Whisper di Hub PC buat transkrip dan minit. Bila PC tiada, rakaman disimpan dalam phone dan dihantar bila bersambung.': 'The phone records; Whisper on the PC Hub makes the transcript and minutes. Without the PC, the recording is kept on the phone and sent when it connects.',
    'PC tak bersambung: rakaman disimpan dalam phone dan dihantar kemudian': 'PC not connected: the recording is kept on the phone and sent later', 'Rakam sahaja · transkrip bila PC bersambung': 'Recording only · transcript when the PC connects',
    'Transkrip oleh Whisper di PC': 'Transcript by Whisper on the PC', 'Transkrip: Whisper di PC': 'Transcript: Whisper on the PC',
    'Untuk tahu masalah pada mic atau bunyi. Buat ikut turutan. Keputusan juga masuk log diagnostik.': 'To find out whether the problem is the mic or the sound. Do them in order. Results also go into the diagnostic log.',
    /* --- MatLex: suara offline dimuat turun dalam app --- */
    'Suara offline': 'Offline voice', 'Suara MatLex tanpa internet (BM + English British). Dimuat turun sekali dalam app, bukan dalam APK.': 'MatLex voice without internet (Malay + British English). Downloaded once inside the app, not bundled in the APK.',
    'Suara English': 'English voice', 'Lelaki (Alan)': 'Male (Alan)', 'Perempuan (Jenny)': 'Female (Jenny)', 'Muat turun suara offline': 'Download offline voice', 'Padam suara offline': 'Delete offline voice',
    'Memuat turun': 'Downloading', 'Menyusun fail suara…': 'Unpacking voice files…', 'Muat turun suara gagal:': 'Voice download failed:', 'Suara offline sedia ✓': 'Offline voice ready ✓',
    'Padam suara offline dari phone? MatLex guna suara Google.': 'Delete the offline voice from the phone? MatLex will use the Google voice.', 'Perlu internet (WiFi) untuk muat turun': 'Internet (WiFi) needed to download',
    'Ruang storan phone tak cukup (perlu ~400 MB kosong)': 'Not enough phone storage (about 400 MB free needed)', 'Belum dimuat turun. Perlu WiFi, lebih kurang 170 MB.': 'Not downloaded yet. Needs WiFi, about 170 MB.',
    'Ada dalam phone:': 'On this phone:', 'BM': 'Malay', 'English lelaki': 'English male', 'English perempuan': 'English female', 'data sebutan English': 'English pronunciation data',
    'Muat turun suara offline dulu (bahagian Suara offline di bawah)': 'Download the offline voice first (Offline voice section below)',
  };

  /* corak untuk teks yang ada nilai di dalamnya: [regex BM, ganti English] */
  const P = [
    [/^(ChatGPT|Claude) dimatikan di MatLex Hub\.$/, '$1 is turned off in MatLex Hub.'],
    [/^(ChatGPT|Claude|AI) belum log masuk di PC\. Buka MatLex Hub di PC dan ikut langkah log masuk\.$/, '$1 is not signed in on the PC. Open MatLex Hub on the PC and follow the sign-in steps.'],
    [/^(ChatGPT|Claude|AI) belum dipasang di PC\. Buka MatLex Hub di PC untuk pasang\.$/, '$1 is not installed on the PC. Open MatLex Hub on the PC to install it.'],
    [/^(ChatGPT|Claude|AI) lambat sangat menjawab\. Cuba lagi\?$/, '$1 is taking too long to answer. Try again?'],
    [/^(ChatGPT|Claude) sedang ubah (.+)…$/, '$1 is changing $2…'],
    [/^Rekod masa MatLex \(.*Tiada kata laluan atau isi perbualan penuh\.$/, 'Records MatLex timings (what was heard, how long the AI took, PC connection, voice loading). Kept on the phone for 3 days, even after MatLex is closed. No passwords or full conversations.'],
    [/^Siap\. Waktu solat rasmi JAKIM zon (\w+) untuk bulan ini( dan bulan depan)? dah disimpan dalam phone\.$/, (m, z, n) => `Done. Official JAKIM prayer times for zone ${z} for this month${n ? ' and next month' : ''} are saved on the phone.`],
    [/^Automatik ikut bandar(.*)$/, (m, z) => `Automatic from city${z}`],
    [/^Pusing ke (kanan|kiri) (\d+)°$/, (m, d, n) => `Turn ${d === 'kanan' ? 'right' : 'left'} ${n}°`],
    [/^(Utara|Timur Laut|Timur|Tenggara|Selatan|Barat Daya|Barat|Barat Laut) · ([\d,.]+) km ke Kaabah$/, (m, d, k) => `${({ 'Utara': 'North', 'Timur Laut': 'Northeast', 'Timur': 'East', 'Tenggara': 'Southeast', 'Selatan': 'South', 'Barat Daya': 'Southwest', 'Barat': 'West', 'Barat Laut': 'Northwest' })[d]} · ${k} km to the Kaaba`],
    [/^Arah kiblat(?: dari (.+?))?: (\d+) darjah dari utara, ke arah (.+)\. Jarak ke Kaabah ([\d,.]+) kilometer\.$/, (m, p, d, dir, k) => `The qibla${p ? ' from ' + p : ''} is ${d} degrees from north, towards the ${({ 'Utara': 'north', 'Timur Laut': 'northeast', 'Timur': 'east', 'Tenggara': 'southeast', 'Selatan': 'south', 'Barat Daya': 'southwest', 'Barat': 'west', 'Barat Laut': 'northwest' })[dir] || dir}. The Kaaba is ${k} kilometres away.`],
    [/^Memuat suara offline (.+)…$/, (m, v) => `Loading offline voice ${v.replace('Bahasa Melayu', 'Malay').replace('lelaki', 'male').replace('perempuan', 'female')}…`],
    [/^Suara offline (.+) sedia$/, (m, v) => `Offline voice ${v.replace('Bahasa Melayu', 'Malay').replace('lelaki', 'male').replace('perempuan', 'female')} ready`],
    [/^sebut "(.+), pukul berapa sekarang\?"$/, (m, n) => `say "${n}, what time is it?"`],
    [/^Nama "(.+)" dikesan ✓$/, (m, n) => `Name "${n}" detected ✓`], [/^Nama "(.+)" TIDAK dikesan dalam ayat ini\.$/, (m, n) => `Name "${n}" was NOT detected in this sentence.`],
    [/^Ya, dah bersambung dengan Hub PC (.+)\.$/, 'Yes, connected to the PC Hub $1.'],
[/^Menjalankan (.+)…$/, (m, v) => `Running ${v}…`],
    [/^Hai! Saya (.+)\.$/, 'Hi! I am $1.'],
    [/^(\d+) ayat$/, '$1 lines'],
    [/^Panggil "(.+)" bila-bila masa\. Tekan skrin untuk butang, tahan lama untuk menu\. Tapak tangan ke kamera untuk panggil saya\.$/, 'Say "$1" anytime. Tap the screen for buttons, long-press for the menu. Show your palm to the camera to call me.'],
    [/^Hai(?: (.+?))?! (.+) dah bangun\.$/, (m, n, b) => `Hi${n ? ' ' + n : ''}! ${b} is awake.`],
    [/^Assalamualaikum(?: (.+?))?! Apa kita nak buat hari ni\?$/, (m, n) => `Assalamualaikum${n ? ' ' + n : ''}! What shall we do today?`],
    [/^Peringatan(?! dari PC:)(?: ([^:]+))?: (.+)$/, (m, n, t) => `Reminder${n ? ' for ' + n : ''}: ${t}`],
    [/^(\d+) minit lagi masuk waktu (.+)\.$/, '$1 minutes until $2.'],
    [/^Dah masuk waktu (.+)\.$/, 'It is time for $1.'],
    [/^Bagus! Rehat (\d+) minit\.$/, 'Nice! Take a $1 minute break.'],
    [/^Rehat dah habis\. Fokus semula, pusingan (\d+)\.$/, 'Break is over. Focus again, round $1.'],
    [/^Eh, (.+) bukan kerja! Fokus dulu ya\.$/, 'Hey, $1 is not work! Focus first.'],
    [/^Peringatan dari PC: (.+) \((.+)\)$/, 'Reminder from your PC: $1 ($2)'],
    [/^Panggil “(.+)”$/, 'Say “$1”'],
    [/^Tekan untuk bangunkan (.+)$/, 'Tap to wake $1'], [/^Taip mesej untuk (.+)\.\.\.$/, 'Type a message for $1...'],
    [/^(.+) dalam (\d+ [jh](?: \d+ min)?|\d+ min)$/, (m, a, d) => `${a} in ${d.replace(/ j\b/, ' h')}`],
    [/^(.+)°C · (.+) · hujan (\d+)% · (.*)$/, (m, t, d, r, p) => `${t}°C · ${D[d] || d} · rain ${r}% · ${p}`],
    [/^(Fokus|Rehat) · pusingan (\d+)\/(\d+)$/, (m, a, r, n) => `${a === 'Fokus' ? 'Focus' : 'Break'} · round ${r}/${n}`],
    [/^Atau cakap: “(.+)”$/, 'Or say: “$1”'],
    [/^Sekarang pukul (\d{1,2}[:.]\d{2}(?: ?(?:am|pm|AM|PM|pagi|tengah hari|petang|malam|PG|PTG))?)\.$/, 'It is $1.'],
    [/^Hari ini ((?:Isnin|Selasa|Rabu|Khamis|Jumaat|Sabtu|Ahad|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)[^.]*)\.$/, 'Today is $1.'],
    [/^Waktu solat hari ini: (.+?)\.(?: Seterusnya (.+), dalam (.+)\.)?$/, (m, s, n, d) => `Prayer times today: ${s}.${n ? ` Next is ${n}, in ${d.replace(' j ', ' h ')}.` : ''}`],
    [/^(.+) hari ini pukul (.+)\.$/, '$1 today at $2.'],
    [/^Beres! Timer (.+) (saat|minit) bermula\.$/, (m, n, u) => `Done! ${n} ${u === 'saat' ? 'second' : 'minute'} timer started.`],
    [/^Okay, saya ingatkan awak (.+) dalam (\d+) (jam|minit)\.$/, (m, t, n, u) => `Okay, I will remind you to ${t} in ${n} ${u === 'jam' ? 'hours' : 'minutes'}.`],
    [/^Beres! Saya ingatkan (.+) pukul (.+)\.$/, 'Done! I will remind you about $1 at $2.'],
    [/^Alarm pukul (.+) dah set\.$/, 'Alarm set for $1.'],
    [/^Okay, dah batal(?: (\d+))?\.$/, (m, n) => `Okay, cancelled${n ? ' ' + n : ''}.`],
    [/^Buka (.+)\.$/, 'Opening $1.'],
    [/^Yang saya ingat: (.+)\.$/, 'What I remember: $1.'],
    [/^Pomodoro mula: (\d+) minit fokus$/, 'Pomodoro started: $1 minutes of focus'],
    [/^Selamat (pagi|tengah hari|petang|malam)(?: (.+?))?!$/, (m, g, n) => `Good ${({ pagi: 'morning', 'tengah hari': 'afternoon', petang: 'afternoon', malam: 'evening' })[g]}${n ? ' ' + n : ''}!`],
    [/^Cuaca sekarang (.+)\.$/, 'Weather now: $1.'],
    [/^Solat seterusnya (.+) pukul (.+)\.$/, 'Next prayer: $1 at $2.'],
    [/^Hari ni ada (\d+) peringatan:$/, 'You have $1 reminders today:'],
    [/^(.+) pukul (\d{1,2}[:.]\d{2})$/, '$1 at $2'],
    [/^Menyambung ke (.+?)…?$/, 'Connecting to $1…'],
    [/^Siap: (.+)$/, 'Done: $1'],
    [/^(Tutup|Restart) PC sekarang\?$/, (m, a) => `${a === 'Tutup' ? 'Shut down' : 'Restart'} the PC now?`],
    [/^Hantar emel kepada (\S+)\?\n\nSubjek: ([\s\S]*)$/, (m, to, rest) => `Send email to ${to}?\n\nSubject: ${rest}`],
    [/^(ChatGPT|Claude) sedang ubah (.+)…$/, '$1 is changing $2…'],
    [/^(ChatGPT|Claude) siap ubah ([^:\n]+):([\s\S]*?)(?:Push ke GitHub sekarang\?)?$/, (m, w, a, b) => `${w} finished changing ${a}:${b}${/Push ke GitHub sekarang\?$/.test(m) ? 'Push to GitHub now?' : ''}`],
    [/^Alarm dalam (\S+) (minit|jam) dah set\.$/, (m, n, u) => `Alarm set for ${n} ${u === 'jam' ? 'hours' : 'minutes'} from now.`],
    [/^Okay, (\d+) (\S+) pukul (.+) dibatalkan\.$/, (m, n, k, t) => `Okay, cancelled ${n} ${({ pemasa: 'timer', peringatan: 'reminder' })[k] || k} at ${t}.`],
    [/^Tiada (timer|pemasa|alarm|peringatan|reminder) pukul (.+)\.$/, (m, k, t) => `No ${({ pemasa: 'timer', peringatan: 'reminder' })[k] || k} at ${t}.`],
    [/^Kebenaran (emel|ubah app|OBS) dimatikan di Hub$/, (m, k) => `Permission "${({ emel: 'email', 'ubah app': 'modify apps', OBS: 'OBS' })[k]}" is turned off in the PC Hub`],
    [/^Taip di PC: "([\s\S]*)"\?$/, 'Type on the PC: "$1"?'],
    [/^Buka di PC: ([\s\S]*)\?$/, 'Open on the PC: $1?'],
    [/^Jadualkan kerja \((.+?)\): ([\s\S]*)\?$/, 'Schedule a job ($1): $2?'],
    [/^Arahan PC tidak dibenarkan: (.+)$/, 'PC command not allowed: $1'],
    [/^Butang tidak dijumpai\. Ada: (.+)$/, 'Button not found. Available: $1'],
    [/^Transkrip "(.+)" siap dan disimpan di PC\.$/, 'Transcript "$1" is ready and saved on the PC.'],
    [/^Rakaman "(.+)" disimpan di PC\.$/, 'Recording "$1" saved on the PC.'],
    [/^Claude Code dah siap(?: dengan (.+))?\.$/, (m, p) => `Claude Code has finished${p ? ' with ' + p : ''}.`],
    [/^Kebenaran "(.+)" dimatikan di Hub(?: PC)?$/, 'Permission "$1" is turned off in the PC Hub'],
    [/^Volume (\d+)%$/, 'Volume $1%'],
    [/^Tangkapan skrin disimpan: (.+)$/, 'Screenshot saved: $1'],
    [/^Membuka (.+)$/, 'Opening $1'],
    [/^Emel dihantar kepada (.+)$/, 'Email sent to $1'],
    [/^Dijadualkan: (.+)$/, 'Scheduled: $1'],
    [/^Dah push ke GitHub \((.+)\)\. GitHub Pages akan kemas kini dalam 1-2 minit\.$/, 'Pushed to GitHub ($1). GitHub Pages will update in 1-2 minutes.']
  ];

  const ORIG = '__lkOrig';
  /* corak "ketat": bahagian tetap panjang (≥ 14 aksara), jadi selamat untuk ayat bebas dari AI/Hub */
  const strictP = re => re.source.replace(/\(\?[:!=][^()]*\)|\((?:[^()]|\([^()]*\))*\)/g, '').replace(/[\\^$?*+.]/g, '').length >= 14;
  function t(s, exact) {
    if (L.S.uiLang !== 'en' || s == null) return s;
    const str = String(s), core = str.trim();
    if (!core) return str;
    let out = D[core];
    if (out == null) {
      for (const [re, rep] of P) { if ((!exact || strictP(re)) && re.test(core)) { out = core.replace(re, rep); break; } }
    }
    if (out == null) return str;
    return str.replace(core, out);
  }

  function trNode(n) {
    if (n.nodeType === 3) {
      const p = n.parentNode; if (!p || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || (p.closest && p.closest('[data-noi18n],#lkSplash,#bubble'))) return;
      const src = n[ORIG] != null && t(n[ORIG]) === n.data ? n[ORIG] : n.data;
      const out = t(src);
      if (out !== n.data) { n[ORIG] = src; n.data = out; }
    } else if (n.nodeType === 1) {
      for (const a of ['placeholder', 'title', 'aria-label']) {
        const v = n.getAttribute && n.getAttribute(a);
        if (v) { const o = t(v); if (o !== v) { n[ORIG + a] = v; n.setAttribute(a, o); } }
      }
    }
  }
  function walk(root) {
    if (!root) return;
    trNode(root);
    const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = it.nextNode())) trNode(n);
  }
  function restore() {
    const it = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = it.nextNode())) {
      if (n.nodeType === 3 && n[ORIG] != null) { n.data = n[ORIG]; n[ORIG] = null; }
      if (n.nodeType === 1) for (const a of ['placeholder', 'title', 'aria-label']) if (n[ORIG + a]) { n.setAttribute(a, n[ORIG + a]); n[ORIG + a] = null; }
    }
  }
  let mo = null;
  function observe() {
    if (mo) return;
    mo = new MutationObserver(list => {
      if (L.S.uiLang !== 'en') return;
      for (const m of list) {
        if (m.type === 'characterData') trNode(m.target);
        else if (m.type === 'attributes') trNode(m.target);
        else m.addedNodes.forEach(walk);
      }
    });
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });
  }

  /* teka bahasa teks (untuk suara TTS): 'en' atau 'ms' */
  const EN_W = new Set(['all', 'online', 'system', 'systems', 'operational', 'ready', 'the', 'is', 'are', 'you', 'your', 'i', 'it', 'to', 'and', 'of', 'in', 'for', 'with', 'that', 'this', 'what', 'have', 'will', 'can', 'my', 'we', 'be', 'was', 'not', 'at', 'on', 'do', 'good', 'time', 'now', 'today', 'please', 'okay']);
  const MS_W = new Set(['saya', 'awak', 'kau', 'dan', 'yang', 'ini', 'itu', 'untuk', 'dengan', 'tak', 'nak', 'dah', 'ada', 'boleh', 'apa', 'hari', 'kita', 'ke', 'di', 'pukul', 'sekarang', 'lagi', 'ya', 'je', 'la', 'pun', 'dalam', 'akan', 'sudah', 'tidak', 'mahu', 'jangan', 'selamat', 'waktu', 'minit']);
  function guess(text) {
    let en = 0, ms = 0;
    String(text || '').toLowerCase().replace(/[^a-z' ]+/g, ' ').split(' ').forEach(w => { if (EN_W.has(w)) en++; if (MS_W.has(w)) ms++; });
    return en >= 2 && en > ms * 1.5 ? 'en' : 'ms';
  }

  L.i18n = {
    t, dict: D, patterns: P, guess,
    lang: () => L.S.uiLang,
    set(lang) {
      L.S.uiLang = lang === 'en' ? 'en' : 'ms'; L.save();
      document.documentElement.lang = L.S.uiLang;
      if (L.S.uiLang === 'en') walk(document.body); else restore();
      L.emit && L.emit('lang', L.S.uiLang);
    }
  };
  L.t = t;
  /* teks dari AI/Hub (ayat bebas): kamus tepat sahaja, tiada corak (corak longgar mencampur BM-English) */
  L.tExact = s => t(s, true);
  document.documentElement.lang = L.S.uiLang;
  const boot = () => { observe(); if (L.S.uiLang === 'en') walk(document.body); };
  if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
