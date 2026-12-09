package my.matlex.app;

import android.content.Context;
import android.content.SharedPreferences;

import java.io.BufferedReader;
import java.io.InputStreamReader;

/**
 * Jejak untuk siasat "tutup senyap": sentinel sesi, jejak langkah native terakhir (breadcrumb) dan nota.
 * Semuanya dilaporkan sekali dalam log diagnostik (Bridge.lastCrash) bila MatLex dibuka semula.
 */
final class Diag {
    private Diag() {}
    private static SharedPreferences sp(Context c) { return c.getSharedPreferences("matlex", Context.MODE_PRIVATE); }
    private static volatile String crumb = "";

    /** tambah nota pada laporan seterusnya (disimpan segera) */
    static synchronized void note(Context c, String msg) {
        try {
            SharedPreferences p = sp(c);
            String old = p.getString("lastCrash", "");
            String v = (old.isEmpty() ? "" : old + " | ") + msg + " @ " + new java.util.Date();
            if (v.length() > 6000) v = v.substring(v.length() - 6000);
            p.edit().putString("lastCrash", v).apply();
        } catch (Throwable ignored) {}
    }

    /** langkah native semasa (contoh "tts.load ms"): jika proses mati di tengahnya, ia muncul dalam laporan */
    static void crumb(Context c, String what) {
        crumb = what;
        try { sp(c).edit().putString("crumb", what + " @ " + new java.util.Date()).apply(); } catch (Throwable ignored) {}
    }
    static void crumbDone(Context c) { crumb(c, "-"); }

    /** app di depan (onResume) / tidak (onPause, onDestroy) */
    static void alive(Context c, boolean on) {
        try { sp(c).edit().putBoolean("alive", on).apply(); } catch (Throwable ignored) {}
    }

    /** dipanggil awal onCreate: sesi lepas mati semasa di depan tanpa onPause = keluar tidak bersih */
    static void sessionStart(Context c) {
        try {
            SharedPreferences p = sp(c);
            if (p.getBoolean("alive", false)) {
                String cr = p.getString("crumb", "");
                StringBuilder o = new StringBuilder("MatLex tertutup tanpa amaran semasa dipakai");
                if (!cr.isEmpty() && !cr.startsWith("-")) o.append(" · langkah terakhir: ").append(cr);
                String lc = ownLogcat();
                if (!lc.isEmpty()) o.append(" · logcat: ").append(lc);
                note(c, o.toString());
            }
            p.edit().putBoolean("alive", false).putString("crumb", "").apply();
        } catch (Throwable ignored) {}
    }

    /** log sistem milik app sendiri (proses lepas, UID sama) yang menunjukkan punca: ranap native, sherpa, memori */
    private static String ownLogcat() {
        StringBuilder o = new StringBuilder();
        Process pr = null;
        try {
            pr = Runtime.getRuntime().exec(new String[]{"logcat", "-d", "-v", "brief", "-t", "3000"});
            try (BufferedReader r = new BufferedReader(new InputStreamReader(pr.getInputStream()))) {
                String line; long t0 = System.currentTimeMillis();
                while ((line = r.readLine()) != null && System.currentTimeMillis() - t0 < 3000) {
                    if (line.contains("Fatal signal") || line.contains("Abort message") || line.contains("FATAL EXCEPTION")
                            || line.contains("sherpa") || line.contains("Caused by") || line.contains("OutOfMemory")
                            || line.contains("MatLex") || line.contains("lowmem") || line.contains("#0") && line.contains("pc ")) {
                        if (o.length() < 2500) o.append(line.trim()).append(" ¶ ");
                    }
                }
            }
        } catch (Throwable ignored) {
        } finally { if (pr != null) try { pr.destroy(); } catch (Throwable ignored) {} }
        return o.toString();
    }
}
