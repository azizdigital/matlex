package my.matlex.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Bila masa alarm/reminder tiba: kalau MatLex di depan, beritahu JS; kalau tidak, notifikasi skrin penuh buka MatLex. */
public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent intent) {
        String id = intent.getStringExtra("id");
        if (id == null) return;
        Alarms.forget(c, id);
        MainActivity a = MainActivity.current;
        if (a != null && MainActivity.inForeground) { a.deliverAlarm(id); return; }

        boolean ring = intent.getBooleanExtra("ring", false);   // alarm/timer: berdering sehingga diketik (bukan satu bunyi)
        Alarms.ensureChannel(c);
        Intent open = new Intent(c, MainActivity.class).putExtra("alarmId", id)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, id.hashCode(), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(c, ring ? Alarms.CHANNEL_RING : Alarms.CHANNEL)
                .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setContentTitle(intent.getStringExtra("title"))
                .setContentText(intent.getStringExtra("body"))
                .setCategory(Notification.CATEGORY_ALARM)
                .setAutoCancel(true)
                .setContentIntent(pi)
                .setFullScreenIntent(pi, true)
                .build();
        if (ring) n.flags |= Notification.FLAG_INSISTENT;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.notify(id.hashCode(), n);
    }
}
