package tn.appname.tbd;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Starts the background check again after the phone restarts. */
public class BootReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) {
            DealCheckJobService.schedule(context);
        }
    }
}
