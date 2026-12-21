package org.jyapusamaj.newa.kiosk.core;

/** Strict validation of the relative paths used in requests and in package manifests. */
public final class SafePath {
    private static final int MAX = 512;

    private SafePath() {}

    /** True for a plain relative path such as {@code media/films/en/x.mp4}. No traversal, no odd separators. */
    public static boolean isSafe(String p) {
        if (p == null || p.isEmpty() || p.length() > MAX) return false;
        for (int i = 0; i < p.length(); i++) {
            char c = p.charAt(i);
            if (c < 0x20 || c == 0x7f || c == '\\' || c == ':' || c == '%') return false;
        }
        for (String seg : p.split("/", -1)) {
            if (seg.isEmpty() || seg.equals(".") || seg.equals("..")) return false;
        }
        return true;
    }

    /** Maps an already-decoded URL path to a relative path, or null when it must be refused. */
    public static String fromUrlPath(String urlPath) {
        if (urlPath == null || urlPath.isEmpty() || urlPath.equals("/")) return "index.html";
        if (urlPath.charAt(0) != '/') return null;
        String rel = urlPath.substring(1);
        if (rel.endsWith("/")) rel += "index.html";
        return isSafe(rel) ? rel : null;
    }
}
