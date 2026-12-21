package org.jyapusamaj.newa.kiosk;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.Intent;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.io.IOException;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.List;
import org.json.JSONObject;
import org.jyapusamaj.newa.kiosk.core.ContentException;
import org.jyapusamaj.newa.kiosk.core.ContentStore;
import org.jyapusamaj.newa.kiosk.core.KioskConfig;

/** Staff dashboard. It exists only while the admin session is valid; leaving it ends the session. */
public final class AdminActivity extends BaseActivity {
    private static final int[] SECTIONS = {
        R.string.nav_overview, R.string.nav_display, R.string.nav_language, R.string.nav_visitor, R.string.nav_schedule,
        R.string.nav_content, R.string.nav_coverage, R.string.nav_diagnostics, R.string.nav_system,
    };

    private enum Sensitive { NONE, EXIT, CHANGE_PIN, DECOMMISSION, ADB }

    private int section;
    private boolean child;
    private Sensitive waiting = Sensitive.NONE;
    private LinearLayout page;
    private LinearLayout nav;
    private ScrollView scroll;
    private ContentPanel content;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        if (!app.session.valid()) {
            finish();
            return;
        }
        if (saved != null) section = saved.getInt("section");
        LinearLayout all = ui.row();
        all.setGravity(Gravity.TOP);
        all.setBackgroundColor(Ui.BLACK);

        ScrollView left = new ScrollView(this);
        left.setBackgroundColor(Ui.WOOD);
        nav = ui.column();
        nav.setPadding(ui.dp(18), ui.dp(22), ui.dp(18), ui.dp(22));
        left.addView(nav);
        all.addView(left, new LinearLayout.LayoutParams(ui.dp(300), ViewGroup.LayoutParams.MATCH_PARENT));

        scroll = new ScrollView(this);
        page = ui.column();
        page.setPadding(ui.dp(40), ui.dp(26), ui.dp(40), ui.dp(40));
        scroll.addView(page);
        all.addView(scroll, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1));
        setContentView(all);
        show(section);
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        out.putInt("section", section);
    }

    // ---- session --------------------------------------------------------------------------------------------------

    @Override protected void onResume() {
        super.onResume();
        child = false;
        if (!app.session.valid()) {
            finish();
            return;
        }
        app.main.removeCallbacks(guard);
        app.main.post(guard);
    }

    @Override protected void onStop() {
        super.onStop();
        app.main.removeCallbacks(guard);
        if (!child && !isChangingConfigurations()) {
            app.session.end();
            finish();
        }
    }

    @Override protected void onDestroy() {
        super.onDestroy();
        if (content != null) content.close();
    }

    private final Runnable guard = this::guard;

    private void guard() {
        if (isFinishing()) return;
        if (app.session.valid()) {
            app.main.postDelayed(guard, 1000);
        } else {
            app.log.add("INFO", "admin", "session expired");
            finish();
        }
    }

    @Override public boolean dispatchTouchEvent(MotionEvent e) {
        if (!app.session.valid()) {
            finish();
            return true;
        }
        app.session.touch();
        return super.dispatchTouchEvent(e);
    }

    /** Asks for the PIN again and then does {@code what} exactly once. */
    private void withPin(Sensitive what) {
        waiting = what;
        child = true;
        startActivityForResult(PinActivity.reauth(this), 1);
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        Sensitive what = waiting;
        waiting = Sensitive.NONE;
        if (request != 1 || result != Activity.RESULT_OK) return;
        if (what == Sensitive.CHANGE_PIN) { // PinActivity itself uses up the fresh PIN
            // onResume runs after this method and clears "child", so start the next screen afterwards.
            app.main.post(() -> {
                child = true;
                startActivity(PinActivity.create(this));
            });
            return;
        }
        if (!app.session.consumeFreshPin()) return;
        switch (what) {
            case EXIT: exitKiosk(false); break;
            case DECOMMISSION: exitKiosk(true); break;
            case ADB:
                app.policy.setAdbBlocked(!app.policy.adbBlocked());
                show(section);
                break;
            default:
        }
    }

    // ---- layout ---------------------------------------------------------------------------------------------------

    private void show(int s) {
        section = s;
        if (content != null) content.close();
        content = null;
        nav.removeAllViews();
        nav.addView(ui.text("NEWA", 30, Ui.GOLD, 700, true));
        nav.addView(ui.note(ui.s(R.string.staff_area)));
        for (int i = 0; i < SECTIONS.length; i++) {
            int k = i;
            Button b = ui.button(ui.s(SECTIONS[i]), i == s ? Ui.Style.PRIMARY : Ui.Style.SECONDARY, () -> show(k));
            b.setGravity(Gravity.START | Gravity.CENTER_VERTICAL);
            b.setSelected(i == s);
            ui.add(nav, b, 10);
        }
        ui.add(nav, ui.button(ui.s(R.string.close_admin), Ui.Style.DANGER, () -> {
            app.session.end();
            finish();
        }), 26);

        page.removeAllViews();
        scroll.scrollTo(0, 0);
        page.addView(ui.title(ui.s(SECTIONS[s])));
        Forms f = new Forms(ui, app, this::applyDisplay);
        switch (s) {
            case 0: overview(f); break;
            case 1: screen(f); break;
            case 2: f.language(page); f.accessibility(page); staffLanguage(); break;
            case 3: f.visitor(page); f.attract(page); break;
            case 4: f.schedule(page); clock(); break;
            case 5: contentSection(); break;
            case 6: coverage(); break;
            case 7: diagnostics(); break;
            default: system();
        }
    }

    private void overview(Forms f) {
        LinearLayout c = ui.card(page, ui.s(R.string.state));
        kioskState(c);
        String v = ContentStore.versionOf(app.store.activeId());
        ui.status(c, v != null, v != null ? ui.s(R.string.content_active, v) : ui.s(R.string.content_none));
        if (WebHost.webViewTooOld()) ui.status(c, false, ui.s(R.string.webview_old, String.valueOf(WebHost.webViewVersion()), WebHost.MIN_WEBVIEW));
        if (!KioskActivity.clockPlausible(Calendar.getInstance())) ui.status(c, false, ui.s(R.string.clock_wrong));
        ui.info(c, ui.s(R.string.page_health), app.lastBeat());
        f.device(page);
        DeviceInfo.device(app, ui, ui.card(page, ui.s(R.string.group_device_info)));
    }

    private void kioskState(LinearLayout c) {
        if (!app.kioskOn()) {
            ui.status(c, false, ui.s(R.string.state_off));
            return;
        }
        int t = app.policy.lockTaskState();
        if (t == ActivityManager.LOCK_TASK_MODE_LOCKED) {
            ui.status(c, true, ui.s(R.string.state_locked));
        } else {
            ui.status(c, false, ui.s(t == ActivityManager.LOCK_TASK_MODE_PINNED ? R.string.state_pinned : R.string.state_unlocked));
        }
        if (!app.policy.isOwner()) c.addView(ui.note(ui.s(R.string.owner_no_body)), ui.lp(-1, -2, 0, 0, 10, 0, 0));
    }

    private void screen(Forms f) {
        DeviceInfo.display(this, ui, ui.card(page, ui.s(R.string.detected)));
        f.display(page);
        f.sound(page);
        f.quality(page);
    }

    private void staffLanguage() {
        LinearLayout c = ui.card(page, ui.s(R.string.staff_language));
        ui.choice(c, ui.s(R.string.staff_language), ui.s(R.string.staff_language_hint),
                new String[] {ui.s(R.string.lang_en), ui.s(R.string.lang_ne)}, app.config().adminLang.equals("ne") ? 1 : 0, i -> {
                    KioskConfig k = app.config();
                    k.adminLang = i == 1 ? "ne" : "en";
                    app.saveConfig(k);
                    recreate();
                });
    }

    private void clock() {
        LinearLayout c = ui.card(page, ui.s(R.string.clock));
        TextView now = ui.text("", 24, Ui.IVORY, 600, false);
        Runnable refresh = () -> now.setText(new SimpleDateFormat("EEE, d MMM yyyy  HH:mm  zzz", getResources().getConfiguration().getLocales().get(0)).format(new Date()));
        refresh.run();
        ui.add(c, now, 10);
        c.addView(ui.note(ui.s(app.policy.canSetClock() ? R.string.clock_hint : R.string.clock_needs_owner)));
        if (!app.policy.canSetClock()) return;
        int[][] steps = {{Calendar.YEAR, R.string.year}, {Calendar.MONTH, R.string.month}, {Calendar.DAY_OF_MONTH, R.string.day},
            {Calendar.HOUR_OF_DAY, R.string.hour}, {Calendar.MINUTE, R.string.minute}};
        LinearLayout r = ui.row();
        r.setGravity(Gravity.TOP); // centred rows push children with a top margin out at the bottom
        for (int[] s : steps) {
            LinearLayout col = ui.column();
            col.setGravity(Gravity.CENTER_HORIZONTAL);
            col.addView(ui.note(ui.s(s[1])));
            LinearLayout pm = ui.row();
            pm.setGravity(Gravity.TOP);
            for (int d : new int[] {-1, 1}) {
                Button b = ui.button(d < 0 ? "−" : "+", Ui.Style.SECONDARY, () -> {
                    Calendar t = Calendar.getInstance();
                    t.add(s[0], d);
                    app.policy.setClock(t.getTimeInMillis());
                    refresh.run();
                });
                b.setPadding(ui.dp(8), 0, ui.dp(8), 0);
                b.setContentDescription(ui.s(s[1]) + (d < 0 ? " −" : " +"));
                pm.addView(b, ui.lp(ui.dp(66), -2, 0, 4, 4, 4, 0));
            }
            col.addView(pm);
            if (s[0] == Calendar.HOUR_OF_DAY) { // date and time on separate lines, for portrait screens
                c.addView(r);
                r = ui.row();
                r.setGravity(Gravity.TOP);
            }
            r.addView(col, ui.lp(-2, -2, 0, 0, 12, 14, 0));
        }
        c.addView(r);
        LinearLayout z = ui.row();
        z.addView(ui.button(ui.s(R.string.nepal_time), Ui.Style.SECONDARY, () -> {
            app.policy.setNepalTime();
            app.main.postDelayed(refresh, 300);
        }));
        ui.add(c, z, 16);
    }

    private void contentSection() {
        LinearLayout card = ui.card(page, ui.s(R.string.maintenance));
        LinearLayout r = ui.row();
        boolean idle = !app.tasks.running();
        Button verify = ui.button(ui.s(R.string.verify), Ui.Style.SECONDARY, () -> {
            app.tasks.startVerify();
            show(5);
        });
        verify.setEnabled(idle && app.store.activeId() != null);
        Button back = ui.button(ui.s(R.string.rollback), Ui.Style.SECONDARY, () -> ui.confirm(this, R.string.rollback,
                ui.s(R.string.rollback_body, ContentStore.versionOf(app.store.previousId())), R.string.rollback, false, this::rollback));
        back.setEnabled(idle && app.store.previousId() != null);
        Button free = ui.button(ui.s(R.string.free_unused), Ui.Style.SECONDARY, this::freeUnused);
        free.setEnabled(idle);
        r.addView(verify);
        r.addView(back, ui.lp(-2, -2, 0, 14, 0, 0, 0));
        r.addView(free, ui.lp(-2, -2, 0, 14, 0, 0, 0));
        ui.add(card, r, 12);
        ui.toggle(card, ui.s(R.string.basic_mode), ui.s(R.string.basic_mode_hint), app.config().basicMode, v -> {
            KioskConfig k = app.config();
            k.basicMode = v;
            app.saveConfig(k);
        });
        content = new ContentPanel(this, ui, page, () -> show(5));
        // installed state first, maintenance after it
        page.removeView(card);
        page.addView(card);
    }

    private void rollback() {
        try {
            app.store.rollbackManually();
            app.tasks.contentChanged();
            app.log.add("INFO", "content", "rolled back to " + app.store.activeId());
            show(5);
        } catch (ContentException e) {
            ui.confirm(this, R.string.rollback, ui.s(ContentPanel.message(e.code)), R.string.ok, false, () -> {});
        } catch (IOException e) {
            app.log.add("ERROR", "content", "rollback: " + e);
        }
    }

    private void freeUnused() {
        app.worker.execute(() -> {
            try {
                long n = app.store.freeUnused();
                app.log.add("INFO", "content", "freed " + n + " bytes");
            } catch (IOException e) {
                app.log.add("WARN", "content", "free space: " + e.getMessage());
            }
            app.main.post(() -> {
                if (!isDestroyed() && section == 5) show(5);
            });
        });
    }

    private void coverage() {
        LinearLayout wait = ui.card(page, null);
        wait.addView(ui.note(ui.s(R.string.searching)));
        app.worker.execute(() -> {
            ContentStore.Loaded l = app.store.load(app.store.activeId());
            app.main.post(() -> {
                if (isDestroyed() || section != 6) return;
                page.removeView(wait);
                if (l == null) ui.status(page, false, ui.s(R.string.content_none));
                else drawCoverage(l);
            });
        });
    }

    private void drawCoverage(ContentStore.Loaded l) {
        JSONObject cov = l.manifest.coverage;
        JSONObject lib = cov.optJSONObject("library");
        LinearLayout c = ui.card(page, ui.s(R.string.library));
        ui.info(c, ui.s(R.string.version), l.manifest.version + " · " + l.manifest.created);
        ui.info(c, ui.s(R.string.files), l.manifest.entries().size() + " · " + ContentPanel.size(l.manifest.totalBytes));
        if (lib != null) {
            Object[][] n = {{R.string.lib_films, "films"}, {R.string.lib_videos, "videos"}, {R.string.lib_photos, "photos"},
                {R.string.lib_narration, "narration"}, {R.string.lib_recordings, "recordings"}, {R.string.lib_subtitles, "subtitles"}};
            for (Object[] x : n) ui.info(c, ui.s((Integer) x[0]), String.valueOf(lib.optInt((String) x[1])));
        }
        JSONObject res = cov.optJSONObject("research");
        if (res != null) {
            LinearLayout d = ui.card(page, ui.s(R.string.research));
            int all = cov.optInt("researchTotal", res.optInt("topics"));
            ui.info(d, ui.s(R.string.topics), res.optInt("topics") + " / " + all);
            ui.info(d, ui.s(R.string.sources), String.valueOf(res.optInt("sources")));
            ui.info(d, ui.s(R.string.stories), String.valueOf(res.optInt("stories")));
        }
        languages(R.string.translation, cov.optJSONObject("translation"));
        languages(R.string.narration, cov.optJSONObject("narration"));
        String notice = cov.optString("reviewNotice");
        if (!notice.isEmpty()) ui.add(page, ui.note(notice), 18);
    }

    private void languages(int title, JSONObject o) {
        if (o == null) return;
        LinearLayout c = ui.card(page, ui.s(title));
        int all = Math.max(1, o.optInt("topics"));
        int[] names = {R.string.lang_new, R.string.lang_ne, R.string.lang_en};
        String[] keys = {"new", "ne", "en"};
        for (int i = 0; i < 3; i++) {
            int n = o.optInt(keys[i]);
            int draft = o.optInt(keys[i] + "Draft");
            ui.info(c, ui.s(names[i]), n + " / " + all + " (" + n * 100 / all + "%)" + (draft > 0 ? " · " + ui.s(R.string.drafts, draft) : ""));
        }
    }

    private void diagnostics() {
        LinearLayout c = ui.card(page, ui.s(R.string.diagnostics));
        kioskState(c);
        ui.info(c, ui.s(R.string.page_health), app.lastBeat());
        DeviceInfo.device(app, ui, c);
        DeviceInfo.display(this, ui, c);
        LinearLayout l = ui.card(page, ui.s(R.string.log));
        LinearLayout r = ui.row();
        r.addView(ui.button(ui.s(R.string.refresh), Ui.Style.SECONDARY, () -> show(7)));
        r.addView(ui.button(ui.s(R.string.clear_log), Ui.Style.SECONDARY, () -> {
            app.log.clear();
            show(7);
        }), ui.lp(-2, -2, 0, 14, 0, 0, 0));
        ui.add(l, r, 10);
        List<String> lines = app.log.tail(120);
        for (String s : lines) {
            boolean bad = s.contains(" ERROR ");
            TextView v = ui.text(s, 14, bad ? 0xFFF0B79A : Ui.MUTED, 400, false);
            v.setMaxLines(8);
            ui.add(l, v, 6);
        }
    }

    private void system() {
        LinearLayout c = ui.card(page, ui.s(R.string.kiosk_mode));
        kioskState(c);
        LinearLayout r = ui.row();
        if (app.kioskOn()) {
            r.addView(ui.button(ui.s(R.string.exit_kiosk), Ui.Style.DANGER,
                    () -> ui.confirm(this, R.string.exit_kiosk, ui.s(R.string.exit_body), R.string.go_on, true, () -> withPin(Sensitive.EXIT))));
        } else {
            r.addView(ui.button(ui.s(R.string.enter_kiosk), Ui.Style.PRIMARY, () -> {
                app.setKioskOn(true, false);
                app.policy.apply();
                app.session.end();
                finish();
            }));
        }
        ui.add(c, r, 16);

        LinearLayout p = ui.card(page, ui.s(R.string.admin_pin));
        LinearLayout pr = ui.row();
        pr.addView(ui.button(ui.s(R.string.pin_change), Ui.Style.SECONDARY, () -> withPin(Sensitive.CHANGE_PIN)));
        ui.add(p, pr, 12);

        LinearLayout a = ui.card(page, ui.s(R.string.app));
        LinearLayout ar = ui.row();
        ar.addView(ui.button(ui.s(R.string.restart_app), Ui.Style.SECONDARY, () -> ui.confirm(this, R.string.restart_app,
                ui.s(R.string.restart_body), R.string.restart_app, false, () -> app.restartApp("requested by staff"))));
        ar.addView(ui.button(ui.s(R.string.run_setup), Ui.Style.SECONDARY, () -> {
            child = true;
            startActivity(new Intent(this, SetupActivity.class));
        }), ui.lp(-2, -2, 0, 14, 0, 0, 0));
        ui.add(a, ar, 12);

        if (app.policy.isOwner()) {
            LinearLayout o = ui.card(page, ui.s(R.string.owner));
            boolean blocked = app.policy.adbBlocked();
            ui.setting(o, ui.s(R.string.usb_debugging), ui.s(blocked ? R.string.adb_blocked : R.string.adb_allowed),
                    ui.button(ui.s(blocked ? R.string.allow : R.string.block), Ui.Style.SECONDARY,
                            () -> ui.confirm(this, R.string.usb_debugging, ui.s(blocked ? R.string.adb_allow_body : R.string.adb_block_body),
                                    R.string.go_on, !blocked, () -> withPin(Sensitive.ADB))));
            ui.setting(o, ui.s(R.string.decommission), ui.s(R.string.decommission_hint),
                    ui.button(ui.s(R.string.decommission_button), Ui.Style.DANGER, () -> ui.confirm(this, R.string.decommission,
                            ui.s(R.string.decommission_body), R.string.go_on, true, () -> withPin(Sensitive.DECOMMISSION))));
        }
    }

    private void exitKiosk(boolean forGood) {
        app.setKioskOn(false, forGood);
        try {
            if (app.policy.lockTaskState() != ActivityManager.LOCK_TASK_MODE_NONE) stopLockTask();
        } catch (IllegalStateException | SecurityException e) {
            app.log.add("WARN", "kiosk", "stopLockTask: " + e.getMessage());
        }
        if (forGood) app.policy.decommission();
        else app.policy.release();
        app.session.end();
        // Releasing the lock takes a moment; starting Settings at once would be refused.
        app.main.postDelayed(() -> {
            try {
                app.startActivity(new Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            } catch (RuntimeException e) {
                app.log.add("WARN", "kiosk", "cannot open Settings: " + e.getMessage());
            }
        }, 500);
        finish();
    }
}
