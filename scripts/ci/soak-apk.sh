#!/bin/bash
# Uji tahan lama: MatLex dibiar hidup N minit dalam emulator sambil diganggu (ketik, putar skrin, skrin mati/hidup,
# tekanan memori, keluar-masuk app). Kumpul log ranap native/Java, renderer WebView mati, LMK & memori.
# Guna: soak-apk.sh <apk> <label> <minit>
set -u
APK="$1"; L="$2"; MIN="${3:-20}"; OUT=soak-out; mkdir -p $OUT
PKG=my.matlex.app
adb uninstall $PKG >/dev/null 2>&1 || true
adb install -r -g "$APK" >/dev/null
adb shell settings put system accelerometer_rotation 0
adb shell svc power stayon true
adb logcat -c; adb logcat -b crash -c 2>/dev/null || true
adb shell am start -W -n $PKG/.MainActivity >/dev/null
sleep 20
read W H < <(adb shell wm size | tail -1 | sed 's/.*: //; s/x/ /')
P0=$(adb shell pidof $PKG | tr -d '\r'); echo "[$L] mula pid=$P0 skrin=${W}x${H}"
END=$(( $(date +%s) + MIN * 60 )); i=0; RESTARTS=0
while [ $(date +%s) -lt $END ]; do
  i=$((i+1)); cx=$((W/2)); cy=$((H/2))
  case $((i % 9)) in
    0) adb shell input tap $cx $cy ;;
    1) adb shell input tap $cx $cy; adb shell input tap $cx $cy ;;                       # ketik dua kali (bangun)
    2) adb shell input swipe $cx $((H*3/4)) $cx $((H/4)) 200 ;;                           # leret ke atas (jam)
    3) adb shell settings put system user_rotation $((i % 2)) ;;                          # putar skrin
    4) adb shell input keyevent 26; sleep 6; adb shell input keyevent 26; adb shell input keyevent 82 ;;   # skrin mati/hidup
    5) adb shell am send-trim-memory $PKG RUNNING_LOW >/dev/null 2>&1 ;;
    6) adb shell input keyevent 3; sleep 4; adb shell am start -n $PKG/.MainActivity >/dev/null ;;      # home, buka semula
    7) adb shell input swipe $cx $((H/4)) $cx $((H*3/4)) 200 ;;                           # leret ke bawah
    8) adb shell input swipe $((W*4/5)) $cy $((W/5)) $cy 200; sleep 3; adb shell input keyevent 4 ;;    # deck, kembali
  esac
  sleep 12
  P=$(adb shell pidof $PKG | tr -d '\r')
  if [ "$P" != "$P0" ]; then RESTARTS=$((RESTARTS+1)); echo "[$L] $(date +%T) PROSES BERTUKAR: $P0 -> ${P:-TIADA}"; P0=$P; [ -z "$P" ] && adb shell am start -n $PKG/.MainActivity >/dev/null; fi
  if [ $((i % 5)) = 0 ]; then
    M=$(adb shell dumpsys meminfo $PKG | grep -E "TOTAL PSS|TOTAL:" | head -1 | tr -s ' ')
    R=$(adb shell "ps -A -o RSS,NAME | grep -E 'sandboxed_process|webview' | head -3" | tr '\n' ' ' | tr -s ' ')
    echo "[$L] $(date +%T) app: $M | renderer RSS(KB): $R"
  fi
done
adb exec-out screencap -p > $OUT/$L-end.png || true
adb logcat -d -v time > $OUT/$L-logcat.txt; adb logcat -b crash -d > $OUT/$L-crash.txt 2>/dev/null || true
echo "===== [$L] RINGKASAN: proses bertukar $RESTARTS kali ====="
echo "--- ranap (crash buffer) ---"; head -120 $OUT/$L-crash.txt
echo "--- native / Java / renderer ---"
grep -n "Fatal signal\|FATAL EXCEPTION\|backtrace\|#0[0-9] pc\|Abort message\|Render process\|renderer mati\|RenderProcessGone\|lowmemorykiller\|Killing .*matlex\|am_kill.*matlex\|am_proc_died.*matlex\|ANR in\|beku >10" $OUT/$L-logcat.txt | head -120
echo "--- konteks sebelum setiap ranap (40 baris) ---"
grep -n "Fatal signal\|FATAL EXCEPTION" $OUT/$L-logcat.txt | cut -d: -f1 | while read n; do s=$((n>40?n-40:1)); sed -n "${s},${n}p" $OUT/$L-logcat.txt | grep -v "^\s*$" | cut -c1-220; echo ----; done | head -200
echo "--- MatLex log ---"; grep -n "W/MatLex\|E/MatLex\|Uncaught" $OUT/$L-logcat.txt | head -60
FAIL=0; grep -q "Fatal signal\|FATAL EXCEPTION" $OUT/$L-crash.txt $OUT/$L-logcat.txt 2>/dev/null && FAIL=1
[ "$RESTARTS" -gt 0 ] && FAIL=1
grep -q "renderer mati\|beku >10" $OUT/$L-logcat.txt && FAIL=1
if [ "$FAIL" = 1 ]; then echo "::error::[$L] MatLex ranap / dimulakan semula semasa uji tahan lama"; exit 1; fi
echo "[$L] LULUS: $MIN minit tanpa ranap"
