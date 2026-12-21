package org.jyapusamaj.newa.kiosk;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Brings the kiosk back after a restart of the device or an update of the app. */
public final class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        App app = App.get();
        app.log.add("INFO", "boot", String.valueOf(intent.getAction()));
        if (!app.config().setupComplete || !app.kioskOn()) return;
        app.policy.apply();
        try {
            context.startActivity(new Intent(context, KioskActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (RuntimeException e) {
            // Android 10+ may refuse this unless the app is device owner or the Home app; then the system starts Home itself.
            app.log.add("WARN", "boot", "start refused: " + e.getMessage());
        }
    }
}
