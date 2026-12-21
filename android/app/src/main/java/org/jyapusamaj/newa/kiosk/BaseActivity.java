package org.jyapusamaj.newa.kiosk;

import android.app.Activity;
import android.content.Context;
import android.content.pm.ActivityInfo;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import org.jyapusamaj.newa.kiosk.core.KioskConfig;

/** Immersive full screen, screen always on, orientation from the settings, system keys swallowed. */
@SuppressWarnings("deprecation") // the old full-screen flags are what Android 8-10 understand
abstract class BaseActivity extends Activity {
    protected App app;
    protected Ui ui;

    /** Language of the native screens. */
    protected String lang() {
        return App.get().config().adminLang;
    }

    @Override protected void attachBaseContext(Context base) {
        super.attachBaseContext(Ui.localized(base, lang()));
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        app = App.get();
        ui = new Ui(this);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_FULLSCREEN);
        if (Build.VERSION.SDK_INT >= 28)
            getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        applyDisplay(app.config());
    }

    protected void applyDisplay(KioskConfig c) {
        int o;
        switch (c.orientation) {
            case "portrait": o = ActivityInfo.SCREEN_ORIENTATION_PORTRAIT; break;
            case "reverse-portrait": o = ActivityInfo.SCREEN_ORIENTATION_REVERSE_PORTRAIT; break;
            case "reverse-landscape": o = ActivityInfo.SCREEN_ORIENTATION_REVERSE_LANDSCAPE; break;
            default: o = ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE;
        }
        if (getRequestedOrientation() != o) setRequestedOrientation(o);
        setBrightness(c.brightness < 0 ? WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE : c.brightness / 100f);
    }

    protected void setBrightness(float b) {
        WindowManager.LayoutParams p = getWindow().getAttributes();
        if (p.screenBrightness == b) return;
        p.screenBrightness = b;
        getWindow().setAttributes(p);
    }

    static void immersive(Window w) {
        View d = w.getDecorView();
        d.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = d.getWindowInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        }
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) immersive(getWindow());
    }

    @Override protected void onResume() {
        super.onResume();
        immersive(getWindow());
    }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        switch (e.getKeyCode()) {
            case KeyEvent.KEYCODE_VOLUME_UP:
            case KeyEvent.KEYCODE_VOLUME_DOWN:
            case KeyEvent.KEYCODE_VOLUME_MUTE:
            case KeyEvent.KEYCODE_MUTE:
            case KeyEvent.KEYCODE_MENU:
            case KeyEvent.KEYCODE_SEARCH:
            case KeyEvent.KEYCODE_CAMERA:
            case KeyEvent.KEYCODE_EXPLORER:
            case KeyEvent.KEYCODE_ASSIST:
                return true;
            default:
                return super.dispatchKeyEvent(e);
        }
    }

    @Override public void onBackPressed() {
        // Back never leaves a kiosk screen by itself. Screens with a way back show their own button.
    }

}
