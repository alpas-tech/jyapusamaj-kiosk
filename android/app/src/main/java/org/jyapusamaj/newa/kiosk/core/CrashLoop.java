package org.jyapusamaj.newa.kiosk.core;

import java.io.IOException;
import org.json.JSONException;
import org.json.JSONObject;

/** Counts crashes and decides how long to wait before the next start, or whether to show the safe screen. */
public final class CrashLoop {
    static final long WINDOW_MS = 10 * 60_000;
    static final int SAFE_AFTER = 5;
    private static final long[] DELAY_MS = {0, 1_000, 3_000, 8_000, 15_000};

    private final TextStore store;
    private final KioskClock clock;
    private int count;
    private int safeRounds;
    private long last;
    private int boot;

    public CrashLoop(TextStore store, KioskClock clock) {
        this.store = store;
        this.clock = clock;
        try {
            String s = store.load();
            if (s != null) {
                JSONObject o = new JSONObject(s);
                count = o.getInt("count");
                safeRounds = o.getInt("safeRounds");
                last = o.getLong("last");
                boot = o.getInt("boot");
            }
        } catch (IOException | JSONException ignored) {
            // start from zero
        }
        if (boot != clock.bootCount()) {
            count = 0;
            safeRounds = 0;
        }
    }

    public synchronized void record() {
        long now = clock.elapsed();
        if (boot != clock.bootCount() || now - last > WINDOW_MS) count = 0;
        boot = clock.bootCount();
        last = now;
        count++;
        save();
    }

    public synchronized boolean safeMode() {
        return count >= SAFE_AFTER;
    }

    public synchronized long restartDelayMs() {
        return DELAY_MS[Math.min(count, DELAY_MS.length - 1)];
    }

    /** Wait on the safe screen before trying again by itself: 1, 2, 4 ... at most 30 minutes. */
    public synchronized long safeRetryMs() {
        return Math.min(30, 1L << Math.min(safeRounds, 5)) * 60_000;
    }

    /** Leaves the safe screen for one try. One more crash brings it back with a longer wait. */
    public synchronized void retry() {
        safeRounds++;
        count = SAFE_AFTER - 1;
        save();
    }

    /** The app has been healthy for a while. */
    public synchronized void healthy() {
        if (count == 0 && safeRounds == 0) return;
        count = 0;
        safeRounds = 0;
        save();
    }

    private void save() {
        try {
            store.save(new JSONObject().put("count", count).put("safeRounds", safeRounds).put("last", last).put("boot", boot).toString());
        } catch (IOException | JSONException ignored) {
            // memory copy still works for this process
        }
    }
}
