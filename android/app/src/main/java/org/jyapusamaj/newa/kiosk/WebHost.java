package org.jyapusamaj.newa.kiosk;

import android.annotation.SuppressLint;
import android.content.Context;
import android.content.pm.PackageInfo;
import android.graphics.Bitmap;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Build;
import android.os.Message;
import android.view.View;
import android.webkit.ConsoleMessage;
import android.webkit.GeolocationPermissions;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.SslErrorHandler;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebViewRenderProcess;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONObject;

/** One locked-down WebView showing one version of the content. It is thrown away and rebuilt after any trouble. */
final class WebHost {
    /** Vite's default build target. Older WebViews cannot run the visitor app. */
    static final int MIN_WEBVIEW = 87;

    interface Listener extends Bridge.Host {
        void onRendererGone(boolean crashed);
    }

    final WebView view;
    private final App app;
    private final Bridge bridge;
    private boolean dead;
    private int consoleErrors;
    private final Set<String> notFound = new HashSet<>();

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    WebHost(Context ctx, App app, ContentServer server, String contentVersion, Listener listener) {
        this.app = app;
        view = new WebView(ctx);
        view.setBackgroundColor(Ui.BLACK);
        view.setOverScrollMode(View.OVER_SCROLL_NEVER);
        view.setLongClickable(true);
        view.setOnLongClickListener(v -> true); // no text selection, no context menu
        view.setHapticFeedbackEnabled(false);
        view.setDownloadListener((url, agent, disposition, mime, length) -> app.log.add("WARN", "web", "download blocked"));

        WebSettings s = view.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setBlockNetworkLoads(true);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setTextZoom(100);
        s.setSafeBrowsingEnabled(false); // it would need the network

        ServiceWorkerController sw = ServiceWorkerController.getInstance();
        sw.getServiceWorkerWebSettings().setBlockNetworkLoads(true);
        sw.setServiceWorkerClient(new ServiceWorkerClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebResourceRequest request) {
                return server.handle(request);
            }
        });

        bridge = new Bridge(app, contentVersion, listener);
        view.addJavascriptInterface(bridge, "NewaKiosk");
        view.setWebViewClient(new Client(server, listener));
        view.setWebChromeClient(new Chrome());
        view.clearCache(true); // the same path may have other content after an update
        view.loadUrl(ContentServer.ORIGIN + "/");
    }

    /** Sends a CustomEvent to the page. */
    void dispatch(String event) {
        if (!dead) view.evaluateJavascript("window.dispatchEvent(new CustomEvent(" + JSONObject.quote(event) + "))", null);
    }

    void pause() {
        dispatch("newa:pause");
        // Give the page a moment to stop its sound before it is frozen.
        app.main.postDelayed(pauseView, 400);
    }

    private final Runnable pauseView = this::freeze;

    private void freeze() {
        if (!dead) view.onPause();
    }

    void resume() {
        app.main.removeCallbacks(pauseView);
        if (dead) return;
        view.onResume();
        dispatch("newa:resume");
    }

    /**
     * Ends a page process that no longer answers. All WebViews of an app share one process, so a page stuck in an endless
     * loop would also block its replacement. Returns false before Android 10, where only an app restart helps.
     */
    boolean killRenderer() {
        dead = true; // the callback below then stays quiet
        if (Build.VERSION.SDK_INT < 29) return false;
        WebViewRenderProcess p = view.getWebViewRenderProcess();
        return p != null && p.terminate();
    }

    boolean isDead() {
        return dead;
    }

    void destroy() {
        dead = true;
        bridge.detach();
        app.main.removeCallbacks(pauseView);
        view.stopLoading();
        view.removeJavascriptInterface("NewaKiosk");
        view.destroy();
    }

    static String webViewVersion() {
        PackageInfo p = WebView.getCurrentWebViewPackage();
        return p == null ? null : p.versionName;
    }

    static boolean webViewTooOld() {
        String v = webViewVersion();
        if (v == null) return true;
        try {
            return Integer.parseInt(v.split("\\.")[0]) < MIN_WEBVIEW;
        } catch (NumberFormatException e) {
            return false; // unusual vendor version name
        }
    }

    private final class Client extends WebViewClient {
        private final ContentServer server;
        private final Listener listener;

        Client(ContentServer server, Listener listener) {
            this.server = server;
            this.listener = listener;
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
            return server.handle(req);
        }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (ContentServer.isOurs(u)) return false;
            app.log.add("WARN", "web", "blocked navigation to " + u.getScheme() + "://" + u.getHost());
            return true;
        }

        @Override public void onPageStarted(WebView v, String url, Bitmap icon) {
            consoleErrors = 0;
        }

        @Override public void onReceivedError(WebView v, WebResourceRequest req, WebResourceError err) {
            if (req.isForMainFrame()) app.log.add("ERROR", "web", "page did not load: " + err.getErrorCode() + " " + err.getDescription());
        }

        @Override public void onReceivedHttpError(WebView v, WebResourceRequest req, WebResourceResponse res) {
            String path = req.getUrl().getPath();
            if (res.getStatusCode() == 404 && !"/sw.js".equals(path) && !"/favicon.ico".equals(path)
                    && notFound.size() < 100 && notFound.add(path)) // each path once per page
                app.log.add("WARN", "web", "not found: " + path);
        }

        @Override public void onReceivedSslError(WebView v, SslErrorHandler h, SslError e) {
            h.cancel();
        }

        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            if (dead) return true;
            dead = true;
            listener.onRendererGone(d.didCrash());
            return true; // keep the app alive; the activity builds a new WebView
        }
    }

    private final class Chrome extends WebChromeClient {
        @Override public boolean onConsoleMessage(ConsoleMessage m) {
            if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR && consoleErrors++ < 30)
                app.log.add("ERROR", "console", m.message() + " (" + m.sourceId() + ":" + m.lineNumber() + ")");
            return !BuildConfig.DEBUG;
        }

        @Override public boolean onCreateWindow(WebView v, boolean dialog, boolean gesture, Message result) {
            return false;
        }

        @Override public boolean onJsAlert(WebView v, String url, String message, JsResult r) {
            r.cancel();
            return true;
        }

        @Override public boolean onJsConfirm(WebView v, String url, String message, JsResult r) {
            r.cancel();
            return true;
        }

        @Override public boolean onJsPrompt(WebView v, String url, String message, String def, JsPromptResult r) {
            r.cancel();
            return true;
        }

        @Override public boolean onJsBeforeUnload(WebView v, String url, String message, JsResult r) {
            r.confirm();
            return true;
        }

        @Override public void onPermissionRequest(PermissionRequest r) {
            r.deny();
        }

        @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
            cb.invoke(origin, false, false);
        }

        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            cb.onReceiveValue(null);
            return true;
        }
    }
}
