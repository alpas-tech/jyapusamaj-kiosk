package org.jyapusamaj.newa.kiosk.core;

/** Time that a visitor or a wrong wall clock cannot influence. */
public interface KioskClock {
    /** Milliseconds since boot, including sleep. */
    long elapsed();

    /** Changes on every boot. */
    int bootCount();
}
