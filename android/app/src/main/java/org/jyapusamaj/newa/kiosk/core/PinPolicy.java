package org.jyapusamaj.newa.kiosk.core;

/** Rules for a new admin PIN. */
public final class PinPolicy {
    public static final int MIN = 6;
    public static final int MAX = 12;

    public enum Verdict { OK, LENGTH, NOT_DIGITS, TRIVIAL }

    private static final String[] COMMON = {
        "159753", "753159", "147258", "258369", "147852", "258456", "123654", "123789", "789456", "456123", "131313", "142536",
        "102030", "010203", "314159", "271828", "520131", "1234569", "0123210", "147258369", "159357", "741852", "963852",
    };

    private PinPolicy() {}

    public static Verdict check(char[] pin) {
        if (pin.length < MIN || pin.length > MAX) return Verdict.LENGTH;
        int seen = 0;
        for (char c : pin) {
            if (c < '0' || c > '9') return Verdict.NOT_DIGITS;
            seen |= 1 << (c - '0');
        }
        if (Integer.bitCount(seen) < 3) return Verdict.TRIVIAL; // 111111, 121212, 111222
        if (constantStep(pin, 1)) return Verdict.TRIVIAL;       // 123456, 987654, 135791, 890123
        if (constantStep(pin, 2) && pairs(pin)) return Verdict.TRIVIAL; // 112233
        for (int period = 1; period <= pin.length / 2; period++) if (repeats(pin, period)) return Verdict.TRIVIAL; // 123123
        String s = new String(pin);
        for (String c : COMMON) if (s.equals(c)) return Verdict.TRIVIAL;
        return Verdict.OK;
    }

    private static boolean constantStep(char[] p, int stride) {
        int step = Math.floorMod(p[stride] - p[0], 10);
        for (int i = stride; i < p.length; i += stride) if (Math.floorMod(p[i] - p[i - stride], 10) != step) return false;
        return true;
    }

    private static boolean pairs(char[] p) {
        for (int i = 0; i + 1 < p.length; i += 2) if (p[i] != p[i + 1]) return false;
        return true;
    }

    private static boolean repeats(char[] p, int period) {
        for (int i = period; i < p.length; i++) if (p[i] != p[i - period]) return false;
        return true;
    }
}
