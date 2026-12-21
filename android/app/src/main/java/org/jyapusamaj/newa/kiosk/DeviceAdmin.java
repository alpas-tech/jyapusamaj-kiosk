package org.jyapusamaj.newa.kiosk;

import android.app.admin.DeviceAdminReceiver;
import android.content.Context;
import android.content.Intent;

/** Component named in {@code adb shell dpm set-device-owner org.jyapusamaj.newa.kiosk/.DeviceAdmin}. */
public final class DeviceAdmin extends DeviceAdminReceiver {
    /** The lock ended although nobody left kiosk mode, for example because the app died: bring the kiosk back. */
    @Override public void onLockTaskModeExiting(Context context, Intent intent) {
        App app = App.get();
        if (!app.config().setupComplete || !app.kioskOn()) return;
        app.log.add("WARN", "kiosk", "lock ended unexpectedly: starting the kiosk again");
        try {
            context.startActivity(new Intent(context, KioskActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (RuntimeException e) {
            app.log.add("ERROR", "kiosk", "start refused: " + e.getMessage());
        }
    }
}
