package org.jyapusamaj.newa.kiosk;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Point;
import android.os.Bundle;
import android.view.Gravity;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import org.jyapusamaj.newa.kiosk.core.KioskConfig;

/** First-start wizard. After it has been completed it opens only inside a valid admin session. */
public final class SetupActivity extends BaseActivity {
    private static final int[] TITLES = {
        R.string.setup_welcome, R.string.setup_place, R.string.setup_display, R.string.setup_language, R.string.setup_visitor,
        R.string.setup_accessibility, R.string.setup_pin, R.string.setup_content, R.string.setup_kiosk,
    };
    private static final int PIN_STEP = 6;
    private static final int CONTENT_STEP = 7;

    private int step;
    private boolean pinDone;
    private boolean rerun;
    private boolean child;
    private LinearLayout page;
    private ContentPanel content;
    private Button next;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        rerun = app.config().setupComplete;
        if (rerun && !app.session.valid()) {
            finish();
            return;
        }
        if (!rerun) app.saveConfig(app.config()); // from now on a settings file exists, see App.loadConfig
        app.policy.grantUsbRead();
        if (saved != null) {
            step = saved.getInt("step");
            pinDone = saved.getBoolean("pin");
        }
        draw();
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        out.putInt("step", step);
        out.putBoolean("pin", pinDone);
    }

    @Override protected void onResume() {
        super.onResume();
        child = false;
        if (rerun && !app.session.valid()) finish();
        else if (step == CONTENT_STEP && page != null) draw(); // coming back from the permission screen
    }

    @Override protected void onStop() {
        super.onStop();
        if (rerun && !child && !isChangingConfigurations()) {
            app.session.end();
            finish();
        }
    }

    @Override public boolean dispatchTouchEvent(android.view.MotionEvent e) {
        if (rerun && !app.session.valid()) {
            finish();
            return true;
        }
        app.session.touch();
        return super.dispatchTouchEvent(e);
    }

    @Override protected void onDestroy() {
        super.onDestroy();
        if (content != null) content.close();
    }

    private void draw() {
        if (content != null) content.close();
        content = null;
        LinearLayout all = ui.column();
        all.setBackgroundColor(Ui.BLACK);
        all.setPadding(ui.dp(48), ui.dp(28), ui.dp(48), ui.dp(24));

        TextView count = ui.text(ui.s(R.string.setup_step, step + 1, TITLES.length), 17, Ui.GOLD, 600, false);
        all.addView(count);
        all.addView(ui.title(ui.s(TITLES[step])));

        ScrollView scroll = new ScrollView(this);
        page = ui.column();
        page.setPadding(0, 0, ui.dp(8), ui.dp(16));
        scroll.addView(page);
        all.addView(scroll, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));

        LinearLayout nav = ui.row();
        nav.setGravity(Gravity.END | Gravity.CENTER_VERTICAL);
        if (step > 0) nav.addView(ui.button(ui.s(R.string.back), Ui.Style.SECONDARY, () -> go(-1)));
        boolean last = step == TITLES.length - 1;
        next = ui.button(ui.s(last ? R.string.finish : R.string.next), Ui.Style.PRIMARY, last ? this::finishSetup : () -> go(1));
        nav.addView(next, ui.lp(-2, -2, 0, 14, 0, 0, 0));
        ui.add(all, nav, 16);
        // On a wide panel the controls stay near their labels.
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(Ui.BLACK);
        int width = Math.min(getResources().getDisplayMetrics().widthPixels, ui.dp(1320));
        frame.addView(all, new FrameLayout.LayoutParams(width, -1, Gravity.CENTER_HORIZONTAL));
        setContentView(frame);

        Forms f = new Forms(ui, app, this::applyDisplay);
        switch (step) {
            case 0: welcome(); break;
            case 1: f.device(page); break;
            case 2: detected(); f.display(page); break;
            case 3: f.language(page); f.sound(page); break;
            case 4: f.visitor(page); f.attract(page); break;
            case 5: f.accessibility(page); break;
            case PIN_STEP: pin(); break;
            case CONTENT_STEP: content = new ContentPanel(this, ui, page, this::draw); break;
            default: kiosk();
        }
    }

    private void go(int by) {
        step = Math.max(0, Math.min(TITLES.length - 1, step + by));
        draw();
    }

    private void welcome() {
        LinearLayout c = ui.card(page, "NEWA — The Living Heritage");
        ui.add(c, ui.body(ui.s(R.string.welcome_body)), 10);
        ui.choice(c, ui.s(R.string.staff_language), ui.s(R.string.staff_language_hint),
                new String[] {ui.s(R.string.lang_en), ui.s(R.string.lang_ne)}, app.config().adminLang.equals("ne") ? 1 : 0, i -> {
                    KioskConfig k = app.config();
                    k.adminLang = i == 1 ? "ne" : "en";
                    app.saveConfig(k);
                    recreate();
                });
    }

    private void detected() {
        LinearLayout c = ui.card(page, ui.s(R.string.detected));
        DeviceInfo.display(this, ui, c);
        Point p = DeviceInfo.size(this);
        boolean ok = Math.max(p.x, p.y) == 1920 && Math.min(p.x, p.y) == 1080;
        ui.status(c, ok, ui.s(ok ? R.string.resolution_ok : R.string.resolution_other));
    }

    private void pin() {
        LinearLayout c = ui.card(page, ui.s(R.string.admin_pin));
        ui.add(c, ui.body(ui.s(R.string.pin_explain)), 10);
        if (rerun) {
            ui.status(c, true, ui.s(R.string.pin_kept));
            return;
        }
        ui.status(c, pinDone, ui.s(pinDone ? R.string.pin_is_set : R.string.pin_not_set));
        LinearLayout r = ui.row();
        r.addView(ui.button(ui.s(pinDone ? R.string.pin_replace : R.string.pin_create), Ui.Style.SECONDARY, () -> {
            child = true;
            startActivityForResult(PinActivity.create(this), 1);
        }));
        ui.add(c, r, 16);
        next.setEnabled(pinDone);
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        if (request == 1 && result == Activity.RESULT_OK) {
            pinDone = true;
            draw();
        }
    }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        draw();
    }

    private void kiosk() {
        LinearLayout c = ui.card(page, ui.s(R.string.kiosk_mode));
        boolean owner = app.policy.isOwner();
        ui.status(c, owner, ui.s(owner ? R.string.owner_yes : R.string.owner_no));
        ui.add(c, ui.body(ui.s(owner ? R.string.owner_yes_body : R.string.owner_no_body)), 12);
        if (!owner) {
            ui.add(c, ui.text("adb shell dpm set-device-owner " + app.getPackageName() + "/.DeviceAdmin", 18, Ui.GOLD, 600, false), 12);
            LinearLayout r = ui.row();
            r.addView(ui.button(ui.s(R.string.check_again), Ui.Style.SECONDARY, this::draw));
            ui.add(c, r, 14);
        }
        if (app.store.activeId() == null) ui.status(c, false, ui.s(R.string.content_none));
        if (WebHost.webViewTooOld()) ui.status(c, false, ui.s(R.string.webview_old, String.valueOf(WebHost.webViewVersion()), WebHost.MIN_WEBVIEW));
    }

    private void finishSetup() {
        if (!rerun && !pinDone) return;
        KioskConfig c = app.config();
        c.setupComplete = true;
        app.saveConfig(c);
        app.setKioskOn(true, false);
        app.policy.apply();
        app.session.end();
        app.log.add("INFO", "setup", "completed; device owner " + app.policy.isOwner());
        finish(); // KioskActivity is below this screen and locks the device when it resumes
    }
}
