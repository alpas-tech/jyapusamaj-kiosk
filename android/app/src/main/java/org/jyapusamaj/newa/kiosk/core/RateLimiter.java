package org.jyapusamaj.newa.kiosk.core;

import java.io.IOException;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Escalating lockout for wrong PINs. It measures time since boot, so changing the wall clock has no effect. After a reboot
 * a running lockout starts again from its full length, so rebooting never shortens it.
 */
public final class RateLimiter {
    /** Failures without a wait. The next failure starts the first lockout. */
    public static final int FREE = 4;
    private static final long[] LOCK_MS = {30_000, 60_000, 300_000, 900_000, 1_800_000, 3_600_000};

    private final TextStore store;
    private final KioskClock clock;
    private int failures;
    private long lockMs;
    private long since;
    private int boot;

    public RateLimiter(TextStore store, KioskClock clock) {
        this.store = store;
        this.clock = clock;
        try {
            String s = store.load();
            if (s != null) {
                JSONObject o = new JSONObject(s);
                failures = o.getInt("failures");
                lockMs = o.getLong("lockMs");
                since = o.getLong("since");
                boot = o.getInt("boot");
            }
        } catch (IOException | JSONException e) {
            // Damaged state: assume the worst rather than give free attempts.
            failures = FREE + LOCK_MS.length;
            lockMs = LOCK_MS[LOCK_MS.length - 1];
            since = clock.elapsed();
            boot = clock.bootCount();
        }
    }

    static long lockFor(int failures) {
        if (failures <= FREE) return 0;
        return LOCK_MS[Math.min(failures - FREE, LOCK_MS.length) - 1];
    }

    public synchronized long remainingMs() {
        if (lockMs == 0) return 0;
        long now = clock.elapsed();
        if (clock.bootCount() != boot || now < since) {
            boot = clock.bootCount();
            since = now;
            try {
                save();
            } catch (IOException ignored) {
                // still enforced from memory
            }
        }
        return Math.max(0, lockMs - (now - since));
    }

    /**
     * Counts the attempt as a failure, durably, before the PIN is checked; pulling the plug during the check gains nothing.
     * Returns false while locked.
     */
    public synchronized boolean beginAttempt() throws IOException {
        if (remainingMs() > 0) return false;
        failures++;
        lockMs = lockFor(failures);
        since = clock.elapsed();
        boot = clock.bootCount();
        save();
        return true;
    }

    public synchronized void success() throws IOException {
        failures = 0;
        lockMs = 0;
        save();
    }

    public synchronized int failures() {
        return failures;
    }

    private void save() throws IOException {
        try {
            store.save(new JSONObject().put("failures", failures).put("lockMs", lockMs).put("since", since).put("boot", boot).toString());
        } catch (JSONException e) {
            throw new IOException(e);
        }
    }
}
