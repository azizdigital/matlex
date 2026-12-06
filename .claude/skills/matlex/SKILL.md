---
name: matlex
description: Use MatLex, the owner's companion robot on their Android phone, from Claude Code. Use when the owner asks to be told, reminded or alerted through MatLex, or when a long task finishes and they are away from the screen.
---

# MatLex dari Claude Code

MatLex ialah robot teman pemilik di phone Android, bersambung ke MatLex Hub di PC ini. Pelayan MCP `matlex` memberi alat berikut:

| Alat | Guna bila |
|---|---|
| `matlex_say` | Pemilik minta "beritahu saya melalui MatLex", atau mesej pendek mesra (1-2 ayat, BM santai) |
| `matlex_alert` | Kerja panjang siap atau gagal: build, ujian, deploy, transkrip |
| `matlex_remind` | "Ingatkan saya ... dalam 20 minit / pukul 3 petang" (MatLex set peringatan sebenar di phone) |
| `matlex_emotion` | Reaksi kecil pada muka MatLex (contoh `excited` bila ujian lulus) |
| `matlex_status` | Semak sama ada phone bersambung, status PC, lagu yang dimainkan |

## Garis panduan
- Tulis dalam bahasa pemilik (biasanya BM bercampur English), pendek dan mesra; MatLex akan menyebutnya dengan kuat.
- Jangan hantar rahsia, kunci API, kata laluan atau kod panjang melalui MatLex.
- Jangan spam: satu `matlex_alert` setiap kerja yang siap sudah cukup. Hook MatLex sudah memberitahu bila Claude Code berhenti, jadi guna `matlex_alert` hanya untuk maklumat tambahan (contoh "12 ujian lulus, 1 gagal di oceanwatch").
- Masa untuk `matlex_remind`: `in_minutes`, atau `at` sebagai `HH:MM` / `YYYY-MM-DD HH:MM` (waktu Malaysia).
- Jika alat gagal dengan "MatLex Hub tidak berjalan", beritahu pemilik untuk buka MatLex Hub; jangan cuba lagi berulang kali.
