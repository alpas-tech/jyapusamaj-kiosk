package org.jyapusamaj.newa.kiosk.core;

final class Fakes {
    private Fakes() {}

    static final class Clock implements KioskClock {
        long now = 1_000_000;
        int boot = 7;

        @Override public long elapsed() { return now; }
        @Override public int bootCount() { return boot; }

        void reboot() {
            boot++;
            now = 5_000;
        }
    }

    static final class Mem implements TextStore {
        String text;
        int saves;

        @Override public String load() { return text; }
        @Override public void save(String t) { text = t; saves++; }
    }
}
