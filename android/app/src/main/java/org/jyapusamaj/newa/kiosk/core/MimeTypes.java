package org.jyapusamaj.newa.kiosk.core;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

public final class MimeTypes {
    private static final Map<String, String> TYPES = new HashMap<>();

    static {
        String[] t = {
            "html", "text/html", "js", "text/javascript", "mjs", "text/javascript", "css", "text/css",
            "json", "application/json", "svg", "image/svg+xml", "png", "image/png", "jpg", "image/jpeg",
            "jpeg", "image/jpeg", "webp", "image/webp", "avif", "image/avif", "gif", "image/gif", "ico", "image/x-icon",
            "ttf", "font/ttf", "otf", "font/otf", "woff", "font/woff", "woff2", "font/woff2",
            "m4a", "audio/mp4", "aac", "audio/aac", "mp3", "audio/mpeg", "ogg", "audio/ogg", "opus", "audio/ogg",
            "wav", "audio/wav", "mp4", "video/mp4", "m4v", "video/mp4", "webm", "video/webm",
            "vtt", "text/vtt", "txt", "text/plain", "wasm", "application/wasm", "webmanifest", "application/manifest+json",
        };
        for (int i = 0; i < t.length; i += 2) TYPES.put(t[i], t[i + 1]);
    }

    private MimeTypes() {}

    public static String of(String path) {
        int dot = path.lastIndexOf('.');
        String ext = dot < 0 ? "" : path.substring(dot + 1).toLowerCase(Locale.ROOT);
        String t = TYPES.get(ext);
        return t != null ? t : "application/octet-stream";
    }

    /** Charset for text types, null for binary ones. */
    public static String charsetOf(String mime) {
        return mime.startsWith("text/") || mime.equals("application/json") || mime.equals("application/manifest+json")
                || mime.equals("image/svg+xml") ? "utf-8" : null;
    }
}
