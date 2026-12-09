package my.matlex.app;

import android.app.Application;

/** Pasang perekod ranap seawal mungkin: juga untuk proses yang dimulakan oleh alarm / servis (tanpa Activity). */
public class MatLexApp extends Application {
    @Override public void onCreate() {
        super.onCreate();
        Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
        if (!(prev instanceof CrashSaver)) Thread.setDefaultUncaughtExceptionHandler(new CrashSaver(this, prev));
    }
}
