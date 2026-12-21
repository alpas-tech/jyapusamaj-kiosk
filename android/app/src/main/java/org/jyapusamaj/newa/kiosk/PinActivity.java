package org.jyapusamaj.newa.kiosk;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.Arrays;
import org.jyapusamaj.newa.kiosk.core.PinPolicy;
import org.jyapusamaj.newa.kiosk.core.PinVault;

/** Native numeric keypad for entering, confirming again and creating the admin PIN. Never visible in screenshots. */
public final class PinActivity extends BaseActivity {
    private static final String MODE = "mode";
    private static final int ENTER = 0;
    private static final int REAUTH = 1;
    private static final int CREATE = 2;
    private static final long TIMEOUT_MS = 30_000;

    private int mode;
    private final char[] digits = new char[PinPolicy.MAX];
    private int count;
    private char[] first; // CREATE: the PIN from the first of two entries
    private boolean busy;
    private long lastTouch;

    private TextView title;
    private TextView dots;
    private TextView message;
    private LinearLayout pad;
    private Button ok;

    static Intent enter(Context c) {
        return new Intent(c, PinActivity.class).putExtra(MODE, ENTER);
    }

    static Intent reauth(Context c) {
        return new Intent(c, PinActivity.class).putExtra(MODE, REAUTH);
    }

    static Intent create(Context c) {
        return new Intent(c, PinActivity.class).putExtra(MODE, CREATE);
    }

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);
        mode = getIntent().getIntExtra(MODE, ENTER);
        // A new PIN needs either an unfinished setup or a fresh entry of the old PIN.
        if (mode == CREATE && app.config().setupComplete && !app.session.consumeFreshPin()) {
            finish();
            return;
        }
        if (mode == REAUTH && !app.session.valid()) {
            finish();
            return;
        }
        build();
        lastTouch = SystemClock.elapsedRealtime();
        refresh();
        app.main.post(tick);
    }

    private void build() {
        LinearLayout page = ui.column();
        page.setGravity(Gravity.CENTER_HORIZONTAL);
        page.setPadding(ui.dp(24), ui.dp(12), ui.dp(24), ui.dp(12));
        page.setBackgroundColor(Ui.BLACK);
        title = ui.text("", 30, Ui.GOLD, 600, true);
        title.setGravity(Gravity.CENTER);
        page.addView(title, ui.lp(-1, -2, 0, 0, 0, 0, 0));
        dots = ui.text("", 34, Ui.IVORY, 600, false);
        dots.setGravity(Gravity.CENTER);
        dots.setLetterSpacing(0.3f);
        page.addView(dots, ui.lp(-1, -2, 0, 0, 10, 0, 0));
        message = ui.text("", 18, Ui.IVORY, 400, false);
        message.setGravity(Gravity.CENTER);
        message.setMinHeight(ui.dp(56));
        message.setMaxWidth(ui.dp(700));
        page.addView(message, ui.lp(-2, -2, 0, 0, 6, 0, 6));

        pad = ui.column();
        pad.setFilterTouchesWhenObscured(true); // no input through an overlay
        String[][] keys = {{"1", "2", "3"}, {"4", "5", "6"}, {"7", "8", "9"}, {"C", "0", "OK"}};
        for (String[] line : keys) {
            LinearLayout r = ui.row();
            for (String k : line) {
                boolean isOk = k.equals("OK");
                Button b = ui.button(isOk ? ui.s(R.string.ok) : k.equals("C") ? ui.s(R.string.delete) : k,
                        isOk ? Ui.Style.PRIMARY : Ui.Style.SECONDARY, () -> press(k));
                if (k.length() == 1 && !k.equals("C")) b.setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP, 28);
                b.setFilterTouchesWhenObscured(true);
                if (isOk) ok = b;
                r.addView(b, ui.lp(ui.dp(150), ui.dp(76), 0, 7, 7, 7, 7));
            }
            pad.addView(r);
        }
        page.addView(pad, new LinearLayout.LayoutParams(-2, -2));
        page.addView(ui.button(ui.s(R.string.cancel), Ui.Style.SECONDARY, this::cancel), ui.lp(ui.dp(300), -2, 0, 0, 14, 0, 0));

        android.widget.ScrollView scroll = new android.widget.ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setBackgroundColor(Ui.BLACK);
        page.setGravity(Gravity.CENTER);
        scroll.addView(page, new FrameLayout.LayoutParams(-1, -1));
        setContentView(scroll);
    }

    private void cancel() {
        setResult(Activity.RESULT_CANCELED);
        finish();
    }

    private void press(String k) {
        if (busy) return;
        if (k.equals("OK")) {
            submit();
        } else if (k.equals("C")) {
            if (count > 0) digits[--count] = 0;
        } else if (count < digits.length) {
            digits[count++] = k.charAt(0);
        }
        refresh();
    }

    private char[] take() {
        char[] p = Arrays.copyOf(digits, count);
        Arrays.fill(digits, (char) 0);
        count = 0;
        return p;
    }

    private void refresh() {
        title.setText(ui.s(mode == CREATE ? (first == null ? R.string.pin_new : R.string.pin_repeat)
                : mode == REAUTH ? R.string.pin_again : R.string.pin_enter));
        StringBuilder d = new StringBuilder();
        for (int i = 0; i < count; i++) d.append('•');
        dots.setText(count == 0 ? "–" : d);
        dots.setContentDescription(ui.s(R.string.pin_digits, count));
        long wait = mode == CREATE ? 0 : app.vault.limiter().remainingMs();
        if (wait > 0) {
            long sec = (wait + 999) / 1000;
            message.setText(ui.s(R.string.pin_locked, String.format(java.util.Locale.ROOT, "%d:%02d", sec / 60, sec % 60)));
        } else if (mode == CREATE && message.length() == 0) {
            message.setText(ui.s(R.string.pin_rules));
        }
        for (int i = 0; i < pad.getChildCount(); i++) {
            LinearLayout r = (LinearLayout) pad.getChildAt(i);
            for (int j = 0; j < r.getChildCount(); j++) r.getChildAt(j).setEnabled(!busy && wait == 0);
        }
        ok.setEnabled(!busy && wait == 0 && count >= PinPolicy.MIN);
    }

    private boolean wasLocked;

    private final Runnable tick = this::onTick;

    private void onTick() {
        if (isFinishing() || isDestroyed()) return;
        app.main.postDelayed(tick, 500);
        // An abandoned keypad closes itself. During first setup there is nothing to protect yet.
        if (app.config().setupComplete && !busy && SystemClock.elapsedRealtime() - lastTouch > (mode == CREATE ? 2 : 1) * TIMEOUT_MS) {
            cancel();
            return;
        }
        boolean locked = mode != CREATE && app.vault.limiter().remainingMs() > 0;
        if (wasLocked && !locked) message.setText("");
        if (locked || wasLocked) refresh();
        wasLocked = locked;
    }

    @Override public boolean dispatchTouchEvent(MotionEvent e) {
        lastTouch = SystemClock.elapsedRealtime();
        app.session.touch();
        return super.dispatchTouchEvent(e);
    }

    private void submit() {
        if (count < PinPolicy.MIN) return;
        char[] pin = take();
        if (mode == CREATE) {
            create(pin);
            return;
        }
        busy = true;
        message.setText(ui.s(R.string.pin_checking));
        app.worker.execute(() -> {
            PinVault.Result r = app.vault.verify(pin);
            Arrays.fill(pin, (char) 0);
            app.main.post(() -> verified(r));
        });
    }

    private void verified(PinVault.Result r) {
        busy = false;
        if (r == PinVault.Result.OK) {
            // If the screen went away while the PIN was being checked, no session is opened.
            if (isFinishing() || isDestroyed() || !hasWindowFocus()) return;
            app.session.begin();
            app.log.add("INFO", "admin", mode == ENTER ? "session opened" : "PIN confirmed again");
            if (mode == ENTER) startActivity(new Intent(this, AdminActivity.class));
            setResult(Activity.RESULT_OK);
            finish();
            return;
        }
        app.log.add("WARN", "admin", "PIN refused: " + r + ", failures " + app.vault.limiter().failures());
        message.setText(ui.s(r == PinVault.Result.ERROR ? R.string.pin_error : R.string.pin_wrong));
        refresh();
    }

    private void create(char[] pin) {
        if (first == null) {
            PinPolicy.Verdict v = PinPolicy.check(pin);
            if (v != PinPolicy.Verdict.OK) {
                Arrays.fill(pin, (char) 0);
                message.setText(ui.s(v == PinPolicy.Verdict.TRIVIAL ? R.string.pin_trivial : R.string.pin_rules));
                return;
            }
            first = pin;
            message.setText(ui.s(R.string.pin_repeat_hint));
            return;
        }
        boolean same = Arrays.equals(first, pin);
        Arrays.fill(first, (char) 0);
        first = null;
        if (!same) {
            Arrays.fill(pin, (char) 0);
            message.setText(ui.s(R.string.pin_mismatch));
            return;
        }
        busy = true;
        message.setText(ui.s(R.string.pin_checking));
        app.worker.execute(() -> {
            boolean saved = false;
            try {
                app.vault.set(pin);
                saved = true;
            } catch (GeneralSecurityException | IOException | RuntimeException e) {
                app.log.add("ERROR", "admin", "cannot save the PIN: " + e);
            }
            Arrays.fill(pin, (char) 0);
            boolean done = saved;
            app.main.post(() -> {
                busy = false;
                if (done) {
                    app.log.add("INFO", "admin", "PIN set");
                    setResult(Activity.RESULT_OK);
                    finish();
                } else {
                    message.setText(ui.s(R.string.pin_error));
                    refresh();
                }
            });
        });
    }

    @Override protected void onStop() {
        super.onStop();
        take();
        if (!isFinishing()) cancel();
    }

    @Override protected void onDestroy() {
        super.onDestroy();
        app.main.removeCallbacks(tick);
        if (first != null) Arrays.fill(first, (char) 0);
    }
}
