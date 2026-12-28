package org.jyapusamaj.newa.kiosk;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Environment;
import android.os.SystemClock;
import android.os.storage.StorageManager;
import android.os.storage.StorageVolume;
import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import org.jyapusamaj.newa.kiosk.core.ContentException;
import org.jyapusamaj.newa.kiosk.core.ContentStore;
import org.jyapusamaj.newa.kiosk.core.Io;

/** Long content jobs. They belong to the process, so they go on when the admin session times out. */
public final class ContentTasks {
    public enum Kind { IMPORT, VERIFY }

    /** A package found on a USB drive or in the adb folder. */
    public static final class Found {
        public File dir;
        public boolean incoming;
        public String version = "";
        public long bytes;
        public ContentException.Code problem;
    }

    public static final class Status {
        public Kind kind;
        public ContentStore.Phase phase = ContentStore.Phase.CHECKING;
        public long done;
        public long total;
        public volatile boolean running;
        /** Null after success. */
        public ContentException.Code error;
        public String detail = "";
        public ContentStore.IntegrityReport report;
    }

    private final App app;
    private volatile Status status;
    private volatile boolean cancel;
    private volatile int generation;
    private long lastTell;

    ContentTasks(App app) {
        this.app = app;
    }

    public Status status() {
        return status;
    }

    public boolean running() {
        Status s = status;
        return s != null && s.running;
    }

    /** Changes whenever the page has to be loaded again from other content. */
    public int generation() {
        return generation;
    }

    public void contentChanged() {
        generation++;
    }

    public void cancel() {
        cancel = true;
    }

    public void startImport(Found f) {
        start(Kind.IMPORT, s -> {
            app.refreshStoreLocation();
            ContentStore.Loaded l = app.store.install(new ContentStore.DirSource(f.dir, f.incoming), progress(s));
            app.markAdopted(); // installed by this app: every file was checked
            if (f.incoming) Io.deleteTree(f.dir);
            s.detail = l.manifest.version;
            contentChanged();
            app.log.add("INFO", "content", "installed " + l.manifest.version);
        });
    }

    public void startVerify() {
        start(Kind.VERIFY, s -> {
            s.report = app.store.verifyActive(progress(s));
            app.log.add(s.report.ok() ? "INFO" : "ERROR", "content", "integrity check: " + s.report.checked + " files, "
                    + s.report.missing.size() + " missing, " + s.report.corrupt.size() + " damaged");
        });
    }

    private interface Job {
        void run(Status s) throws IOException;
    }

    private synchronized void start(Kind kind, Job job) {
        if (running()) return;
        Status s = new Status();
        s.kind = kind;
        s.running = true;
        status = s;
        cancel = false;
        new Thread(() -> {
            try {
                job.run(s);
            } catch (ContentException e) {
                s.error = e.code;
                s.detail = e.getMessage();
            } catch (IOException | RuntimeException e) {
                s.error = ContentException.Code.IO;
                s.detail = String.valueOf(e.getMessage());
            }
            if (s.error != null) app.log.add("ERROR", "content", kind + " stopped: " + s.error + " " + s.detail);
            s.running = false;
        }, "newa-content").start();
    }

    private ContentStore.Progress progress(Status s) {
        return (phase, done, total) -> {
            long now = SystemClock.elapsedRealtime();
            if (now - lastTell > 100 || done == total) {
                lastTell = now;
                s.phase = phase;
                s.done = done;
                s.total = total;
            }
            return !cancel;
        };
    }

    // ---- finding packages -----------------------------------------------------------------------------------------

    /** The app's own folder on shared storage. It needs no permission; use it when All files access is not available. */
    public File incomingDir() {
        return app.getExternalFilesDir("incoming");
    }

    /** Reading a USB drive needs "All files access" on Android 11+, the storage permission before that. */
    public boolean canReadUsb() {
        if (Build.VERSION.SDK_INT >= 30) return Environment.isExternalStorageManager();
        return app.checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED;
    }

    public List<File> usbRoots() {
        List<File> out = new ArrayList<>();
        StorageManager sm = (StorageManager) app.getSystemService(Context.STORAGE_SERVICE);
        for (StorageVolume v : sm.getStorageVolumes()) {
            if (v.isPrimary() || !v.isRemovable()) continue;
            File d = null;
            if (Build.VERSION.SDK_INT >= 30) d = v.getDirectory();
            if (d == null && v.getUuid() != null) d = new File("/storage/" + v.getUuid());
            if (d != null) out.add(d);
        }
        return out;
    }

    /** Checks signatures, so call it on a worker thread. */
    public List<Found> find() {
        List<Found> out = new ArrayList<>();
        File inc = incomingDir();
        if (inc != null) scan(inc, true, out);
        if (canReadUsb()) {
            scan(Environment.getExternalStorageDirectory(), true, out); // adb push newa-content-... /sdcard/
            for (File root : usbRoots()) scan(root, false, out);
        }
        return out;
    }

    private void scan(File root, boolean incoming, List<Found> out) {
        File[] dirs = root.listFiles(f -> f.isDirectory() && f.getName().startsWith("newa-content"));
        if (dirs == null) return;
        for (File d : dirs) {
            Found f = new Found();
            f.dir = d;
            f.incoming = incoming;
            try {
                ContentStore.Loaded l = app.store.inspect(new ContentStore.DirSource(d, false));
                f.version = l.manifest.version;
                f.bytes = l.manifest.totalBytes;
                if (l.manifest.minAppVersion > BuildConfig.VERSION_CODE) f.problem = ContentException.Code.APP_TOO_OLD;
            } catch (ContentException e) {
                f.problem = e.code;
            } catch (IOException e) {
                f.problem = ContentException.Code.IO;
            }
            out.add(f);
        }
    }
}
