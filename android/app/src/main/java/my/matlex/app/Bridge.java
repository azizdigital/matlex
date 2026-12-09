package my.matlex.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Iterator;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import okhttp3.MediaType;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;

/** Jambatan JavaScript ↔ Android. Nama kaedah mesti sama dengan yang dipanggil dalam app/js. */
public class Bridge {
    private final MainActivity act;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final ExecutorService io = Executors.newCachedThreadPool();
    private final SpeechHelper speech;
    private final WakeSpotter kws;
    private final TtsHelper tts;
    private final LinkClient link;
    private final MeetingStore meetings;
    private final OkHttpClient http = new OkHttpClient.Builder().connectTimeout(20, TimeUnit.SECONDS).readTimeout(90, TimeUnit.SECONDS).build();

    Bridge(MainActivity act) {
        this.act = act;
        this.speech = new SpeechHelper(act);
        this.kws = new WakeSpotter(act);
        this.tts = new TtsHelper(act);
        this.link = new LinkClient(act);
        this.meetings = new MeetingStore(act);
    }

    void trimMemory() { if (!closed) { tts.trimMemory(); kws.trimMemory(); } }
    volatile boolean closed = false;   // Activity ditutup: panggilan JS lewat diabaikan (jangan cipta recognizer / mic baharu)
    void shutdown() { closed = true; kws.shutdown(); speech.destroy(); tts.shutdown(); link.close(); io.shutdownNow(); }


    /* earbud Bluetooth: mod "auto" | "off"; tap earbud panggil MatLex */
    @JavascriptInterface public String audioRoute() { return act.route != null ? act.route.status() : "{}"; }
    @JavascriptInterface public void setAudioRoute(String mode) { act.runOnUiThread(() -> { if (act.route != null) act.route.setMode(mode); }); }
    @JavascriptInterface public void setEarbudTap(boolean on) { act.runOnUiThread(() -> { if (act.route != null) act.route.setTap(on); }); }
    @JavascriptInterface public void audioRouteRefresh() { act.runOnUiThread(() -> { if (act.route != null) act.route.refresh(); }); }

    /* ---------- audio mesyuarat dalam fail ---------- */
    @JavascriptInterface public boolean meetOpen(String id) { return meetings.open(id); }
    @JavascriptInterface public boolean meetAppend(String id, String b64) { return meetings.append(id, b64); }
    @JavascriptInterface public double meetSize(String id) { return meetings.size(id); }
    @JavascriptInterface public String meetRead(String id, double offset, int len) { return meetings.read(id, (long) offset, len); }
    @JavascriptInterface public boolean meetDelete(String id) { return meetings.delete(id); }
    @JavascriptInterface public String meetList() { return meetings.list(); }
    /** rakaman mesyuarat: servis latar depan (mic) + WebView tidak dijeda bila skrin dipadam */
    @JavascriptInterface public void meetForeground(boolean on) {
        main.post(() -> {
            MainActivity.meetingActive = on;
            if (!on) { MeetingService.stop(act); return; }
            /* Android 14 tolak servis mic jika dimulakan dari latar: mula hanya bila app di depan & mic dibenarkan */
            if (MainActivity.inForeground && act.hasPerm(android.Manifest.permission.RECORD_AUDIO)) MeetingService.start(act);
        });
    }

    void result(String id, boolean ok, String payload) { act.callJs("onResult", id, ok, payload); }

    /* ---------- maklumat ---------- */
    @JavascriptInterface public String appInfo() {
        try { return new JSONObject().put("version", act.getPackageManager().getPackageInfo(act.getPackageName(), 0).versionName).put("android", Build.VERSION.SDK_INT).put("model", Build.MODEL).toString(); }
        catch (Exception e) { return "{}"; }
    }

    /** ukuran prestasi untuk log diagnostik: memori, haba, CPU */
    @JavascriptInterface public String perfInfo() {
        try {
            android.app.ActivityManager am = (android.app.ActivityManager) act.getSystemService(android.content.Context.ACTIVITY_SERVICE);
            android.app.ActivityManager.MemoryInfo mi = new android.app.ActivityManager.MemoryInfo(); am.getMemoryInfo(mi);
            Runtime rt = Runtime.getRuntime();
            JSONObject o = new JSONObject()
                .put("availMB", mi.availMem / 1048576).put("totalMB", mi.totalMem / 1048576).put("lowMem", mi.lowMemory)
                .put("nativeMB", android.os.Debug.getNativeHeapAllocatedSize() / 1048576)
                .put("javaMB", (rt.totalMemory() - rt.freeMemory()) / 1048576)
                .put("cpus", rt.availableProcessors());
            if (Build.VERSION.SDK_INT >= 29) {
                android.os.PowerManager pm = (android.os.PowerManager) act.getSystemService(android.content.Context.POWER_SERVICE);
                o.put("thermal", pm.getCurrentThermalStatus());
            }
            android.content.Intent b = act.registerReceiver(null, new android.content.IntentFilter(android.content.Intent.ACTION_BATTERY_CHANGED));
            if (b != null) o.put("battTempC", b.getIntExtra(android.os.BatteryManager.EXTRA_TEMPERATURE, 0) / 10.0).put("charging", b.getIntExtra(android.os.BatteryManager.EXTRA_PLUGGED, 0) != 0);
            return o.toString();
        } catch (Exception e) { return "{}"; }
    }

    /* ---------- suara ---------- */
    @JavascriptInterface public void startListening(String lang, int token, boolean wake, boolean preferOffline) { if (closed) return; kws.stop(); main.post(() -> { if (!closed) speech.start(lang, token, wake, preferOffline); }); }
    /* hentikan KEDUA-DUA pengecam: wake word offline dilepaskan serta-merta (join) supaya mic bebas untuk Google / rakaman */
    @JavascriptInterface public void stopListening() { kws.stop(); main.post(speech::stop); }
    /* wake word offline (sherpa-onnx KWS) */
    @JavascriptInterface public boolean kwsAvailable() { return kws.available(); }
    @JavascriptInterface public void kwsStart(int token, String extra, double threshold) { if (closed) return; main.post(speech::stop); kws.start(token, extra, (float) threshold); }
    @JavascriptInterface public String kwsProbe() { return kws.probe(); }
    @JavascriptInterface public void kwsRecord(String id, double seconds) { kws.record(id, seconds); }
    @JavascriptInterface public void kwsScan(String id, String keywords, double threshold) { kws.scan(id, keywords, (float) threshold); }
    /** pengecam suara tersangkut: musnahkan dan cipta semula */
    @JavascriptInterface public void resetSpeech() { main.post(speech::destroy); }
    /** sebab app dibuka semula kali lepas (beku / ranap / memori), sekali baca */
    @JavascriptInterface public String lastCrash() {
        android.content.SharedPreferences sp = act.getSharedPreferences("matlex", android.content.Context.MODE_PRIVATE);
        String v = sp.getString("lastCrash", ""); if (!v.isEmpty()) sp.edit().remove("lastCrash").apply();
        String ex = exitReasons(sp);
        String rr = sp.getString("lastRenderer", ""); if (!rr.isEmpty()) sp.edit().remove("lastRenderer").apply();
        StringBuilder o = new StringBuilder();
        for (String x : new String[]{v, rr.isEmpty() ? "" : "renderer: " + rr, ex}) if (!x.isEmpty()) { if (o.length() > 0) o.append(" | "); o.append(x); }
        return o.toString();
    }
    /** Android 11+: sebab sebenar proses MatLex tamat kali lepas (ranap native, memori, ANR, dibunuh sistem),
     *  termasuk yang CrashSaver tidak nampak (ranap native / tertutup senyap). Hanya yang belum dilaporkan. */
    private String exitReasons(android.content.SharedPreferences sp) {
        if (android.os.Build.VERSION.SDK_INT < 30) return "";
        try {
            android.app.ActivityManager am = (android.app.ActivityManager) act.getSystemService(android.content.Context.ACTIVITY_SERVICE);
            java.util.List<android.app.ApplicationExitInfo> list = am.getHistoricalProcessExitReasons(act.getPackageName(), 0, 5);
            long seen = sp.getLong("exitSeen", 0), newest = seen;
            StringBuilder o = new StringBuilder();
            for (android.app.ApplicationExitInfo e : list) {
                if (e.getTimestamp() <= seen) continue;
                newest = Math.max(newest, e.getTimestamp());
                int r = e.getReason();
                /* keluar biasa (pengguna tutup / app sendiri) tidak menarik */
                if (r == android.app.ApplicationExitInfo.REASON_USER_REQUESTED || r == android.app.ApplicationExitInfo.REASON_EXIT_SELF
                        || r == android.app.ApplicationExitInfo.REASON_USER_STOPPED || r == android.app.ApplicationExitInfo.REASON_PACKAGE_UPDATED) continue;
                String name;
                switch (r) {
                    case android.app.ApplicationExitInfo.REASON_CRASH: name = "ranap Java"; break;
                    case android.app.ApplicationExitInfo.REASON_CRASH_NATIVE: name = "ranap native"; break;
                    case android.app.ApplicationExitInfo.REASON_ANR: name = "ANR (beku)"; break;
                    case android.app.ApplicationExitInfo.REASON_LOW_MEMORY: name = "memori rendah"; break;
                    case android.app.ApplicationExitInfo.REASON_SIGNALED: name = "isyarat " + e.getStatus(); break;
                    case android.app.ApplicationExitInfo.REASON_EXCESSIVE_RESOURCE_USAGE: name = "guna sumber berlebihan"; break;
                    case android.app.ApplicationExitInfo.REASON_INITIALIZATION_FAILURE: name = "gagal mula"; break;
                    case android.app.ApplicationExitInfo.REASON_PERMISSION_CHANGE: name = "kebenaran ditukar"; break;
                    case android.app.ApplicationExitInfo.REASON_DEPENDENCY_DIED: name = "kebergantungan mati"; break;
                    default: name = "sebab " + r;
                }
                if (o.length() > 0) o.append(" | ");
                o.append(name).append(" @ ").append(new java.util.Date(e.getTimestamp()))
                 .append(" pss=").append(e.getPss() / 1024).append("MB rss=").append(e.getRss() / 1024).append("MB");
                if (e.getDescription() != null) o.append(" (").append(e.getDescription()).append(")");
                if (e.getProcessName() != null && !act.getPackageName().equals(e.getProcessName())) o.append(" proses=").append(e.getProcessName());
                /* ranap native / ANR: baris awal jejak (fungsi mana yang ranap) */
                if (r == android.app.ApplicationExitInfo.REASON_CRASH_NATIVE || r == android.app.ApplicationExitInfo.REASON_ANR) {
                    try (java.io.InputStream in = e.getTraceInputStream()) {
                        if (in != null) {
                            byte[] b = new byte[r == android.app.ApplicationExitInfo.REASON_ANR ? 6000 : 3000]; int n = 0, k;
                            while (n < b.length && (k = in.read(b, n, b.length - n)) > 0) n += k;
                            String tr = new String(b, 0, n, "UTF-8").replaceAll("[^\\x20-\\x7E\\n]", "");
                            o.append(" jejak: ").append(tr.replace('\n', ' ').replaceAll(" +", " "));
                        }
                    } catch (Throwable ignored) {}
                }
            }
            if (newest > seen) sp.edit().putLong("exitSeen", newest).apply();
            return o.toString();
        } catch (Throwable t) { return ""; }
    }
    @JavascriptInterface public void speak(int id, String text, String lang, double rate, double pitch) { main.post(() -> tts.speak(id, text, lang, (float) rate, (float) pitch)); }
    @JavascriptInterface public void stopSpeaking() { main.post(tts::stop); }
    @JavascriptInterface public void setVoice(String engine, String enVoice) { tts.setVoice(engine, enVoice); }
    @JavascriptInterface public boolean offlineVoice() { return tts.offlineAvailable(); }
    /* suara offline dimuat turun dalam app (bukan dalam APK) */
    @JavascriptInterface public String voiceStatus() { return tts.voiceStatus(); }
    @JavascriptInterface public void voiceDownload(String packs) { tts.voiceDownload(packs); }
    @JavascriptInterface public void voiceCancel() { tts.voiceCancel(); }
    @JavascriptInterface public void voiceDelete(String pack) { tts.voiceDelete(pack); }
    /** skrin phone berkunci? (tindakan PC/emel ditolak bila berkunci: MatLex boleh dipapar atas skrin kunci untuk alarm) */
    @JavascriptInterface public boolean isLocked() {
        android.app.KeyguardManager k = (android.app.KeyguardManager) act.getSystemService(android.content.Context.KEYGUARD_SERVICE);
        return k != null && k.isKeyguardLocked();
    }

    /* ---------- skrin & getaran ---------- */
    @JavascriptInterface public void setKeepAwake(boolean on) {
        main.post(() -> { if (on) act.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else act.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); });
    }
    @JavascriptInterface public void setBrightness(double v) {
        main.post(() -> {
            WindowManager.LayoutParams lp = act.getWindow().getAttributes();
            lp.screenBrightness = v < 0 ? WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE : (float) Math.max(0.01, Math.min(1, v));
            act.getWindow().setAttributes(lp);
        });
    }
    @JavascriptInterface public void vibrate(int ms) {
        Vibrator v = (Vibrator) act.getSystemService(android.content.Context.VIBRATOR_SERVICE);
        if (v != null) v.vibrate(VibrationEffect.createOneShot(Math.max(10, ms), VibrationEffect.DEFAULT_AMPLITUDE));
    }

    /* ---------- alarm ---------- */
    @JavascriptInterface public void scheduleAlarm(String id, double at, String title, String body, boolean ring) { Alarms.schedule(act, id, (long) at, title, body, ring); }
    @JavascriptInterface public void cancelAlarm(String id) { Alarms.cancel(act, id); }

    /* ---------- Hub PC ---------- */
    @JavascriptInterface public void linkConnect(String urlsJson, String fingerprint, String token, String deviceId, String deviceName) {
        try {
            JSONArray a = new JSONArray(urlsJson); String[] urls = new String[a.length()];
            for (int i = 0; i < a.length(); i++) urls[i] = a.getString(i);
            link.connect(urls, fingerprint, token, deviceId, deviceName);
        } catch (Exception e) { act.callJs("onLink", "error", "bad-config"); }
    }
    @JavascriptInterface public void linkSend(String msg) { link.send(msg); }
    @JavascriptInterface public void linkClose() { link.close(); }

    /* ---------- buka laman/app luar dalam pelayar (bukan dalam WebView yang ada jambatan ini) ---------- */
    @JavascriptInterface public void openExternal(String url) {
        try {
            Uri u = Uri.parse(url);
            if (!"https".equals(u.getScheme()) && !"http".equals(u.getScheme())) return;
            Intent i = new Intent(Intent.ACTION_VIEW, u); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            act.startActivity(i);
        } catch (Exception ignored) {}
    }

    /* ---------- HTTP tanpa sekatan CORS (cuaca, waktu solat, DuckDuckGo): https sahaja ---------- */
    @JavascriptInterface public void http(String id, String method, String url, String headersJson, String body) {
        io.execute(() -> {
            try {
                if (url == null || !url.startsWith("https://")) throw new IllegalArgumentException("https sahaja");
                Request.Builder rb = new Request.Builder().url(url);
                JSONObject h = new JSONObject(headersJson == null || headersJson.isEmpty() ? "{}" : headersJson);
                String ctype = "application/json";
                for (Iterator<String> it = h.keys(); it.hasNext(); ) {
                    String k = it.next(); rb.header(k, h.getString(k));
                    if (k.equalsIgnoreCase("content-type")) ctype = h.getString(k);
                }
                rb.header("User-Agent", "Mozilla/5.0 (Linux; Android) MatLex/1.0");
                if ("GET".equalsIgnoreCase(method)) rb.get();
                else rb.method(method.toUpperCase(), RequestBody.create(body == null ? "" : body, MediaType.parse(ctype)));
                try (Response r = http.newCall(rb.build()).execute()) {
                    String text = r.body() != null ? r.body().string() : "";
                    result(id, true, new JSONObject().put("status", r.code()).put("body", text).toString());
                }
            } catch (Exception e) { result(id, false, String.valueOf(e.getMessage())); }
        });
    }

    /* ---------- buka setting Android ---------- */
    @JavascriptInterface public void openSettings(String which) {
        main.post(() -> {
            try {
                Intent i;
                switch (which) {
                    case "battery":
                        i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + act.getPackageName()));
                        break;
                    case "launcher": i = new Intent(Settings.ACTION_HOME_SETTINGS); break;
                    case "tts": i = new Intent("com.android.settings.TTS_SETTINGS"); break;
                    default: i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + act.getPackageName()));
                }
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                act.startActivity(i);
            } catch (Exception e) {
                try { act.startActivity(new Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception ignored) {}
            }
        });
    }
}
