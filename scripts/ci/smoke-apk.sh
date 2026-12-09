#!/bin/bash
# Uji asap APK dalam emulator: pasang, buka, tunggu, kumpul logcat & gambar skrin.
# Guna: smoke-apk.sh <apk> <label> [perms]   (perms = beri kebenaran awal)
set -u
FAIL=0
APK="$1"; L="$2"; PERMS="${3:-}"
OUT=smoke-out; mkdir -p $OUT
adb uninstall my.matlex.app >/dev/null 2>&1 || true
adb logcat -c
if [ -n "$PERMS" ]; then adb install -r -g "$APK"; else adb install -r "$APK"; fi
sleep 3   # pakej baru dipasang: beri masa sistem sedia (am start terlalu awal kadang-kadang diabaikan emulator)
adb shell am start -W -n my.matlex.app/.MainActivity
sleep 3; [ -z "$(adb shell pidof my.matlex.app | tr -d '\r')" ] && { echo "[$L] app belum bermula: am start semula"; adb shell am start -W -n my.matlex.app/.MainActivity; }
for s in 5 15 30 45; do
  sleep $(( s == 5 ? 5 : (s == 15 ? 10 : 15) ))
  P=$(adb shell pidof my.matlex.app | tr -d '\r')
  echo "[$L] selepas ${s}s: pid=${P:-TIADA}"
  [ -n "$P" ] || FAIL=1
  adb exec-out screencap -p > $OUT/$L-${s}s.png || true
done
adb logcat -d -v time > $OUT/$L-logcat.txt
grep -q "FATAL EXCEPTION\|Fatal signal" $OUT/$L-logcat.txt && grep -B2 -A2 "FATAL EXCEPTION\|Fatal signal" $OUT/$L-logcat.txt | grep -q "matlex" && FAIL=1
echo "===== [$L] Ralat JavaScript (konsol WebView) ====="
grep -i "Uncaught\|CONSOLE.*error" $OUT/$L-logcat.txt | head -40 || true
echo "===== [$L] RANAP (AndroidRuntime / FATAL / native) ====="
grep -n -A45 "FATAL EXCEPTION\|Fatal signal\|AndroidRuntime: \|E/MatLex\|CrashSaver\|DEBUG   :" $OUT/$L-logcat.txt | head -250 || true
echo "===== [$L] sebab proses tamat (ActivityManager / lmkd) ====="
grep -i "has died\|am_kill\|am_proc_died\|Killing [0-9]*:my.matlex\|lowmemorykiller\|lmkd\|ApplicationExitInfo\|Force stopping my.matlex\|freezer" $OUT/$L-logcat.txt | grep -i "matlex\|lmkd\|lowmem" | head -30 || true
echo "===== [$L] MatLex / chromium ralat ====="
grep -i "my.matlex\|MatLex\|chromium.*error\|ActivityManager.*matlex\|am_crash\|ANR" $OUT/$L-logcat.txt | head -80 || true
adb shell dumpsys activity processes | grep -i matlex | head || true
# emulator: Google Play services (gms.persistent) mula semula sejurus selepas boot dan Android bunuh app yang guna
# penyedia fonnya (WebView). Itu bukan ranap MatLex: ulang sekali.
if [ "$FAIL" = 1 ] && [ -z "${SMOKE_RETRY:-}" ] && grep -q "in dying proc com.google.android.gms" $OUT/$L-logcat.txt; then
  echo "[$L] dibunuh kerana Google Play services emulator mula semula (bukan ranap MatLex): ulang sekali"; sleep 20
  SMOKE_RETRY=1 exec bash "$0" "$@"
fi
if [ "$FAIL" = 1 ]; then echo "::error::[$L] MatLex ranap atau mati semasa dibuka dalam emulator"; exit 1; fi
echo "[$L] LULUS: MatLex terus hidup 45 s"
