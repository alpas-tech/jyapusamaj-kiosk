package org.jyapusamaj.newa.kiosk;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import java.util.List;
import java.util.Locale;
import org.jyapusamaj.newa.kiosk.core.ContentException;
import org.jyapusamaj.newa.kiosk.core.ContentStore;

/** Shows installed content, finds packages and runs imports. Used by the wizard and the dashboard. */
final class ContentPanel {
    private final Activity activity;
    private final App app;
    private final Ui ui;
    private final Runnable rebuild;
    private final LinearLayout root;
    private TextView phase;
    private ProgressBar bar;
    private boolean closed;

    /** @param rebuild called when the surrounding screen has to be drawn again (content changed) */
    ContentPanel(Activity activity, Ui ui, LinearLayout to, Runnable rebuild) {
        this.activity = activity;
        this.app = App.get();
        this.ui = ui;
        this.rebuild = rebuild;
        root = ui.column();
        ui.add(to, root, 0);
        draw();
    }

    void close() {
        closed = true;
        app.main.removeCallbacks(poll);
    }

    static String size(long b) {
        return b >= 1L << 30 ? String.format(Locale.ROOT, "%.1f GB", b / (double) (1L << 30))
                : String.format(Locale.ROOT, "%.0f MB", b / (double) (1L << 20));
    }

    private void draw() {
        root.removeAllViews();
        LinearLayout now = ui.card(root, ui.s(R.string.content_installed));
        String active = ContentStore.versionOf(app.store.activeId());
        String prev = ContentStore.versionOf(app.store.previousId());
        ui.status(now, active != null, active != null ? ui.s(R.string.content_active, active) : ui.s(R.string.content_none));
        if (active != null && app.store.isPending()) now.addView(ui.note(ui.s(R.string.content_on_trial)));
        if (app.store.failedId() != null)
            ui.status(now, false, ui.s(R.string.content_failed, ContentStore.versionOf(app.store.failedId())));
        ui.info(now, ui.s(R.string.content_previous), prev != null ? prev : "–");
        ui.info(now, ui.s(R.string.free_space), size(app.getFilesDir().getUsableSpace()));

        ContentTasks.Status s = app.tasks.status();
        if (s != null) drawTask(s);
        if (!app.tasks.running()) drawPackages();
        app.main.removeCallbacks(poll);
        if (app.tasks.running()) app.main.postDelayed(poll, 300);
    }

    private void drawTask(ContentTasks.Status s) {
        LinearLayout c = ui.card(root, ui.s(s.kind == ContentTasks.Kind.IMPORT ? R.string.task_import : R.string.task_verify));
        if (s.running) {
            phase = ui.body("");
            ui.add(c, phase, 10);
            bar = ui.progress();
            ui.add(c, bar, 10);
            LinearLayout r = ui.row();
            r.addView(ui.button(ui.s(R.string.stop), Ui.Style.SECONDARY, app.tasks::cancel));
            ui.add(c, r, 14);
            showProgress(s);
        } else if (s.error != null) {
            ui.status(c, false, ui.s(message(s.error)));
            c.addView(ui.note(s.detail));
        } else if (s.kind == ContentTasks.Kind.IMPORT) {
            ui.status(c, true, ui.s(R.string.import_done, s.detail));
        } else if (s.report.ok()) {
            ui.status(c, true, ui.s(R.string.verify_ok, s.report.checked));
        } else {
            ui.status(c, false, ui.s(R.string.verify_bad, s.report.missing.size() + s.report.corrupt.size(), s.report.checked));
            int shown = 0;
            for (List<String> l : List.of(s.report.missing, s.report.corrupt))
                for (String p : l) if (shown++ < 10) c.addView(ui.note(p));
        }
    }

    private void showProgress(ContentTasks.Status s) {
        phase.setText(ui.s(s.phase == ContentStore.Phase.CHECKING ? R.string.phase_checking : R.string.phase_copying, size(s.done), size(s.total)));
        bar.setProgress(s.total == 0 ? 0 : (int) (s.done * 1000 / s.total));
    }

    private final Runnable poll = this::poll;

    private void poll() {
        if (closed) return;
        ContentTasks.Status s = app.tasks.status();
        if (s != null && s.running) {
            showProgress(s);
            app.main.postDelayed(poll, 300);
        } else {
            rebuild.run();
        }
    }

    static int message(ContentException.Code c) {
        switch (c) {
            case BAD_SIGNATURE: return R.string.err_signature;
            case BAD_MANIFEST: return R.string.err_manifest;
            case APP_TOO_OLD: return R.string.err_app_old;
            case MISSING_FILE: return R.string.err_missing;
            case HASH_MISMATCH: return R.string.err_hash;
            case NO_SPACE: return R.string.err_space;
            case CANCELLED: return R.string.err_cancelled;
            case BUSY: return R.string.err_busy;
            case NO_TARGET: return R.string.err_no_target;
            default: return R.string.err_io;
        }
    }

    private void drawPackages() {
        LinearLayout c = ui.card(root, ui.s(R.string.content_install));
        c.addView(ui.note(ui.s(R.string.content_install_hint)));
        if (!app.tasks.canReadUsb()) {
            ui.status(c, false, ui.s(R.string.usb_no_access));
            if (app.policy.lockTaskState() == 0) {
                LinearLayout r = ui.row();
                r.addView(ui.button(ui.s(R.string.usb_allow), Ui.Style.SECONDARY, this::askUsbAccess));
                ui.add(c, r, 12);
            } else {
                c.addView(ui.note(ui.s(R.string.usb_no_access_locked)));
            }
        }
        LinearLayout list = ui.column();
        ui.add(c, list, 8);
        LinearLayout r = ui.row();
        Button search = ui.button(ui.s(R.string.search_packages), Ui.Style.PRIMARY, () -> search(list));
        r.addView(search);
        ui.add(c, r, 14);
        search(list);
    }

    private void askUsbAccess() {
        if (Build.VERSION.SDK_INT >= 30) {
            try {
                activity.startActivity(new Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:" + app.getPackageName())));
            } catch (ActivityNotFoundException e) {
                app.log.add("WARN", "content", "this firmware has no All files access screen; use adb appops");
            }
        } else {
            activity.requestPermissions(new String[] {android.Manifest.permission.READ_EXTERNAL_STORAGE}, 1);
        }
    }

    private void search(LinearLayout list) {
        list.removeAllViews();
        list.addView(ui.note(ui.s(R.string.searching)));
        new Thread(() -> {
            List<ContentTasks.Found> found = app.tasks.find();
            app.main.post(() -> {
                if (!closed) showFound(list, found);
            });
        }, "newa-search").start();
    }

    private void showFound(LinearLayout list, List<ContentTasks.Found> found) {
        list.removeAllViews();
        if (found.isEmpty()) list.addView(ui.note(ui.s(R.string.no_packages)));
        for (ContentTasks.Found f : found) {
            String where = ui.s(f.incoming ? R.string.from_adb : R.string.from_usb);
            if (f.problem != null) {
                ui.setting(list, f.dir.getName(), where + " · " + ui.s(message(f.problem)), ui.note(""));
                continue;
            }
            ui.setting(list, f.version, where + " · " + size(f.bytes), ui.button(ui.s(R.string.install), Ui.Style.PRIMARY,
                    () -> ui.confirm(activity, R.string.install_title, ui.s(R.string.install_body, f.version), R.string.install, false, () -> {
                        app.tasks.startImport(f);
                        draw();
                    })));
        }
    }
}
