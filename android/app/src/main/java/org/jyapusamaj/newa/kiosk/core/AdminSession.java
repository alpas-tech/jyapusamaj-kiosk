package org.jyapusamaj.newa.kiosk.core;

/** In-memory admin session. It ends after inactivity, when the admin screen leaves the foreground, and with the process. */
public final class AdminSession {
    public static final long IDLE_MS = 5 * 60_000;
    /** How long a fresh PIN entry counts for one sensitive action. */
    public static final long FRESH_MS = 60_000;

    private final KioskClock clock;
    private boolean open;
    private long lastTouch;
    private long pinAt = Long.MIN_VALUE / 2;

    public AdminSession(KioskClock clock) {
        this.clock = clock;
    }

    /** Called only after a correct PIN. */
    public synchronized void begin() {
        open = true;
        lastTouch = pinAt = clock.elapsed();
    }

    public synchronized boolean valid() {
        if (open && clock.elapsed() - lastTouch >= IDLE_MS) end();
        return open;
    }

    public synchronized void touch() {
        if (valid()) lastTouch = clock.elapsed();
    }

    /** Uses up a recent PIN entry. Each sensitive action needs its own. */
    public synchronized boolean consumeFreshPin() {
        boolean ok = valid() && clock.elapsed() - pinAt < FRESH_MS;
        pinAt = Long.MIN_VALUE / 2;
        return ok;
    }

    public synchronized void end() {
        open = false;
        pinAt = Long.MIN_VALUE / 2;
    }
}
