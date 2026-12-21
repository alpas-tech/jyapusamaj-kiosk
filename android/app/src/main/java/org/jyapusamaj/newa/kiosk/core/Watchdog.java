package org.jyapusamaj.newa.kiosk.core;

/** Decides what to do when the page stops sending heartbeats. Pure logic; the activity calls it once a second. */
public final class Watchdog {
    public static final long FIRST_MS = 45_000;
    public static final long GAP_MS = 30_000;
    /** This many heartbeats in a row prove that a page works. */
    public static final int PROOF = 3;

    public enum Action { NONE, RELOAD, RESTART }

    private boolean running;
    private long deadline;
    private int strikes;
    private int beats;

    /** A page load begins. */
    public void loading(long now) {
        running = true;
        deadline = now + FIRST_MS;
        beats = 0;
    }

    public void beat(long now) {
        if (!running) return;
        deadline = now + GAP_MS;
        beats++;
        if (beats >= PROOF) strikes = 0;
    }

    public boolean proved() {
        return beats >= PROOF;
    }

    /** Timers in the page are paused while another screen covers it, so silence is normal then. */
    public void pause() {
        running = false;
    }

    public void resume(long now) {
        running = true;
        deadline = now + (beats > 0 ? GAP_MS : FIRST_MS);
    }

    /** First silence: reload the page. Second silence without proof of life in between: restart the activity. */
    public Action tick(long now) {
        if (!running || now < deadline) return Action.NONE;
        strikes++;
        running = false; // until loading() is called again
        return strikes == 1 ? Action.RELOAD : Action.RESTART;
    }
}
