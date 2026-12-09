package my.matlex.app;

import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.util.Log;

import com.k2fsa.sherpa.onnx.GeneratedAudio;
import com.k2fsa.sherpa.onnx.OfflineTts;
import com.k2fsa.sherpa.onnx.OfflineTtsConfig;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Suara offline MatLex (sherpa-onnx): "ms" = Bahasa Melayu (Meta MMS), "en_male" / "en_female" = Inggeris British (Piper).
 * Model TIDAK dibungkus dalam APK: dimuat turun sekali dalam app (Settings › Suara offline) dari GitHub Releases
 * azizdigital/matlex (tag voices-v1) ke storan app (files/voices). Pek "espeak" = data sebutan untuk suara English.
 */
class VoiceEngine {
    private static final String TAG = "MatLexVoice";
    static final String BASE_URL = "https://github.com/azizdigital/matlex/releases/download/voices-v1/";
    static final String[] PACKS = { "ms", "en_male", "en_female", "espeak" };
    private final MainActivity act;
    private final File base;
    private final OkHttpClient http = new OkHttpClient.Builder().connectTimeout(30, java.util.concurrent.TimeUnit.SECONDS).readTimeout(60, java.util.concurrent.TimeUnit.SECONDS).build();
    private volatile boolean downloading, cancelDl;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();          // bercakap
    private final ExecutorService loader = Executors.newSingleThreadExecutor(r -> {      // muat model: keutamaan rendah
        Thread t = new Thread(() -> { android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_BACKGROUND); r.run(); }, "matlex-voice-load");
        t.setDaemon(true); return t;
    });
    private final Map<String, OfflineTts> loaded = new ConcurrentHashMap<>();
    private final Set<String> queued = java.util.Collections.newSetFromMap(new ConcurrentHashMap<>());
    private volatile String wantEn = "en_male";
    private volatile Set<Character> msChars;
    private volatile int current = -1;
    private volatile boolean stop;
    private AudioTrack track;
    private int trackRate, trackUsage;
    private volatile boolean dead = false;
    private final android.os.Handler main = new android.os.Handler(android.os.Looper.getMainLooper());
    private volatile boolean wanted = false;   // pemilik pilih suara offline (TtsHelper.setVoice); jika tidak, jangan muat model besar
    /* pramuat BM sahaja (bahasa utama); model English dimuat bila ayat English pertama diminta (Google menjawab sementara) */
    private final Runnable preloadLater = () -> { if (!wanted) return; preload("ms"); };
    void setWanted(boolean on) { wanted = on; }

    VoiceEngine(MainActivity act) {
        this.act = act; this.base = new File(act.getFilesDir(), "voices");
        /* Jangan bebankan phone masa app baru dibuka (splash, ucapan): muat model di latar 20 s kemudian.
           Sebelum model sedia, MatLex guna suara Google supaya tiada kelewatan. */
        if (available()) main.postDelayed(preloadLater, 20000);
    }

    /** pek dimuat turun lengkap (penanda .ok ditulis selepas semua fail diekstrak) */
    boolean has(String pack) { return new File(base, pack + ".ok").exists(); }
    /** suara boleh digunakan: model ada, dan untuk English data espeak juga ada */
    boolean usable(String key) { return has(key) && (key.equals("ms") || has("espeak")); }
    boolean available() { return usable("ms") || usable("en_male") || usable("en_female"); }

    String status() {
        try {
            org.json.JSONObject o = new org.json.JSONObject();
            for (String p : PACKS) o.put(p, has(p));
            o.put("downloading", downloading);
            o.put("bytes", du(base));
            o.put("free", act.getFilesDir().getUsableSpace());
            return o.toString();
        } catch (Exception e) { return "{}"; }
    }
    private static long du(File f) { if (f == null || !f.exists()) return 0; if (f.isFile()) return f.length(); long n = 0; File[] l = f.listFiles(); if (l != null) for (File c : l) n += du(c); return n; }

    /** muat turun pek (contoh "ms,en_male,espeak") satu-satu; kemajuan ke JS: onVoiceDl(jenis, pek, nilai) */
    void download(String packsCsv) {
        if (downloading) return;
        downloading = true; cancelDl = false;
        new Thread(() -> {
            String cur = "";
            try {
                org.json.JSONObject manifest = fetchManifest();
                for (String raw : packsCsv.split(",")) {
                    String p = raw.trim(); cur = p;
                    if (p.isEmpty() || has(p) || !java.util.Arrays.asList(PACKS).contains(p)) continue;
                    org.json.JSONObject m = manifest == null ? null : manifest.optJSONObject(p);
                    fetchPack(p, m == null ? "" : m.optString("sha256", ""));
                    act.callJs("onVoiceDl", "packdone", p, 100);
                }
                act.callJs("onVoiceDl", "done", "", 100);
                main.post(() -> preload("ms"));
            } catch (Throwable e) {
                Log.w(TAG, "muat turun suara " + cur + ": " + e);
                act.callJs("onVoiceDl", cancelDl ? "cancelled" : "error", cur, String.valueOf(e.getMessage()));
            } finally { downloading = false; }
        }, "matlex-voice-dl").start();
    }
    void cancelDownload() { cancelDl = true; okhttp3.Call c = curCall; if (c != null) c.cancel(); }

    /** voices.json dari release: {pek: {bytes, sha256}}; null jika tak dapat (muat turun tetap jalan tanpa semakan) */
    private org.json.JSONObject fetchManifest() {
        Request req = new Request.Builder().url(BASE_URL + "voices.json").header("User-Agent", "MatLex").build();
        try (Response res = http.newCall(req).execute()) {
            if (!res.isSuccessful() || res.body() == null) return null;
            return new org.json.JSONObject(res.body().string());
        } catch (Exception e) { Log.w(TAG, "voices.json: " + e); return null; }
    }

    private volatile okhttp3.Call curCall;   // untuk batal semasa menyambung/membaca
    private static final java.util.Map<String, String[]> REQUIRED = new java.util.HashMap<>();
    static {
        REQUIRED.put("ms", new String[] { "ms/model.onnx", "ms/tokens.txt" });
        REQUIRED.put("en_male", new String[] { "en_male/model.onnx", "en_male/tokens.txt" });
        REQUIRED.put("en_female", new String[] { "en_female/model.onnx", "en_female/tokens.txt" });
        REQUIRED.put("espeak", new String[] { "espeak-ng-data/phontab" });
    }
    private static String dirOf(String p) { return p.equals("espeak") ? "espeak-ng-data" : p; }

    /* muat turun ke .zip.part → semak SHA-256 → ekstrak ke folder sementara → semak fail wajib → alih ke tempat → barulah tulis .ok */
    private void fetchPack(String p, String sha256) throws Exception {
        base.mkdirs();
        java.security.MessageDigest md = java.security.MessageDigest.getInstance("SHA-256");
        File zip = new File(base, p + ".zip.part"), tmp = new File(base, p + ".tmp");
        rm(tmp);
        try {
            Request req = new Request.Builder().url(BASE_URL + "voice-" + p + ".zip").header("User-Agent", "MatLex").build();
            okhttp3.Call call = http.newCall(req); curCall = call;
            if (cancelDl) throw new InterruptedException("dibatalkan");
            try (Response res = call.execute()) {
                if (!res.isSuccessful() || res.body() == null) throw new IllegalStateException("HTTP " + res.code());
                long total = res.body().contentLength(), got = 0, lastMb = -1; int last = -1;
                try (InputStream in = res.body().byteStream(); OutputStream out = new FileOutputStream(zip)) {
                    byte[] b = new byte[64 * 1024]; int n;
                    while ((n = in.read(b)) > 0) {
                        if (cancelDl) throw new InterruptedException("dibatalkan");
                        out.write(b, 0, n); md.update(b, 0, n); got += n;
                        int pct = total > 0 ? (int) (got * 100 / total) : -1;
                        long mb = got >> 20;
                        if (pct != last || (total <= 0 && mb != lastMb)) { last = pct; lastMb = mb; act.callJs("onVoiceDl", "progress", p, pct, got, total); }
                    }
                }
                if (total > 0 && got < total) throw new IllegalStateException("muat turun tidak lengkap");
            } finally { curCall = null; }
            if (!sha256.isEmpty()) {
                StringBuilder hex = new StringBuilder(); for (byte x : md.digest()) hex.append(String.format("%02x", x));
                if (!hex.toString().equalsIgnoreCase(sha256)) throw new IllegalStateException("fail suara rosak (semakan SHA-256 gagal), cuba lagi");
            }
            act.callJs("onVoiceDl", "extract", p, 0);
            tmp.mkdirs();
            File canon = tmp.getCanonicalFile();
            try (ZipInputStream z = new ZipInputStream(new FileInputStream(zip))) {
                ZipEntry e; byte[] b = new byte[64 * 1024];
                while ((e = z.getNextEntry()) != null) {
                    if (cancelDl) throw new InterruptedException("dibatalkan");
                    File f = new File(tmp, e.getName()).getCanonicalFile();
                    if (!f.getPath().startsWith(canon.getPath() + File.separator)) throw new SecurityException("laluan zip tidak sah");
                    if (e.isDirectory()) { f.mkdirs(); continue; }
                    f.getParentFile().mkdirs();
                    try (OutputStream out = new FileOutputStream(f)) { int n; while ((n = z.read(b)) > 0) out.write(b, 0, n); }
                }
            }
            for (String r : REQUIRED.get(p)) { File f = new File(tmp, r); if (!f.isFile() || f.length() == 0) throw new IllegalStateException("pek suara tidak lengkap: " + r); }
            if (cancelDl) throw new InterruptedException("dibatalkan");
            File dst = new File(base, dirOf(p));
            rm(dst);
            if (!new File(tmp, dirOf(p)).renameTo(dst)) throw new IllegalStateException("gagal menyimpan suara");
            try (OutputStream o = new FileOutputStream(new File(base, p + ".ok"))) { o.write("1".getBytes("UTF-8")); }
        } finally { zip.delete(); rm(tmp); }
    }

    /** padam pek dari phone */
    void delete(String p) {
        if (!java.util.Arrays.asList(PACKS).contains(p)) return;
        if (downloading) cancelDownload();   // muat turun yang sedang berjalan tidak akan menulis .ok selepas ini
        OfflineTts t = loaded.remove(p);
        if (t != null) try { worker.submit(t::release); } catch (Exception ignored) {}
        if (p.equals("espeak")) for (String k : new String[] { "en_male", "en_female" }) { OfflineTts u = loaded.remove(k); if (u != null) try { worker.submit(u::release); } catch (Exception ignored) {} }
        new File(base, p + ".ok").delete();   // serta-merta: tiada muatan baharu
        /* padam fail di benang loader: SELEPAS model yang sedang dimuat siap (padam semasa sherpa membaca = _Exit senyap) */
        Runnable wipe = () -> { rm(new File(base, dirOf(p))); new File(base, p + ".zip.part").delete(); rm(new File(base, p + ".tmp")); };
        try { loader.submit(wipe); } catch (Exception e) { wipe.run(); }
    }
    private static void rm(File f) { File[] l = f.listFiles(); if (l != null) for (File c : l) rm(c); f.delete(); }


    void setEnVoice(String en) { wantEn = "en_female".equals(en) ? "en_female" : "en_male"; }

    /** muat model di latar (sekali) */
    void preload(String key) {
        if (dead || !usable(key) || loaded.containsKey(key) || !queued.add(key)) return;
        /* activity mungkin sudah dimusnahkan (dibuka semula): executor ditutup → jangan ranapkan app */
        try { loader.submit(() -> {
            try {
                act.callJs("onTts", "loading", key);
                load(key);
            } catch (Throwable e) { Log.w(TAG, "muat " + key + ": " + e); act.callJs("onTts", "loadfail", key); }
            finally { queued.remove(key); }
        }); } catch (java.util.concurrent.RejectedExecutionException e) { queued.remove(key); }
    }

    /** id = untuk panggilan balik onTts; voice = en_male | en_female untuk ayat English. */
    void speak(int id, String text, String lang, float rate, String enVoice, Runnable fallback) {
        boolean ms0 = lang == null || lang.startsWith("ms") || lang.startsWith("id");
        String key0 = ms0 ? "ms" : ("en_female".equals(enVoice) ? "en_female" : "en_male");
        if (!loaded.containsKey(key0)) {   // model belum sedia/belum dimuat turun: guna Google sekarang dan muat di latar
            stop(); preload(key0); if (fallback != null) act.runOnUiThread(fallback); return;
        }
        if (dead) { if (fallback != null) act.runOnUiThread(fallback); return; }
        stop = true; current = id;
        AudioTrack t0 = track;   // ucapan baru memotong yang lama: kosongkan penimbal supaya "end" tidak dihantar awal
        if (t0 != null) { try { t0.pause(); t0.flush(); } catch (Exception ignored) {} }
        try { worker.submit(() -> {
            if (current != id) return;
            stop = false;
            try {
                boolean ms = ms0;
                String key = key0;
                OfflineTts tts = loaded.get(key);
                if (tts == null) throw new IllegalStateException("model " + key + " belum dimuat");
                /* pecah ayat DULU (model BM tiada tanda baca), kemudian sediakan setiap ayat; jeda pendek antara ayat */
                List<String> parts = new ArrayList<>();
                for (String p : TextChunks.split(text, !ms)) { String q = ms ? MalayText.prepare(p, msChars) : p; if (!q.trim().isEmpty()) parts.add(q); }
                act.callJs("onTts", "start", id);
                long frames = 0; int rateHz = tts.sampleRate();
                for (String p : parts) {
                    if (stop || current != id) break;
                    if (p.trim().isEmpty()) continue;
                    Diag.crumb(act, "suara offline: jana " + key + " " + p.length() + " aksara");
                    GeneratedAudio a = tts.generate(p, 0, Math.max(0.6f, Math.min(1.6f, rate)));
                    Diag.crumbDone(act);
                    if (stop || current != id) break;
                    frames += play(a.samples, a.sampleRate);
                    if (ms) frames += play(new float[a.sampleRate / 6], a.sampleRate);   // jeda ~0.17 s
                    rateHz = a.sampleRate;
                }
                if (!stop && current == id) waitDone(frames, rateHz);
                act.callJs("onTts", "end", id);
            } catch (Throwable e) {
                Log.w(TAG, "suara offline gagal: " + e);
                if (current == id && fallback != null) act.runOnUiThread(fallback); else act.callJs("onTts", "error", id);
            }
        }); } catch (java.util.concurrent.RejectedExecutionException e) { act.callJs("onTts", "error", id); }
    }

    /** memori sistem rendah: lepaskan model English (dimuat semula bila perlu) */
    void trimMemory() {
        try { worker.submit(() -> { for (String k : new String[] { "en_male", "en_female" }) { OfflineTts t = loaded.remove(k); if (t != null) t.release(); } }); } catch (Exception ignored) {}
    }

    void stop() {
        stop = true; current = -1;
        AudioTrack t = track;
        if (t != null) { try { t.pause(); t.flush(); } catch (Exception ignored) {} }
    }

    void shutdown() {
        dead = true; main.removeCallbacks(preloadLater);
        stop(); loader.shutdownNow();
        /* loaded.remove() atomik: hanya SATU benang dapat setiap model, jadi tiada "release" dua kali (double free) */
        try { worker.submit(() -> { for (String k : new ArrayList<>(loaded.keySet())) { OfflineTts t = loaded.remove(k); if (t != null) t.release(); } if (track != null) { track.release(); track = null; } }); } catch (Exception ignored) {}
        worker.shutdown();
    }

    /* ---------- dalaman ---------- */

    private OfflineTts load(String key) throws Exception {
        OfflineTts t = loaded.get(key);
        if (t != null) return t;
        OfflineTtsConfig c = new OfflineTtsConfig();
        c.model.vits.model = new File(base, key + "/model.onnx").getAbsolutePath();
        c.model.vits.tokens = new File(base, key + "/tokens.txt").getAbsolutePath();
        if (!key.equals("ms")) c.model.vits.dataDir = new File(base, "espeak-ng-data").getAbsolutePath();
        c.model.numThreads = 2;   // 2 teras besar Kirin 980; selebihnya untuk UI & audio
        c.maxNumSentences = 1;
        long t0 = System.currentTimeMillis();
        Diag.crumb(act, "suara offline: muat " + key);
        t = new OfflineTts(null, c);   // null = baca fail dari storan (bukan assets)
        Diag.crumbDone(act);
        if (dead) { t.release(); throw new IllegalStateException("enjin sudah ditutup"); }   // activity dimusnahkan semasa memuat
        Log.i(TAG, "model " + key + " dimuat dalam " + (System.currentTimeMillis() - t0) + " ms");
        if (key.equals("ms")) msChars = readTokens(new File(base, "ms/tokens.txt"));
        if (!usable(key)) { t.release(); throw new IllegalStateException("suara " + key + " dipadam semasa dimuat"); }
        loaded.put(key, t);
        if (dead) { OfflineTts x = loaded.remove(key); if (x != null) x.release(); throw new IllegalStateException("enjin sudah ditutup"); }
        act.callJs("onTts", "ready", key);
        return t;
    }

    private Set<Character> readTokens(File path) {
        Set<Character> s = new HashSet<>();
        try (BufferedReader r = new BufferedReader(new InputStreamReader(new FileInputStream(path), "UTF-8"))) {
            String line;
            while ((line = r.readLine()) != null) {
                if (line.isEmpty()) continue;
                char c = line.charAt(0);
                if (line.length() >= 2 && line.charAt(1) == ' ' || line.length() == 1) s.add(c);
                else if (line.startsWith(" ")) s.add(' ');
            }
        } catch (Exception e) { return null; }
        s.add(' ');
        return s;
    }

    private int play(float[] samples, int rate) {
        int usage = AudioRoute.voiceToEarbud ? AudioAttributes.USAGE_VOICE_COMMUNICATION : AudioAttributes.USAGE_ASSISTANT;   // earbud: ikut saluran panggilan
        if (track == null || trackRate != rate || trackUsage != usage) {
            if (track != null) track.release();
            int min = AudioTrack.getMinBufferSize(rate, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_FLOAT);
            track = new AudioTrack.Builder()
                .setAudioAttributes(new AudioAttributes.Builder().setUsage(usage).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                .setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_FLOAT).setSampleRate(rate).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                .setBufferSizeInBytes(Math.max(min, rate * 4))
                .setTransferMode(AudioTrack.MODE_STREAM).build();
            trackRate = rate; trackUsage = usage;
        }
        if (track.getPlayState() != AudioTrack.PLAYSTATE_PLAYING) { track.flush(); track.play(); }
        int off = 0;
        while (off < samples.length && !stop) {
            int n = track.write(samples, off, Math.min(4096, samples.length - off), AudioTrack.WRITE_BLOCKING);
            if (n <= 0) break;
            off += n;
        }
        return off;
    }

    /** Setiap ucapan bermula dengan flush() + play(), jadi kepala main bermula dari 0: tunggu sehingga semua bingkai dimainkan. */
    private void waitDone(long frames, int rate) {
        AudioTrack t = track; if (t == null) return;
        long until = System.currentTimeMillis() + 1500 + frames * 1000L / Math.max(1, rate);
        try {
            while (!stop && System.currentTimeMillis() < until && (t.getPlaybackHeadPosition() & 0xffffffffL) < frames) Thread.sleep(30);
            t.stop();
        } catch (Exception ignored) {}
    }
}
