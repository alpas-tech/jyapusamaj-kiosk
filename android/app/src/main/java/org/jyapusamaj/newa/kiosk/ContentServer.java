package org.jyapusamaj.newa.kiosk;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import org.jyapusamaj.newa.kiosk.core.ContentManifest;
import org.jyapusamaj.newa.kiosk.core.ContentStore;
import org.jyapusamaj.newa.kiosk.core.HttpRange;
import org.jyapusamaj.newa.kiosk.core.MimeTypes;
import org.jyapusamaj.newa.kiosk.core.RangeStream;
import org.jyapusamaj.newa.kiosk.core.SafePath;

/** Answers every request of the page: active content package first, then the files in the APK. Nothing reaches a network. */
final class ContentServer {
    static final String HOST = "appassets.androidplatform.net";
    static final String ORIGIN = "https://" + HOST;

    private static final String CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; "
            + "img-src 'self' data: blob:; media-src 'self' blob: data:; font-src 'self' data:; connect-src 'self' blob: data:; "
            + "worker-src 'self' blob:; object-src 'none'; frame-src 'none'; base-uri 'self'; form-action 'none'";

    private final App app;
    private final AssetManager assets;
    private final ContentStore.Loaded content;

    ContentServer(App app, ContentStore.Loaded content) {
        this.app = app;
        this.assets = app.getAssets();
        this.content = content;
    }

    static boolean isOurs(Uri u) {
        return u != null && "https".equals(u.getScheme()) && HOST.equals(u.getHost()) && (u.getPort() == -1 || u.getPort() == 443)
                && u.getUserInfo() == null;
    }

    WebResourceResponse handle(WebResourceRequest req) {
        Uri u = req.getUrl();
        String scheme = u.getScheme();
        if ("data".equals(scheme) || "blob".equals(scheme)) return null; // resolved inside the page
        if (!isOurs(u)) {
            app.log.add("WARN", "web", "blocked request to another origin: " + scheme + "://" + u.getHost());
            return plain(403, "Forbidden");
        }
        String method = req.getMethod();
        if (!"GET".equals(method) && !"HEAD".equals(method)) return plain(405, "Method Not Allowed");
        String path = SafePath.fromUrlPath(u.getPath());
        if (path == null) return plain(403, "Forbidden");
        if (path.equals("sw.js")) return plain(404, "Not Found"); // a cached copy would hide content updates
        String range = null;
        for (Map.Entry<String, String> h : req.getRequestHeaders().entrySet())
            if ("range".equals(h.getKey().toLowerCase(Locale.ROOT))) range = h.getValue();

        try {
            if (content != null) {
                ContentManifest.Entry e = content.manifest.get(path);
                if (e != null) {
                    File f = app.store.objectFile(e.sha256);
                    if (f.length() == e.size) return body(path, new FileInputStream(f), e.size, range);
                    app.log.add("ERROR", "content", "missing or damaged on storage: " + path);
                }
            }
            InputStream in = assets.open("www/" + path);
            return body(path, in, in.available(), range);
        } catch (IOException e) {
            return plain(404, "Not Found");
        }
    }

    private WebResourceResponse body(String path, InputStream in, long size, String rangeHeader) {
        String mime = MimeTypes.of(path);
        Map<String, String> h = new LinkedHashMap<>();
        h.put("Accept-Ranges", "bytes");
        h.put("X-Content-Type-Options", "nosniff");
        h.put("Cache-Control", "no-cache");
        if (mime.equals("text/html")) h.put("Content-Security-Policy", CSP);
        HttpRange r = HttpRange.parse(rangeHeader, size);
        String charset = MimeTypes.charsetOf(mime);
        switch (r.kind) {
            case UNSATISFIABLE:
                close(in);
                h.put("Content-Range", "bytes */" + size);
                return new WebResourceResponse("text/plain", "utf-8", 416, "Range Not Satisfiable", h, new ByteArrayInputStream(new byte[0]));
            case PARTIAL:
                h.put("Content-Range", "bytes " + r.start + "-" + r.end + "/" + size);
                return new WebResourceResponse(mime, charset, 206, "Partial Content", h, new RangeStream(in, size, r.start, r.end));
            default:
                return new WebResourceResponse(mime, charset, 200, "OK", h, in);
        }
    }

    private static void close(InputStream in) {
        try {
            in.close();
        } catch (IOException ignored) {
            // nothing to do
        }
    }

    static WebResourceResponse plain(int code, String reason) {
        return new WebResourceResponse("text/plain", "utf-8", code, reason, new LinkedHashMap<>(), new ByteArrayInputStream(new byte[0]));
    }
}
