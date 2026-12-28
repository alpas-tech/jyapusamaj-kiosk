package org.jyapusamaj.newa.kiosk;

import android.app.ActivityManager;
import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.io.IOException;
import java.util.Calendar;
import java.util.Random;
import org.jyapusamaj.newa.kiosk.core.ContentStore;
import org.jyapusamaj.newa.kiosk.core.KioskConfig;
import org.jyapusamaj.newa.kiosk.core.Schedule;
import org.jyapusamaj.newa.kiosk.core.Watchdog;

/** The visitor screen and Home activity. It shows the page, or a native screen when there is no page to show. */
public final class KioskActivity extends BaseActivity implements WebHost.Listener {
    private static final long HOLD_MS = 5_000;
    private static final int CORNER_DP = 120;
    /** A page that has run this long is reloaded while nobody uses it, which returns leaked memory. */
    private static final long RECYCLE_MS = 12 * 3_600_000L;
    private static final long QUIET_MS = 10 * 60_000;

    private enum State { NONE, LOADING, WEB, NO_CONTENT, CLOSED, SAFE }

    private final Watchdog watchdog = new Watchdog();
    private FrameLayout root;
    private FrameLayout webLayer;
    private FrameLayout nativeLayer;
    private WebHost host;
    private ContentStore.Loaded content;
    private State state = State.NONE;
    private boolean resumed;
    private boolean pinAsked;
    private int loadSeq;
    private int shownGeneration = -1;
    private int sentRevision;
    private long pageSince;
    private long lastTouch;
    private long safeUntil;
    private long lastPinOpen = -10_000;
    private View drifting;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        root = new FrameLayout(this);
        root.setBackgroundColor(Ui.BLACK);
        webLayer = new FrameLayout(this);
        nativeLayer = new FrameLayout(this);
        root.addView(webLayer);
        root.addView(nativeLayer);
        setContentView(root);
        app.setVolume(app.config().volume);
        sentRevision = app.configRevision();
        lastTouch = SystemClock.elapsedRealtime();
    }

    @Override protected void onResume() {
        super.onResume();
        resumed = true;
        KioskConfig c = app.config();
        if (!c.setupComplete) {
            startActivity(new Intent(this, SetupActivity.class));
            return;
        }
        if (state != State.CLOSED) applyDisplay(c);
        lockDown();
        showBanner();
        if (state == State.WEB && host != null) {
            host.resume();
            watchdog.resume(SystemClock.elapsedRealtime());
        }
        evaluate();
        if (sentRevision != app.configRevision()) {
            sentRevision = app.configRevision();
            app.setVolume(c.volume);
            if (host != null) host.dispatch("newa:config");
        }
        app.main.removeCallbacks(tick);
        app.main.postDelayed(tick, 1000);
    }

    @Override protected void onPause() {
        super.onPause();
        resumed = false;
        app.main.removeCallbacks(tick);
        app.main.removeCallbacks(openPin);
        watchdog.pause();
        if (host != null) host.pause();
    }

    @Override protected void onDestroy() {
        super.onDestroy();
        loadSeq++;
        app.main.removeCallbacks(tick);
        dropPage();
    }

    // ---- kiosk mode -----------------------------------------------------------------------------------------------

    private void lockDown() {
        if (!app.kioskOn()) return;
        app.policy.apply();
        int state = app.policy.lockTaskState();
        boolean upgrade = state == ActivityManager.LOCK_TASK_MODE_PINNED && app.policy.isOwner(); // owner set while pinned
        if (state != ActivityManager.LOCK_TASK_MODE_NONE && !upgrade) return;
        // Without device owner Android asks for confirmation; ask once per start, not on every return to this screen.
        if (!app.policy.isOwner() && pinAsked) return;
        pinAsked = true;
        try {
            if (upgrade) stopLockTask();
            startLockTask();
        } catch (IllegalArgumentException | IllegalStateException | SecurityException e) {
            app.log.add("ERROR", "kiosk", "lock task refused: " + e.getMessage());
        }
    }

    private void showBanner() {
        View old = root.findViewWithTag("banner");
        if (old != null) root.removeView(old);
        if (app.kioskOn()) return;
        TextView v = ui.text(ui.s(R.string.kiosk_is_off), 15, Ui.IVORY, 600, false);
        v.setTag("banner");
        v.setBackgroundColor(Ui.RED);
        v.setPadding(ui.dp(16), ui.dp(6), ui.dp(16), ui.dp(6));
        root.addView(v, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT,
                Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL));
    }

    // ---- what to show ---------------------------------------------------------------------------------------------

    private void evaluate() {
        long now = SystemClock.elapsedRealtime();
        if (app.crashes.safeMode()) {
            if (state != State.SAFE) showSafe();
            else if (now >= safeUntil) leaveSafe();
            return;
        }
        if (!isOpenNow(app.config())) {
            if (state != State.CLOSED) showClosed();
            return;
        }
        boolean contentChanged = shownGeneration != app.tasks.generation();
        boolean basicChanged = state == State.NO_CONTENT && app.config().basicMode;
        if (state == State.NONE || state == State.CLOSED || state == State.SAFE || contentChanged || basicChanged) startPage();
    }

    static boolean isOpenNow(KioskConfig c) {
        if (!c.scheduleEnabled) return true;
        Calendar t = Calendar.getInstance();
        if (!clockPlausible(t)) return true;
        return Schedule.isOpen(Schedule.parse(c.open), Schedule.parse(c.close), c.days,
                t.get(Calendar.DAY_OF_WEEK) - 1, t.get(Calendar.HOUR_OF_DAY) * 60 + t.get(Calendar.MINUTE));
    }

    /** Boards without a clock battery wake up in the past. Opening hours are ignored until the clock has been set. */
    static boolean clockPlausible(Calendar t) {
        return t.get(Calendar.YEAR) >= 2025;
    }

    private final Runnable tick = this::onTick;

    private void onTick() {
        if (!resumed) return;
        app.main.postDelayed(tick, 1000);
        evaluate();
        long now = SystemClock.elapsedRealtime();
        if (drifting != null && now / 1000 % 60 == 0) drift();
        if (state != State.WEB) return;
        switch (watchdog.tick(now)) {
            case RELOAD:
                app.log.add("ERROR", "watchdog", "no heartbeat from the page: reloading");
                if (killPage()) startPage();
                return;
            case RESTART:
                app.log.add("ERROR", "watchdog", "still no heartbeat: restarting the screen");
                app.crashes.record();
                if (killPage()) recreate();
                return;
            default:
        }
        long age = now - pageSince;
        if (age > 10 * 60_000 && watchdog.proved()) app.crashes.healthy();
        if (age > RECYCLE_MS && now - lastTouch > QUIET_MS) {
            app.log.add("INFO", "web", "daily page refresh");
            startPage();
        }
    }

    /** Returns false when the whole app is restarting instead. */
    private boolean killPage() {
        if (host == null || host.killRenderer()) return true;
        app.restartApp("page does not answer");
        return false;
    }

    private void dropPage() {
        if (host == null) return;
        webLayer.removeAllViews();
        host.destroy();
        host = null;
    }

    /** Loads the active content on the worker, then builds a new WebView. */
    private void startPage() {
        dropPage();
        watchdog.pause();
        if (state == State.CLOSED) applyDisplay(app.config()); // undo the dimming
        state = State.LOADING;
        shownGeneration = app.tasks.generation();
        showMessage(null, null, false, false);
        int seq = ++loadSeq;
        long notBefore = SystemClock.elapsedRealtime() + app.crashes.restartDelayMs();
        app.worker.execute(() -> {
            ContentStore.Loaded l = null;
            try {
                app.refreshStoreLocation();
                if (app.needsAdoption() && !adopt(seq)) {
                    app.main.post(() -> { if (seq == loadSeq && !isDestroyed()) showPage(null); });
                    return;
                }
                if (app.store.beginAttempt()) app.log.add("ERROR", "content", "new version did not start; went back to the previous one");
                l = app.store.loadActive();
            } catch (IOException e) {
                app.log.add("ERROR", "content", "cannot read the content state: " + e);
            }
            ContentStore.Loaded got = l;
            app.main.postDelayed(() -> {
                if (seq == loadSeq && !isDestroyed()) showPage(got);
            }, Math.max(0, notBefore - SystemClock.elapsedRealtime()));
        });
    }

    /** After a reinstall: checks every file of the content found in shared storage before it is used (a few minutes).
     *  Damaged or missing files: the content is not used; installing the package again repairs it. */
    private boolean adopt(int seq) {
        app.main.post(() -> { if (seq == loadSeq && !isDestroyed()) showMessage(R.string.checking_content_title, R.string.checking_content_body, false, false); });
        try {
            ContentStore.IntegrityReport r = app.store.verifyActive((phase, done, total) -> seq == loadSeq);
            if (r.ok()) {
                app.markAdopted();
                app.log.add("INFO", "content", "content kept from before the reinstall: all " + r.checked + " files checked");
                return true;
            }
            app.log.add("ERROR", "content", "content kept from before the reinstall is damaged (" + r.missing.size() + " missing, "
                    + r.corrupt.size() + " changed): install the package again");
        } catch (IOException e) {
            app.log.add("ERROR", "content", "cannot check the kept content: " + e);
        }
        return false;
    }

    private void showPage(ContentStore.Loaded l) {
        content = l;
        if (l == null && !app.config().basicMode) {
            state = State.NO_CONTENT;
            showMessage(R.string.no_content_title, R.string.no_content_body, true, false);
            return;
        }
        state = State.WEB;
        hideMessage();
        try {
            host = new WebHost(this, app, new ContentServer(app, l), l == null ? "basic" : l.manifest.version, this);
        } catch (RuntimeException e) { // for example WebView being replaced by an update
            app.log.add("ERROR", "web", "WebView did not start: " + e);
            app.crashes.record();
            state = State.NONE;
            return;
        }
        webLayer.addView(host.view, new FrameLayout.LayoutParams(-1, -1));
        pageSince = SystemClock.elapsedRealtime();
        sentRevision = app.configRevision();
        watchdog.loading(pageSince);
        if (!resumed) {
            watchdog.pause();
            host.pause();
        }
    }

    // ---- page events ----------------------------------------------------------------------------------------------

    @Override public void onBeat(String route) {
        watchdog.beat(SystemClock.elapsedRealtime());
        ContentStore.Loaded l = content;
        if (l != null && watchdog.proved() && app.store.isPending()) {
            app.worker.execute(() -> {
                try {
                    app.store.confirm(l.id);
                    if (!app.store.isPending()) app.log.add("INFO", "content", "version " + l.manifest.version + " works, kept");
                } catch (IOException e) {
                    app.log.add("ERROR", "content", "cannot save the content state: " + e);
                }
            });
        }
    }

    @Override public void onRequestAdmin() {
        openPin.run();
    }

    @Override public void onSessionReset() {
        app.setVolume(app.config().volume);
        if (host != null && !host.isDead()) host.view.clearHistory();
    }

    @Override public void onRendererGone(boolean crashed) {
        app.log.add("ERROR", "web", crashed ? "page process crashed" : "page process ended by the system (memory)");
        app.crashes.record();
        if (app.crashes.safeMode()) {
            dropPage();
            showSafe();
        } else {
            startPage();
        }
    }

    // ---- staff access: works even when the page is dead -------------------------------------------------------------

    private final Runnable openPin = this::openPin;

    private void openPin() {
        long now = SystemClock.elapsedRealtime();
        if (!resumed || now - lastPinOpen < 2000 || !app.config().setupComplete) return;
        lastPinOpen = now;
        startActivity(PinActivity.enter(this));
    }

    @Override public boolean dispatchTouchEvent(MotionEvent e) {
        lastTouch = SystemClock.elapsedRealtime();
        boolean corner = e.getX() < ui.dp(CORNER_DP) && e.getY() < ui.dp(CORNER_DP);
        if (e.getActionMasked() == MotionEvent.ACTION_DOWN && corner) app.main.postDelayed(openPin, HOLD_MS);
        else if (e.getActionMasked() != MotionEvent.ACTION_MOVE || !corner) app.main.removeCallbacks(openPin);
        return super.dispatchTouchEvent(e);
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i); // Home pressed: nothing to do, we are Home
    }

    // ---- native screens -------------------------------------------------------------------------------------------

    private void hideMessage() {
        nativeLayer.removeAllViews();
        nativeLayer.setBackground(null);
        nativeLayer.setClickable(false);
        drifting = null;
    }

    /** English and Nepali together, because a visitor cannot choose a language here. */
    private LinearLayout showMessage(Integer title, Integer body, boolean staffButton, boolean dim) {
        hideMessage();
        nativeLayer.setBackgroundColor(dim ? 0xFF000000 : Ui.BLACK);
        nativeLayer.setClickable(true);
        LinearLayout c = ui.column();
        c.setGravity(Gravity.CENTER_HORIZONTAL);
        TextView brand = ui.text("NEWA", 60, dim ? 0xFF7D6A45 : Ui.GOLD, 700, true);
        brand.setLetterSpacing(0.18f);
        brand.setGravity(Gravity.CENTER);
        c.addView(brand);
        TextView sub = ui.text("The Living Heritage · Jyapu Samaj, Lalitpur", 20, Ui.GREY, 400, true);
        sub.setGravity(Gravity.CENTER);
        c.addView(sub);
        if (title != null) {
            for (String lang : new String[] {"ne", "en"}) {
                Ui l = new Ui(Ui.localized(getBaseContext(), lang));
                TextView t = l.text(l.s(title), 34, dim ? 0xFFB5A98F : Ui.IVORY, 600, true);
                t.setGravity(Gravity.CENTER);
                c.addView(t, l.lp(-2, -2, 0, 0, lang.equals("ne") ? 56 : 28, 0, 0));
                if (body != null) {
                    TextView b = l.text(l.s(body), 20, dim ? Ui.GREY : Ui.MUTED, 400, false);
                    b.setGravity(Gravity.CENTER);
                    b.setMaxWidth(l.dp(900));
                    c.addView(b, l.lp(-2, -2, 0, 0, 8, 0, 0));
                }
            }
        }
        if (staffButton) {
            Button b = ui.button(ui.s(R.string.staff_access), Ui.Style.SECONDARY, openPin);
            c.addView(b, ui.lp(-2, -2, 0, 0, 48, 0, 0));
        }
        nativeLayer.addView(c, new FrameLayout.LayoutParams(-1, -2, Gravity.CENTER));
        return c;
    }

    private void showClosed() {
        state = State.CLOSED;
        loadSeq++;
        dropPage();
        watchdog.pause();
        KioskConfig k = app.config();
        LinearLayout c = showMessage(R.string.closed_title, null, false, true);
        TextView h = ui.text(k.open + " – " + k.close, 26, 0xFFB5A98F, 600, false);
        c.addView(h, ui.lp(-2, -2, 0, 0, 24, 0, 0));
        setBrightness(0.02f);
        drifting = c;
    }

    /** Moves the closing-time text a little every minute so that it does not burn into the panel. */
    private void drift() {
        Random r = new Random();
        drifting.setTranslationX((r.nextFloat() - 0.5f) * nativeLayer.getWidth() * 0.3f);
        drifting.setTranslationY((r.nextFloat() - 0.5f) * nativeLayer.getHeight() * 0.35f);
    }

    private void showSafe() {
        app.log.add("ERROR", "kiosk", "repeated crashes: safe screen");
        state = State.SAFE;
        loadSeq++;
        watchdog.pause();
        safeUntil = SystemClock.elapsedRealtime() + app.crashes.safeRetryMs();
        LinearLayout c = showMessage(R.string.safe_title, R.string.safe_body, true, false);
        c.addView(ui.button(ui.s(R.string.try_again), Ui.Style.PRIMARY, this::leaveSafe), ui.lp(-2, -2, 0, 0, 16, 0, 0));
    }

    private void leaveSafe() {
        app.crashes.retry();
        startPage();
    }
}
