package org.jyapusamaj.newa.kiosk;

import android.app.Application;
import android.content.Context;
import android.content.Intent;
import android.media.AudioManager;
import android.os.Handler;
import android.os.Looper;
import android.os.Process;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Log;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.PublicKey;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONException;
import org.jyapusamaj.newa.kiosk.core.AdminSession;
import org.jyapusamaj.newa.kiosk.core.ContentStore;
import org.jyapusamaj.newa.kiosk.core.CrashLoop;
import org.jyapusamaj.newa.kiosk.core.EventLog;
import org.jyapusamaj.newa.kiosk.core.Io;
import org.jyapusamaj.newa.kiosk.core.KioskClock;
import org.jyapusamaj.newa.kiosk.core.KioskConfig;
import org.jyapusamaj.newa.kiosk.core.PackageSignature;
import org.jyapusamaj.newa.kiosk.core.PinVault;
import org.jyapusamaj.newa.kiosk.core.RateLimiter;
import org.jyapusamaj.newa.kiosk.core.TextStore;

/** Process-wide state. Everything persistent is in app-private storage and excluded from backup. */
public final class App extends Application {
    private static App instance;

    public final Handler main = new Handler(Looper.getMainLooper());
    /** One worker: PIN checks, content loading and other short jobs. Imports use their own thread. */
    public final ExecutorService worker = Executors.newSingleThreadExecutor(r -> new Thread(r, "newa-worker"));

    public EventLog log;
    public PinVault vault;
    public AdminSession session;
    public CrashLoop crashes;
    public ContentStore store;
    public ContentTasks tasks;
    public KioskPolicy policy;

    private KioskConfig config;
    private volatile int configRevision;
    private TextStore exitStore;
    private volatile String lastBeat = "";
    private volatile long lastBeatAt;

    public static App get() {
        return instance;
    }

    private final KioskClock clock = new KioskClock() {
        @Override public long elapsed() {
            return SystemClock.elapsedRealtime();
        }

        @Override public int bootCount() {
            return Settings.Global.getInt(getContentResolver(), Settings.Global.BOOT_COUNT, -1);
        }
    };

    @Override public void onCreate() {
        super.onCreate();
        instance = this;
        File dir = getNoBackupFilesDir();
        log = new EventLog(new File(getFilesDir(), "logs/events.log"), 512 << 10);
        crashes = new CrashLoop(TextStore.file(new File(dir, "crashes.json")), clock);
        installCrashHandler();
        exitStore = TextStore.file(new File(dir, "kiosk-off"));
        vault = new PinVault(TextStore.file(new File(dir, "pin.json")), new KeystoreHmac(),
                new RateLimiter(TextStore.file(new File(dir, "pin-attempts.json")), clock));
        session = new AdminSession(clock);
        loadConfig();
        store = new ContentStore(new File(getFilesDir(), "content"), trustedKeys(), BuildConfig.VERSION_CODE, null);
        tasks = new ContentTasks(this);
        policy = new KioskPolicy(this);
        log.add("INFO", "app", "started " + BuildConfig.VERSION_NAME + " (" + BuildConfig.VERSION_CODE + "), boot " + clock.bootCount());
    }

    private List<PublicKey> trustedKeys() {
        try (InputStream in = getResources().openRawResource(R.raw.content_signing_public)) {
            return PackageSignature.parsePublicKeys(new String(Io.readAll(in, 1 << 16), StandardCharsets.US_ASCII));
        } catch (IOException | GeneralSecurityException e) {
            log.add("ERROR", "content", "cannot read the package key: " + e);
            return Collections.emptyList(); // no key: every package is refused
        }
    }

    // ---- configuration --------------------------------------------------------------------------------------------

    private File configFile() {
        return new File(getFilesDir(), "config.json");
    }

    private void loadConfig() {
        try {
            config = KioskConfig.fromJson(Io.readText(configFile()));
        } catch (IOException | JSONException e) {
            config = new KioskConfig().normalize();
            // If the settings are lost but a PIN exists, setup was done: never offer the wizard to a visitor.
            config.setupComplete = vault.isSet();
            if (config.setupComplete) log.add("ERROR", "config", "settings unreadable, defaults in use");
        }
    }

    /** A private copy; pass it to {@link #saveConfig} to apply changes. */
    public synchronized KioskConfig config() {
        return config.copy();
    }

    public synchronized void saveConfig(KioskConfig c) {
        String before = config.toJson();
        KioskConfig n = c.copy();
        if (n.toJson().equals(before) && configFile().exists()) return;
        config = n;
        configRevision++;
        try {
            Io.writeAtomic(configFile(), n.toJson());
        } catch (IOException e) {
            log.add("ERROR", "config", "cannot save settings: " + e);
        }
    }

    public int configRevision() {
        return configRevision;
    }

    // ---- kiosk on / off -------------------------------------------------------------------------------------------

    /** Leaving kiosk mode lasts until the next restart of the device, or until staff turn it on again. */
    public boolean kioskOn() {
        try {
            String s = exitStore.load();
            return s == null || !(s.equals("permanent") || s.equals(String.valueOf(clock.bootCount())));
        } catch (IOException e) {
            return true;
        }
    }

    public void setKioskOn(boolean on, boolean permanent) {
        try {
            exitStore.save(on ? "on" : permanent ? "permanent" : String.valueOf(clock.bootCount()));
        } catch (IOException e) {
            log.add("ERROR", "kiosk", "cannot save the kiosk state: " + e);
        }
        log.add("INFO", "kiosk", on ? "kiosk mode on" : permanent ? "device ownership released" : "kiosk mode off until restart");
    }

    // ---- sound ----------------------------------------------------------------------------------------------------

    public void setVolume(int percent) {
        int max = config().maxVolume;
        int p = Math.max(0, Math.min(max, percent));
        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        try {
            int top = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
            am.setStreamVolume(AudioManager.STREAM_MUSIC, Math.round(p / 100f * top), 0);
        } catch (SecurityException e) {
            log.add("WARN", "audio", "volume refused by the system: " + e.getMessage());
        }
    }

    // ---- page health, for the diagnostics screen ------------------------------------------------------------------

    public void noteBeat(String summary) {
        lastBeat = summary;
        lastBeatAt = SystemClock.elapsedRealtime();
    }

    public String lastBeat() {
        return lastBeatAt == 0 ? "-" : lastBeat + " · " + (SystemClock.elapsedRealtime() - lastBeatAt) / 1000 + " s";
    }

    // ---- crashes --------------------------------------------------------------------------------------------------

    private void installCrashHandler() {
        Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
            try {
                StringWriter w = new StringWriter();
                e.printStackTrace(new PrintWriter(w));
                Log.e("newa", "crash", e);
                log.add("ERROR", "crash", t.getName() + ": " + w);
                crashes.record();
                restartIntent();
            } finally {
                Process.killProcess(Process.myPid());
                System.exit(10);
            }
        });
    }

    private void restartIntent() {
        startActivity(new Intent(this, KioskActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK));
    }

    /** Restarts the whole process from a clean state. */
    public void restartApp(String reason) {
        log.add("INFO", "app", "restart: " + reason);
        restartIntent();
        main.postDelayed(() -> {
            Process.killProcess(Process.myPid());
            System.exit(0);
        }, 200);
    }
}
