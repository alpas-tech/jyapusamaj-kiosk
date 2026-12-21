package org.jyapusamaj.newa.kiosk.core;

/** Single-range parser for the HTTP Range header (RFC 9110). Anything malformed or multi-range means "send it all". */
public final class HttpRange {
    public enum Kind { FULL, PARTIAL, UNSATISFIABLE }

    public final Kind kind;
    public final long start;
    /** Inclusive. */
    public final long end;

    private HttpRange(Kind kind, long start, long end) {
        this.kind = kind;
        this.start = start;
        this.end = end;
    }

    public long length() {
        return end - start + 1;
    }

    public static HttpRange parse(String header, long size) {
        HttpRange full = new HttpRange(Kind.FULL, 0, size - 1);
        if (header == null) return full;
        String h = header.trim();
        if (!h.regionMatches(true, 0, "bytes=", 0, 6)) return full;
        String spec = h.substring(6).trim();
        int dash = spec.indexOf('-');
        if (dash < 0 || spec.indexOf(',') >= 0) return full;
        String a = spec.substring(0, dash).trim();
        String b = spec.substring(dash + 1).trim();
        if (!digits(a) || !digits(b) || (a.isEmpty() && b.isEmpty())) return full;
        long start;
        long end;
        if (a.isEmpty()) {
            long suffix = Long.parseLong(b);
            if (suffix == 0 || size == 0) return new HttpRange(Kind.UNSATISFIABLE, 0, -1);
            start = Math.max(0, size - suffix);
            end = size - 1;
        } else {
            start = Long.parseLong(a);
            end = b.isEmpty() ? size - 1 : Long.parseLong(b);
            if (!b.isEmpty() && end < start) return full; // invalid spec: ignore the header
            if (start >= size) return new HttpRange(Kind.UNSATISFIABLE, 0, -1);
            end = Math.min(end, size - 1);
        }
        return new HttpRange(Kind.PARTIAL, start, end);
    }

    private static boolean digits(String s) {
        if (s.length() > 18) return false;
        for (int i = 0; i < s.length(); i++) if (s.charAt(i) < '0' || s.charAt(i) > '9') return false;
        return true;
    }
}
