package my.matlex.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Selepas phone dihidupkan semula: jadual semula alarm. (Jika MatLex dijadikan skrin utama, dia akan terbuka sendiri.) */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent intent) {
        Alarms.rescheduleAll(c);
    }
}
