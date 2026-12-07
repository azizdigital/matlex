package my.matlex.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.util.Log;

/**
 * Servis latar depan semasa rakaman mesyuarat. Tanpanya Android memberi audio senyap (sifar)
 * kepada mic bila skrin dipadam atau app lain dibuka, dan rakaman nampak "lengkap" tetapi kosong.
 */
public class MeetingService extends Service {
    static final String CHANNEL = "matlex_meeting";
    static volatile boolean running = false;

    static void start(Context c) {
        try {
            Intent i = new Intent(c, MeetingService.class);
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
        } catch (Exception e) { Log.w("MatLexMeet", "mula servis: " + e); }
    }
    static void stop(Context c) {
        try { c.stopService(new Intent(c, MeetingService.class)); } catch (Exception ignored) {}
        running = false;
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null && nm.getNotificationChannel(CHANNEL) == null)
            nm.createNotificationChannel(new NotificationChannel(CHANNEL, "Rakaman mesyuarat MatLex", NotificationManager.IMPORTANCE_LOW));
        PendingIntent pi = PendingIntent.getActivity(this, 7, new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(this, CHANNEL)
                .setSmallIcon(android.R.drawable.ic_btn_speak_now)
                .setContentTitle("MatLex sedang merakam mesyuarat")
                .setContentText("Ketik untuk buka MatLex")
                .setOngoing(true)
                .setContentIntent(pi)
                .build();
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(42, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
            else startForeground(42, n);
            running = true;
        } catch (Exception e) {   // contoh: dimulakan dari latar (Android 14 tolak jenis microphone)
            Log.w("MatLexMeet", "startForeground: " + e);
            running = false; stopSelf();
        }
        return START_NOT_STICKY;
    }
    @Override public void onDestroy() { running = false; super.onDestroy(); }
    @Override public IBinder onBind(Intent intent) { return null; }
}
