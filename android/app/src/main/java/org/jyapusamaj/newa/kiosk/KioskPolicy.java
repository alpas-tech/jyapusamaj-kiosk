package org.jyapusamaj.newa.kiosk;

import android.Manifest;
import android.app.ActivityManager;
import android.app.admin.DevicePolicyManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.BatteryManager;
import android.os.Build;
import android.os.UserManager;
import android.provider.Settings;

/** Everything that needs device-owner rights. Each call is separate because vendor firmware may lack some of them. */
public final class KioskPolicy {
    private static final String[] RESTRICTIONS = {
        UserManager.DISALLOW_SAFE_BOOT, UserManager.DISALLOW_ADD_USER, UserManager.DISALLOW_USB_FILE_TRANSFER,
        UserManager.DISALLOW_CREATE_WINDOWS, UserManager.DISALLOW_INSTALL_UNKNOWN_SOURCES,
    };

    private final App app;
    private final DevicePolicyManager dpm;
    private final ComponentName admin;

    KioskPolicy(App app) {
        this.app = app;
        dpm = (DevicePolicyManager) app.getSystemService(Context.DEVICE_POLICY_SERVICE);
        admin = new ComponentName(app, DeviceAdmin.class);
    }

    public boolean isOwner() {
        return dpm != null && dpm.isDeviceOwnerApp(app.getPackageName());
    }

    private void quietly(String what, Runnable r) {
        try {
            r.run();
        } catch (RuntimeException | NoSuchMethodError e) {
            app.log.add("WARN", "policy", what + ": " + e);
        }
    }

    /** Safe to call often. */
    public void apply() {
        if (!isOwner()) return;
        String pkg = app.getPackageName();
        quietly("lock task packages", () -> dpm.setLockTaskPackages(admin, new String[] {pkg}));
        if (Build.VERSION.SDK_INT >= 28)
            quietly("lock task features", () -> dpm.setLockTaskFeatures(admin, DevicePolicyManager.LOCK_TASK_FEATURE_NONE));
        quietly("home", () -> {
            IntentFilter f = new IntentFilter(Intent.ACTION_MAIN);
            f.addCategory(Intent.CATEGORY_HOME);
            f.addCategory(Intent.CATEGORY_DEFAULT);
            dpm.addPersistentPreferredActivity(admin, f, new ComponentName(app, KioskActivity.class));
        });
        quietly("keyguard", () -> dpm.setKeyguardDisabled(admin, true));
        quietly("status bar", () -> dpm.setStatusBarDisabled(admin, true));
        for (String r : RESTRICTIONS) quietly(r, () -> dpm.addUserRestriction(admin, r));
        if (Build.VERSION.SDK_INT >= 28)
            quietly("error dialogs", () -> dpm.addUserRestriction(admin, UserManager.DISALLOW_SYSTEM_ERROR_DIALOGS));
        quietly("uninstall", () -> dpm.setUninstallBlocked(admin, pkg, true));
        quietly("stay on", () -> dpm.setGlobalSetting(admin, Settings.Global.STAY_ON_WHILE_PLUGGED_IN,
                String.valueOf(BatteryManager.BATTERY_PLUGGED_AC | BatteryManager.BATTERY_PLUGGED_USB | BatteryManager.BATTERY_PLUGGED_WIRELESS)));
        grantUsbRead();
    }

    /** Android 8 to 12: device owner can grant this itself. From Android 11 "All files access" is needed as well. */
    public void grantUsbRead() {
        if (!isOwner() || Build.VERSION.SDK_INT > 32) return;
        quietly("storage permission", () -> dpm.setPermissionGrantState(admin, app.getPackageName(),
                Manifest.permission.READ_EXTERNAL_STORAGE, DevicePolicyManager.PERMISSION_GRANT_STATE_GRANTED));
        // Android 8 to 10: writing shared storage keeps the content when the app is reinstalled (App.sharedRoot)
        if (Build.VERSION.SDK_INT <= 29) quietly("storage write permission", () -> dpm.setPermissionGrantState(admin, app.getPackageName(),
                Manifest.permission.WRITE_EXTERNAL_STORAGE, DevicePolicyManager.PERMISSION_GRANT_STATE_GRANTED));
    }

    /** Undoes apply(), so that staff get a normal Android device. */
    public void release() {
        if (!isOwner()) return;
        quietly("home", () -> dpm.clearPackagePersistentPreferredActivities(admin, app.getPackageName()));
        quietly("status bar", () -> dpm.setStatusBarDisabled(admin, false));
        quietly("keyguard", () -> dpm.setKeyguardDisabled(admin, false));
        for (String r : RESTRICTIONS) quietly(r, () -> dpm.clearUserRestriction(admin, r));
        if (Build.VERSION.SDK_INT >= 28)
            quietly("error dialogs", () -> dpm.clearUserRestriction(admin, UserManager.DISALLOW_SYSTEM_ERROR_DIALOGS));
        quietly("uninstall", () -> dpm.setUninstallBlocked(admin, app.getPackageName(), false));
        quietly("lock task packages", () -> dpm.setLockTaskPackages(admin, new String[0]));
    }

    /** Gives up device ownership for good. Setting it again needs adb and a device without accounts. */
    @SuppressWarnings("deprecation") // still the only way for an app to give up ownership by itself
    public void decommission() {
        release();
        quietly("device owner", () -> dpm.clearDeviceOwnerApp(app.getPackageName()));
    }

    public int lockTaskState() {
        return ((ActivityManager) app.getSystemService(Context.ACTIVITY_SERVICE)).getLockTaskModeState();
    }

    public boolean canSetClock() {
        return isOwner() && Build.VERSION.SDK_INT >= 28;
    }

    /** The kiosk is offline, so staff set the clock here. */
    public void setClock(long millis) {
        if (Build.VERSION.SDK_INT < 28 || !isOwner()) return;
        manualTime();
        quietly("clock", () -> dpm.setTime(admin, millis));
    }

    public void setNepalTime() {
        if (Build.VERSION.SDK_INT < 28 || !isOwner()) return;
        manualTime();
        quietly("time zone", () -> dpm.setTimeZone(admin, "Asia/Kathmandu"));
    }

    private void manualTime() {
        quietly("auto time", () -> {
            dpm.setGlobalSetting(admin, Settings.Global.AUTO_TIME, "0");
            dpm.setGlobalSetting(admin, Settings.Global.AUTO_TIME_ZONE, "0");
        });
    }

    public boolean adbBlocked() {
        return isOwner() && ((UserManager) app.getSystemService(Context.USER_SERVICE))
                .hasUserRestriction(UserManager.DISALLOW_DEBUGGING_FEATURES);
    }

    public void setAdbBlocked(boolean blocked) {
        if (!isOwner()) return;
        app.log.add("INFO", "policy", "USB debugging " + (blocked ? "blocked" : "allowed"));
        quietly("debugging", () -> {
            if (blocked) dpm.addUserRestriction(admin, UserManager.DISALLOW_DEBUGGING_FEATURES);
            else dpm.clearUserRestriction(admin, UserManager.DISALLOW_DEBUGGING_FEATURES);
        });
    }
}
