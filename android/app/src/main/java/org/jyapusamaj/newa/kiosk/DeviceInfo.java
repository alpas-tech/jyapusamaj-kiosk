package org.jyapusamaj.newa.kiosk;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.Context;
import android.graphics.Point;
import android.os.Build;
import android.os.SystemClock;
import android.util.DisplayMetrics;
import android.view.Display;
import android.widget.LinearLayout;
import java.util.Locale;

@SuppressWarnings("deprecation") // getDefaultDisplay works on every supported version
final class DeviceInfo {
    private DeviceInfo() {}

    static Point size(Activity a) {
        Point p = new Point();
        a.getWindowManager().getDefaultDisplay().getRealSize(p);
        return p;
    }

    static void display(Activity a, Ui ui, LinearLayout to) {
        Display d = a.getWindowManager().getDefaultDisplay();
        DisplayMetrics m = new DisplayMetrics();
        d.getRealMetrics(m);
        ui.info(to, ui.s(R.string.resolution), m.widthPixels + " × " + m.heightPixels);
        ui.info(to, ui.s(R.string.density), String.format(Locale.ROOT, "%d dpi (%.0f × %.0f CSS px)", m.densityDpi,
                m.widthPixels / m.density, m.heightPixels / m.density));
        ui.info(to, ui.s(R.string.refresh_rate), String.format(Locale.ROOT, "%.0f Hz", d.getRefreshRate()));
    }

    static void device(App app, Ui ui, LinearLayout to) {
        ui.info(to, ui.s(R.string.model), Build.MANUFACTURER + " " + Build.MODEL + " (" + Build.HARDWARE + ")");
        ui.info(to, ui.s(R.string.android_version), Build.VERSION.RELEASE + " · API " + Build.VERSION.SDK_INT);
        ui.info(to, ui.s(R.string.app_version), BuildConfig.VERSION_NAME + " (" + BuildConfig.VERSION_CODE + ") " + BuildConfig.BUILD_TYPE);
        ui.info(to, "WebView", String.valueOf(WebHost.webViewVersion()));
        ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
        ((ActivityManager) app.getSystemService(Context.ACTIVITY_SERVICE)).getMemoryInfo(mi);
        ui.info(to, ui.s(R.string.memory), ContentPanel.size(mi.availMem) + " / " + ContentPanel.size(mi.totalMem));
        ui.info(to, ui.s(R.string.storage), ContentPanel.size(app.getFilesDir().getUsableSpace()) + " / " + ContentPanel.size(app.getFilesDir().getTotalSpace()));
        long up = SystemClock.elapsedRealtime() / 60_000;
        ui.info(to, ui.s(R.string.uptime), String.format(Locale.ROOT, "%d h %02d min", up / 60, up % 60));
    }
}
