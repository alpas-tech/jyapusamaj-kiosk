package org.jyapusamaj.newa.kiosk;

import android.os.SystemClock;
import android.webkit.JavascriptInterface;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * window.NewaKiosk. These methods run on a WebView thread and may be called by any script in the page, so none of them can
 * unlock anything or tell whether a PIN was right.
 */
public final class Bridge {
    interface Host {
        void onBeat(String route);
        void onRequestAdmin();
        void onSessionReset();
    }

    private final App app;
    private final String contentVersion;
    private final Host host;
    private volatile boolean detached;
    private long logWindow;
    private int logCount;

    Bridge(App app, String contentVersion, Host host) {
        this.app = app;
        this.contentVersion = contentVersion;
        this.host = host;
    }

    /** Calls from a page that has been replaced are ignored. */
    void detach() {
        detached = true;
    }

    private void post(Runnable r) {
        app.main.post(() -> {
            if (!detached) r.run();
        });
    }

    @JavascriptInterface public String getConfig() {
        try {
            return app.config().toWeb(BuildConfig.VERSION_NAME, contentVersion).toString();
        } catch (JSONException e) {
            return "{}";
        }
    }

    @JavascriptInterface public void setVolume(int percent) {
        post(() -> app.setVolume(percent));
    }

    @JavascriptInterface public void heartbeat(String json) {
        if (detached) return;
        String route = "";
        String summary = "";
        if (json != null && json.length() <= 4096) {
            try {
                JSONObject o = new JSONObject(json);
                route = cut(o.optString("route"), 200);
                summary = (route.isEmpty() ? "/" : route) + " · " + (o.optBoolean("playing") ? "playing" : "idle") + " · " + o.optInt("heapMB") + " MB";
            } catch (JSONException ignored) {
                // a heartbeat with a bad body still proves that the page is running
            }
        }
        app.noteBeat(summary);
        String r = route;
        post(() -> host.onBeat(r));
    }

    @JavascriptInterface public void logError(String json) {
        if (json == null || !allowLog()) return;
        app.log.add("ERROR", "page", cut(json, 2000));
    }

    private synchronized boolean allowLog() {
        long now = SystemClock.elapsedRealtime();
        if (now - logWindow > 60_000) {
            logWindow = now;
            logCount = 0;
        }
        return ++logCount <= 30;
    }

    @JavascriptInterface public void requestAdmin() {
        post(host::onRequestAdmin);
    }

    @JavascriptInterface public void sessionReset() {
        post(host::onSessionReset);
    }

    private static String cut(String s, int max) {
        return s.length() > max ? s.substring(0, max) : s;
    }
}
