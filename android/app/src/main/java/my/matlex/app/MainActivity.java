package my.matlex.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/** MatLex: satu WebView skrin penuh yang memuatkan app web dari dalam APK, ditambah bridge native. */
public class MainActivity extends Activity {
    static volatile MainActivity current;
    static volatile boolean inForeground = false;
    static volatile boolean meetingActive = false;   // rakaman mesyuarat berjalan (lihat MeetingService)

    WebView web;
    Bridge bridge;
    AudioRoute route;
    private PermissionRequest pendingWebPermission;
    private ValueCallback<Uri[]> fileCallback;
    private String pendingAlarmId;
    private boolean pendingVoice = false;
    private boolean pageLoaded = false;
    private static final int REQ_PERMS = 41, REQ_FILE = 42, REQ_WEB = 43;
    private boolean askingStartup = false;   // dialog kebenaran permulaan masih terbuka
    private static final String URL = "https://appassets.androidplatform.net/assets/www/index.html";
    /* renderer WebView mati: bina semula WebView SAHAJA (model suara/KWS kekal), dengan jeda makin panjang */
    private int goneCount = 0, webFails = 0;
    private long goneWindow = 0, loadedAt = 0;
    private boolean webPending = false, killedByWatchdog = false, safeMode = false;
    private WebViewAssetLoader loader;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        current = this;
        /* perekod ranap: simpan sebab app tutup sendiri, ditunjuk dalam log diagnostik bila dibuka semula */
        final Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
        if (!(prev instanceof CrashSaver)) Thread.setDefaultUncaughtExceptionHandler(new CrashSaver(getApplicationContext(), prev));
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        Diag.sessionStart(this);   // sentinel "sesi hidup": jika app mati tanpa tutup bersih, dilaporkan bila dibuka semula
        bridge = new Bridge(this);
        route = new AudioRoute(this);
        buildWeb();
        if (savedInstanceState == null) askPermissions();
        handleIntent(getIntent());
    }

    /** cipta WebView + muat MatLex. Gagal (contoh: WebView sistem sedang dikemas kini) = skrin mesej, cuba semula. */
    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void buildWeb() {
        if (isFinishing() || isDestroyed()) return;
        try {
            buildWeb0();
            webFails = 0;
        } catch (Throwable t) {
            android.util.Log.e("MatLex", "WebView gagal dicipta", t);
            Diag.note(this, "WebView gagal: " + t);
            if (web != null) { try { web.destroy(); } catch (Throwable ignored) {} web = null; }
            android.widget.TextView tv = new android.widget.TextView(this);
            tv.setBackgroundColor(0xFF000000); tv.setTextColor(0xFFAACCDD); tv.setTextSize(18); tv.setGravity(android.view.Gravity.CENTER); tv.setPadding(48, 48, 48, 48);
            tv.setText("MatLex sedang menunggu paparan sistem (Android System WebView) siap dikemas kini…\n\nWaiting for the system WebView to finish updating…");
            setContentView(tv);
            if (++webFails <= 20) tv.postDelayed(this::buildWeb, Math.min(30000, 2000L * webFails));
        }
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void buildWeb0() {
        pageLoaded = false;
        web = new WebView(this);
        web.setBackgroundColor(0xFF000000);
        setContentView(web);
        immersive();   // SELEPAS setContentView: Android 11+ ranap (DecorView null) jika dipanggil sebelum tetingkap dibina

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        if (loader == null) loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) return false;
                /* laman luar TIDAK dibuka dalam WebView MatLex (jambatan AndroidBridge ada di setiap frame): buka dalam pelayar */
                if (request.isForMainFrame() || request.hasGesture()) {
                    if ("https".equals(u.getScheme()) || "http".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
                }
                return true;
            }
            /* paparan MatLex mati (kehabisan memori / ranap): buka semula, jangan biar skrin beku */
            @Override
            public boolean onRenderProcessGone(WebView view, android.webkit.RenderProcessGoneDetail detail) {
                boolean crash = detail != null && detail.didCrash();
                android.util.Log.w("MatLex", "WebView renderer mati, crash=" + crash);
                String why = killedByWatchdog ? "beku >20 s (pengawal)" : crash ? "renderer ranap" : "renderer dibunuh sistem (memori)";
                killedByWatchdog = false;
                /* WebView yang renderernya mati TIDAK boleh digunakan lagi (boleh ranapkan app): buang dahulu */
                try { android.view.ViewGroup p = (android.view.ViewGroup) view.getParent(); if (p != null) p.removeView(view); view.destroy(); } catch (Throwable ignored) {}
                if (web == view) web = null;
                pageLoaded = false;
                long now = android.os.SystemClock.elapsedRealtime();
                if (now - goneWindow > 120000) { goneWindow = now; goneCount = 0; }
                goneCount++;
                if (goneCount >= 3 && !safeMode) safeMode = true;   // 3 kali dalam 2 minit: mod selamat (tanpa kamera/MediaPipe)
                String msg = why + " · kali " + goneCount + (safeMode ? " · mod selamat" : "") + (inForeground ? "" : " · di latar");
                Diag.note(MainActivity.this, msg);
                /* bina semula WebView sahaja (model suara & wake word kekal). Di latar: tunggu app dibuka. */
                android.view.View blank = new android.view.View(MainActivity.this); blank.setBackgroundColor(0xFF000000); setContentView(blank);
                if (!inForeground) webPending = true;
                else blank.postDelayed(MainActivity.this::buildWeb, Math.min(30000, 500L << Math.min(goneCount, 6)));
                return true;
            }
            @Override
            public void onPageFinished(WebView view, String url) {
                pageLoaded = true;
                if (pendingAlarmId != null) { callJs("onAlarm", pendingAlarmId); pendingAlarmId = null; }
                if (pendingVoice) { pendingVoice = false; view.postDelayed(() -> callJs("onEarbud", "voice", "start"), 4000); }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    /* hanya halaman MatLex sendiri boleh guna mic/kamera */
                    Uri origin = request.getOrigin();
                    if (origin == null || !"appassets.androidplatform.net".equals(origin.getHost())) { request.deny(); return; }
                    /* hanya kebenaran yang DIMINTA (mic untuk dengar/mesyuarat, kamera untuk muka/"ini apa?") */
                    List<String> need = new ArrayList<>();
                    for (String r : request.getResources()) {
                        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r) && !hasPerm(Manifest.permission.RECORD_AUDIO)) need.add(Manifest.permission.RECORD_AUDIO);
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r) && !hasPerm(Manifest.permission.CAMERA)) need.add(Manifest.permission.CAMERA);
                    }
                    if (need.isEmpty()) { request.grant(request.getResources()); return; }
                    if (pendingWebPermission != null) pendingWebPermission.deny();   // jangan biar permintaan lama tergantung
                    pendingWebPermission = request;
                    if (askingStartup) return;   // dialog permulaan sedang dibuka: diproses selepas jawapannya
                    requestPermissions(need.toArray(new String[0]), REQ_WEB);
                });
            }
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                try { startActivityForResult(params.createIntent(), REQ_FILE); }
                catch (Exception e) { fileCallback = null; return false; }
                return true;
            }
        });

        /* pengawal: jika JavaScript MatLex beku lebih 10 s, tamatkan renderer (onRenderProcessGone akan buka semula) */
        if (Build.VERSION.SDK_INT >= 29) {
            web.setWebViewRenderProcessClient(new android.webkit.WebViewRenderProcessClient() {
                long since = 0;
                @Override public void onRenderProcessUnresponsive(WebView v, android.webkit.WebViewRenderProcess p) {
                    long now = System.currentTimeMillis();
                    if (since == 0) since = now;
                    /* jangan bunuh semasa memuat (30 s pertama), semasa mesyuarat dirakam, atau bila app di latar */
                    else if (now - since > 20000 && p != null && inForeground && !meetingActive
                            && android.os.SystemClock.elapsedRealtime() - loadedAt > 30000) {
                        killedByWatchdog = true; since = 0;
                        p.terminate();
                    }
                }
                @Override public void onRenderProcessResponsive(WebView v, android.webkit.WebViewRenderProcess p) { since = 0; }
            });
        }
        web.addJavascriptInterface(bridge, "AndroidBridge");
        loadedAt = android.os.SystemClock.elapsedRealtime();
        web.loadUrl(URL + (safeMode ? "?safe=1" : ""));
    }

    /* ---------- kebenaran ---------- */
    boolean hasPerm(String p) { return checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }

    void askPermissions() {
        List<String> need = new ArrayList<>();
        if (!hasPerm(Manifest.permission.RECORD_AUDIO)) need.add(Manifest.permission.RECORD_AUDIO);
        if (!hasPerm(Manifest.permission.CAMERA)) need.add(Manifest.permission.CAMERA);
        if (Build.VERSION.SDK_INT >= 33 && !hasPerm(Manifest.permission.POST_NOTIFICATIONS)) need.add(Manifest.permission.POST_NOTIFICATIONS);
        if (Build.VERSION.SDK_INT >= 31 && !hasPerm(Manifest.permission.BLUETOOTH_CONNECT)) need.add(Manifest.permission.BLUETOOTH_CONNECT);   // earbud
        if (!need.isEmpty()) { askingStartup = true; requestPermissions(need.toArray(new String[0]), REQ_PERMS); }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (route != null) route.refresh();
        if (requestCode == REQ_PERMS) askingStartup = false;
        if (pendingWebPermission != null && requestCode == REQ_PERMS) {
            /* permintaan WebView tiba semasa dialog permulaan: minta baki kebenaran sekarang */
            List<String> need = new ArrayList<>();
            for (String r : pendingWebPermission.getResources()) {
                if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r) && !hasPerm(Manifest.permission.RECORD_AUDIO)) need.add(Manifest.permission.RECORD_AUDIO);
                if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r) && !hasPerm(Manifest.permission.CAMERA)) need.add(Manifest.permission.CAMERA);
            }
            if (!need.isEmpty()) { requestPermissions(need.toArray(new String[0]), REQ_WEB); return; }
        }
        if (pendingWebPermission != null) {
            List<String> ok = new ArrayList<>();
            for (String r : pendingWebPermission.getResources()) {
                if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r) && hasPerm(Manifest.permission.RECORD_AUDIO)) ok.add(r);
                if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r) && hasPerm(Manifest.permission.CAMERA)) ok.add(r);
            }
            if (ok.isEmpty()) pendingWebPermission.deny(); else pendingWebPermission.grant(ok.toArray(new String[0]));
            pendingWebPermission = null;
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILE && fileCallback != null) {
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            fileCallback = null;
        }
    }

    /* ---------- alarm dari notifikasi ---------- */
    @Override
    protected void onNewIntent(Intent intent) { super.onNewIntent(intent); handleIntent(intent); }

    void handleIntent(Intent intent) {
        if (intent == null) return;
        /* butang pembantu earbud (tekan lama / ketik dua kali) → Android hantar VOICE_COMMAND */
        if (Intent.ACTION_VOICE_COMMAND.equals(intent.getAction()) || "android.speech.action.VOICE_SEARCH_HANDS_FREE".equals(intent.getAction())) {
            if (pageLoaded) callJs("onEarbud", "voice", intent.getAction()); else pendingVoice = true;
            return;
        }
        String id = intent.getStringExtra("alarmId");
        if (id == null) return;
        deliverAlarm(id);
    }
    /** alarm untuk JS: tunggu halaman dimuat (selepas renderer dibuka semula, MatLexNative.onAlarm mungkin belum wujud) */
    void deliverAlarm(String id) { runOnUiThread(() -> { if (pageLoaded) callJs("onAlarm", id); else pendingAlarmId = id; }); }

    /* ---------- panggil JS: MatLexNative.<fn>(args...) ---------- */
    void callJs(String fn, Object... args) {
        StringBuilder sb = new StringBuilder("window.MatLexNative&&MatLexNative.").append(fn).append("&&MatLexNative.").append(fn).append("(");
        for (int i = 0; i < args.length; i++) {
            if (i > 0) sb.append(',');
            Object a = args[i];
            if (a == null) sb.append("null");
            else if (a instanceof Number || a instanceof Boolean) sb.append(a.toString());
            else sb.append(JSONObject.quote(a.toString()));
        }
        sb.append(");");
        final String js = sb.toString();
        runOnUiThread(() -> { if (web != null && !isDestroyed()) web.evaluateJavascript(js, null); });
    }

    /* ---------- skrin ---------- */
    void immersive() {
        try { immersive0(); } catch (Exception e) { android.util.Log.w("MatLex", "immersive: " + e); }   // skrin penuh tidak wajib: jangan ranapkan app
    }
    private void immersive0() {
        if (getWindow().peekDecorView() == null) return;
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) { super.onWindowFocusChanged(hasFocus); if (hasFocus) immersive(); }

    @Override
    protected void onStart() {
        super.onStart(); if (route != null) route.setForeground(true);
        if (webPending) { webPending = false; buildWeb(); }   // renderer mati semasa di latar
    }

    @Override
    protected void onStop() { if (route != null) route.setForeground(false); super.onStop(); }

    @Override
    protected void onResume() { super.onResume(); inForeground = true; current = this; Diag.alive(this, true); if (web != null) web.onResume(); callJs("onResume"); }

    @Override
    protected void onPause() { inForeground = false; Diag.alive(this, false); callJs("onPause"); if (web != null && !meetingActive) web.onPause(); super.onPause(); }   // mesyuarat: jangan jeda WebView (audio terus dirakam)

    @Override
    protected void onDestroy() {
        if (meetingActive && current == this) { meetingActive = false; MeetingService.stop(this); }   // rakaman tamat bersama activity
        /* putuskan JS DAHULU: jika tidak, JS lama sempat memanggil jambatan semasa ia ditutup (recognizer / mic bocor) */
        if (web != null) { try { web.removeJavascriptInterface("AndroidBridge"); web.loadUrl("about:blank"); web.destroy(); } catch (Exception ignored) {} web = null; }
        if (bridge != null) bridge.shutdown();
        if (route != null) { route.shutdown(); route = null; }
        if (current == this) current = null;
        Diag.alive(this, false);
        super.onDestroy();
    }

    /* sistem kekurangan memori: lepaskan model yang tidak perlu (elak renderer / app dibunuh) */
    @Override
    public void onTrimMemory(int level) {
        super.onTrimMemory(level);
        /* RUNNING_LOW/CRITICAL = app di depan tapi memori hampir habis; MODERATE/COMPLETE = di latar, hampir dibunuh.
           (UI_HIDDEN biasa bila app ke latar: diabaikan) */
        boolean low = level == TRIM_MEMORY_RUNNING_LOW || level == TRIM_MEMORY_RUNNING_CRITICAL || level >= TRIM_MEMORY_MODERATE;
        if (low && bridge != null) {
            bridge.trimMemory();
            if (level == TRIM_MEMORY_RUNNING_CRITICAL) Diag.note(this, "memori sistem sangat rendah: model English dilepaskan");
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (web == null) { moveTaskToBack(true); return; }
        web.evaluateJavascript("(window.MatLexNative&&MatLexNative.onBack)?MatLexNative.onBack():false", v -> {
            if (!"true".equals(v)) moveTaskToBack(true);
        });
    }
}
