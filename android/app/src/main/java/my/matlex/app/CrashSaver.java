package my.matlex.app;

import android.content.Context;

import java.io.PrintWriter;
import java.io.StringWriter;

/** Simpan ringkasan ralat Java yang menutup app (lastCrash), kemudian serah kepada pengendali asal Android. */
final class CrashSaver implements Thread.UncaughtExceptionHandler {
    private final Context ctx;
    private final Thread.UncaughtExceptionHandler prev;

    CrashSaver(Context ctx, Thread.UncaughtExceptionHandler prev) { this.ctx = ctx; this.prev = prev; }

    @Override public void uncaughtException(Thread t, Throwable e) {
        try {
            StringWriter sw = new StringWriter();
            e.printStackTrace(new PrintWriter(sw));
            String s = sw.toString().replace('\n', ' ').replace('\t', ' ');
            if (s.length() > 3000) s = s.substring(0, 3000);
            android.content.SharedPreferences sp = ctx.getSharedPreferences("matlex", Context.MODE_PRIVATE);
            String old = sp.getString("lastCrash", "");
            sp.edit().putString("lastCrash", (old.isEmpty() ? "" : old + " | ") + "ranap Java (" + t.getName() + "): " + s + " @ " + new java.util.Date())
                .putBoolean("alive", false).commit();   // sudah direkod: bukan "tutup tanpa amaran"
            /* jangan biar bunyi media phone kekal senyap jika ranap semasa wake word */
            SpeechHelper.restoreVolume(ctx);
        } catch (Throwable ignored) {}
        if (prev != null) prev.uncaughtException(t, e);
    }
}
