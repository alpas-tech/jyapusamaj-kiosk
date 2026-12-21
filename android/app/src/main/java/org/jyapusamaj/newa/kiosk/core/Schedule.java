package org.jyapusamaj.newa.kiosk.core;

/** Opening hours. Days use the JavaScript convention: 0 = Sunday ... 6 = Saturday. */
public final class Schedule {
    private Schedule() {}

    /** Minutes since midnight, or -1 for anything that is not HH:MM. */
    public static int parse(String hhmm) {
        if (hhmm == null || !hhmm.matches("([01][0-9]|2[0-3]):[0-5][0-9]")) return -1;
        return Integer.parseInt(hhmm.substring(0, 2)) * 60 + Integer.parseInt(hhmm.substring(3));
    }

    public static String format(int minutes) {
        int m = Math.floorMod(minutes, 1440);
        return "" + (m / 600) + (m / 60 % 10) + ":" + (m % 60 / 10) + (m % 10);
    }

    /** A closing time before the opening time means "after midnight"; equal times mean open all day. */
    public static boolean isOpen(int open, int close, boolean[] days, int day, int minute) {
        if (open == close) return days[day];
        if (open < close) return days[day] && minute >= open && minute < close;
        int yesterday = (day + 6) % 7;
        return (days[day] && minute >= open) || (days[yesterday] && minute < close);
    }

    /** Minutes until the next opening, or -1 when no day is selected. */
    public static int minutesToOpen(int open, int close, boolean[] days, int day, int minute) {
        for (int m = 0; m <= 8 * 1440; m++) {
            int t = minute + m;
            if (isOpen(open, close, days, (day + t / 1440) % 7, t % 1440)) return m;
        }
        return -1;
    }
}
