package org.jyapusamaj.newa.kiosk;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** adb shell am broadcast -n org.jyapusamaj.newa.kiosk/.DebugReceiver --es do crash */
public final class DebugReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        if ("crash".equals(i.getStringExtra("do"))) App.get().main.post(() -> {
            throw new IllegalStateException("test crash");
        });
    }
}
