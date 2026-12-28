package org.jyapusamaj.newa.kiosk.core;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.PublicKey;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Versioned content on app-private storage.
 *
 * <pre>
 *   objects/ab/abcdef...   file contents, named by SHA-256, shared by all versions
 *   versions/ID/manifest.json + manifest.sig
 *   state.json             which version is active, which is kept for rollback
 *   tmp/                   partial copies, emptied when an import starts
 * </pre>
 *
 * Unchanged files are reused because they have the same hash. An interrupted import leaves only complete, verified objects
 * behind, so repeating it continues where it stopped. Switching version is one atomic rename of state.json.
 */
public final class ContentStore {
    public static final int MAX_ATTEMPTS = 3;
    private static final int MAX_MANIFEST = 64 << 20;
    private static final long SPACE_MARGIN = 200L << 20;

    /** Where a package is read from. */
    public interface Source {
        InputStream openManifest() throws IOException;
        InputStream openSignature() throws IOException;
        /** Throws FileNotFoundException when the package does not carry this object. */
        InputStream openObject(String sha256) throws IOException;
        /** Called once the object is safely stored (used to free the temporary adb folder while importing). */
        void onStored(String sha256);
    }

    public enum Phase { CHECKING, COPYING }

    public interface Progress {
        /** Returns false to cancel. */
        boolean update(Phase phase, long done, long total);
    }

    public interface Space {
        long usableBytes();
    }

    public static final class DirSource implements Source {
        private final File dir;
        private final boolean consume;

        public DirSource(File dir, boolean consume) {
            this.dir = dir;
            this.consume = consume;
        }

        @Override public InputStream openManifest() throws IOException {
            return new FileInputStream(new File(dir, "manifest.json"));
        }

        @Override public InputStream openSignature() throws IOException {
            return new FileInputStream(new File(dir, "manifest.sig"));
        }

        private File object(String sha) {
            return new File(dir, "objects/" + sha.substring(0, 2) + "/" + sha);
        }

        @Override public InputStream openObject(String sha) throws IOException {
            return new FileInputStream(object(sha));
        }

        @Override public void onStored(String sha) {
            if (consume) object(sha).delete();
        }
    }

    /** A manifest whose signature was verified. */
    public static final class Loaded {
        public final String id;
        public final ContentManifest manifest;
        final byte[] raw;
        final byte[] sig;

        Loaded(String id, ContentManifest manifest, byte[] raw, byte[] sig) {
            this.id = id;
            this.manifest = manifest;
            this.raw = raw;
            this.sig = sig;
        }
    }

    public static final class IntegrityReport {
        public int checked;
        public final List<String> missing = new ArrayList<>();
        public final List<String> corrupt = new ArrayList<>();

        public boolean ok() {
            return missing.isEmpty() && corrupt.isEmpty();
        }
    }

    private final File root;
    private final List<PublicKey> keys;
    private final int appVersion;
    private final Space space;
    private final AtomicBoolean busy = new AtomicBoolean();

    private String active;
    private String previous;
    private boolean pending;
    private int attempts;
    private String failedId;
    private String failedReason;

    public ContentStore(File root, List<PublicKey> keys, int appVersion, Space space) {
        this.root = root;
        this.keys = keys;
        this.appVersion = appVersion;
        root.mkdirs(); // a missing folder reports no free space
        this.space = space != null ? space : root::getUsableSpace;
        loadState();
    }

    // ---- state ----------------------------------------------------------------------------------------------------

    private void loadState() {
        try {
            JSONObject o = new JSONObject(Io.readText(new File(root, "state.json")));
            active = id(o, "active");
            previous = id(o, "previous");
            pending = o.optBoolean("pending");
            attempts = o.optInt("attempts");
            failedId = id(o, "failedId");
            failedReason = o.has("failedReason") ? o.getString("failedReason") : null;
        } catch (IOException | JSONException e) {
            active = previous = null; // first start, or unreadable: nothing is trusted
        }
    }

    private static String id(JSONObject o, String key) {
        String v = o.optString(key, "");
        return v.matches("[A-Za-z0-9._-]{1,64}~[0-9a-f]{8}") ? v : null;
    }

    private synchronized void saveState() throws IOException {
        try {
            JSONObject o = new JSONObject();
            o.put("active", active).put("previous", previous).put("pending", pending).put("attempts", attempts);
            o.put("failedId", failedId).put("failedReason", failedReason);
            Io.writeAtomic(new File(root, "state.json"), o.toString());
        } catch (JSONException e) {
            throw new IOException(e);
        }
    }

    public File root() { return root; }
    public synchronized String activeId() { return active; }
    public synchronized String previousId() { return previous; }
    /** True until the active version has proved itself by sending heartbeats. */
    public synchronized boolean isPending() { return pending; }
    public synchronized int attempts() { return attempts; }
    public synchronized String failedId() { return failedId; }
    public synchronized String failedReason() { return failedReason; }
    public boolean isBusy() { return busy.get(); }

    public static String versionOf(String id) {
        return id == null ? null : id.substring(0, id.lastIndexOf('~'));
    }

    // ---- reading --------------------------------------------------------------------------------------------------

    private File versionDir(String id) {
        return new File(root, "versions/" + id);
    }

    public File objectFile(String sha) {
        return new File(root, "objects/" + sha.substring(0, 2) + "/" + sha);
    }

    /** Loads a version and checks its signature again. Returns null when it cannot be trusted. */
    public Loaded load(String id) {
        if (id == null) return null;
        try {
            Loaded l = check(new DirSource(versionDir(id), false));
            return l.id.equals(id) ? l : null;
        } catch (IOException e) {
            return null;
        }
    }

    /** The active version; falls back to the previous one when its manifest is damaged. */
    public synchronized Loaded loadActive() throws IOException {
        if (active == null) return null;
        Loaded l = load(active);
        if (l != null) return l;
        rollback("manifest damaged");
        return load(active);
    }

    private Loaded check(Source src) throws IOException {
        byte[] raw;
        byte[] sig;
        try (InputStream a = src.openManifest(); InputStream b = src.openSignature()) {
            raw = Io.readAll(a, MAX_MANIFEST);
            sig = Io.readAll(b, 4096);
        } catch (FileNotFoundException e) {
            throw new ContentException(ContentException.Code.MISSING_FILE, "manifest.json or manifest.sig is missing", e);
        }
        // Nothing in the manifest is parsed before the signature is known to be good.
        if (!PackageSignature.verify(raw, sig, keys))
            throw new ContentException(ContentException.Code.BAD_SIGNATURE, "signature does not match");
        ContentManifest m = ContentManifest.parse(raw);
        return new Loaded(m.version + "~" + Io.hex(sha256().digest(raw)).substring(0, 8), m, raw, sig);
    }

    /** Signature and manifest check only; used to list packages found on a USB drive. */
    public Loaded inspect(Source src) throws IOException {
        return check(src);
    }

    // ---- import ---------------------------------------------------------------------------------------------------

    /** Verifies and copies a package, then makes it active. On any failure the active version is left as it was. */
    public Loaded install(Source src, Progress progress) throws IOException {
        if (!busy.compareAndSet(false, true)) throw new ContentException(ContentException.Code.BUSY, "another content task is running");
        try {
            File tmp = new File(root, "tmp");
            Io.deleteTree(tmp);
            Loaded pkg = check(src);
            if (pkg.manifest.minAppVersion > appVersion)
                throw new ContentException(ContentException.Code.APP_TOO_OLD, "needs app version code " + pkg.manifest.minAppVersion);

            Map<String, ContentManifest.Entry> objects = pkg.manifest.objects();
            long total = 0;
            for (ContentManifest.Entry e : objects.values()) total += e.size;

            // Files already on the device are hashed again: a damaged one is copied afresh from the package.
            Set<String> have = new HashSet<>();
            long done = 0;
            long needed = 0;
            for (ContentManifest.Entry e : objects.values()) {
                if (matches(objectFile(e.sha256), e, progress, Phase.CHECKING, done, total)) {
                    have.add(e.sha256);
                    src.onStored(e.sha256);
                } else {
                    needed += e.size;
                }
                done += e.size;
            }
            if (needed > 0 && space.usableBytes() < needed + SPACE_MARGIN)
                throw new ContentException(ContentException.Code.NO_SPACE, "needs " + (needed + SPACE_MARGIN) + " bytes free");

            done = 0;
            for (ContentManifest.Entry e : objects.values()) {
                if (have.contains(e.sha256)) continue;
                copy(src, e, tmp, progress, done, needed);
                src.onStored(e.sha256);
                done += e.size;
            }

            File dir = versionDir(pkg.id);
            Io.writeAtomic(new File(dir, "manifest.json"), pkg.raw);
            Io.writeAtomic(new File(dir, "manifest.sig"), pkg.sig);
            Io.syncDir(dir.getParentFile());
            synchronized (this) {
                if (!pkg.id.equals(active)) {
                    previous = active;
                    active = pkg.id;
                }
                pending = true;
                attempts = 0;
                failedId = null;
                failedReason = null;
                saveState();
            }
            collectGarbage();
            return pkg;
        } finally {
            Io.deleteTree(new File(root, "tmp"));
            busy.set(false);
        }
    }

    private void copy(Source src, ContentManifest.Entry e, File tmp, Progress p, long done, long total) throws IOException {
        InputStream in;
        try {
            in = src.openObject(e.sha256);
        } catch (FileNotFoundException x) {
            throw new ContentException(ContentException.Code.MISSING_FILE, "not in the package: " + e.path, x);
        }
        try (InputStream body = in) {
            Files.createDirectories(tmp.toPath());
            File part = new File(tmp, e.sha256);
            MessageDigest md = sha256();
            long n = 0;
            try (FileOutputStream out = new FileOutputStream(part)) {
                byte[] buf = new byte[1 << 17];
                int r;
                while ((r = body.read(buf)) > 0) {
                    n += r;
                    if (n > e.size) break; // longer than signed: stop at once
                    md.update(buf, 0, r);
                    out.write(buf, 0, r);
                    tell(p, Phase.COPYING, done + n, total);
                }
                out.getFD().sync();
            }
            if (n != e.size || !Io.hex(md.digest()).equals(e.sha256))
                throw new ContentException(ContentException.Code.HASH_MISMATCH, "damaged or altered file: " + e.path);
            File target = objectFile(e.sha256);
            Files.createDirectories(target.getParentFile().toPath());
            Files.move(part.toPath(), target.toPath(), StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
        }
    }

    private static boolean matches(File f, ContentManifest.Entry e, Progress p, Phase phase, long done, long total) throws IOException {
        if (!f.isFile() || f.length() != e.size) {
            tell(p, phase, done, total);
            return false;
        }
        MessageDigest md = sha256();
        long n = 0;
        try (InputStream in = new FileInputStream(f)) {
            byte[] buf = new byte[1 << 17];
            int r;
            while ((r = in.read(buf)) > 0) {
                md.update(buf, 0, r);
                n += r;
                tell(p, phase, done + n, total);
            }
        } catch (ContentException x) {
            throw x;
        } catch (IOException x) {
            return false; // unreadable sector: treat as damaged
        }
        return Io.hex(md.digest()).equals(e.sha256);
    }

    private static void tell(Progress p, Phase phase, long done, long total) throws ContentException {
        if (p != null && !p.update(phase, done, total)) throw new ContentException(ContentException.Code.CANCELLED, "cancelled");
    }

    private static MessageDigest sha256() {
        try {
            return MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    // ---- health and rollback --------------------------------------------------------------------------------------

    /** Call before each page load. Returns true when a new version has used up its attempts and was rolled back. */
    public synchronized boolean beginAttempt() throws IOException {
        if (!pending || active == null) return false;
        if (attempts >= MAX_ATTEMPTS) {
            rollback("no heartbeat after " + attempts + " attempts");
            return true;
        }
        attempts++;
        saveState();
        return false;
    }

    /** The page served from version {@code id} is alive: keep it. Heartbeats of an older page do not count. */
    public synchronized void confirm(String id) throws IOException {
        if (!pending || active == null || !active.equals(id)) return;
        pending = false;
        attempts = 0;
        saveState();
    }

    /** Automatic rollback. The failed version stays on disk as "previous" so staff can look at it or try it again. */
    public synchronized void rollback(String reason) throws IOException {
        failedId = active;
        failedReason = reason;
        swap(false);
    }

    /** Rollback chosen by staff. The version we return to has to prove itself again. */
    public synchronized void rollbackManually() throws IOException {
        if (previous == null) throw new ContentException(ContentException.Code.NO_TARGET, "no previous version");
        if (load(previous) == null) throw new ContentException(ContentException.Code.BAD_SIGNATURE, "previous version is damaged");
        failedId = null;
        failedReason = null;
        swap(true);
    }

    private void swap(boolean prove) throws IOException {
        String a = active;
        active = previous;
        previous = a;
        pending = prove && active != null;
        attempts = 0;
        saveState();
    }

    // ---- maintenance ----------------------------------------------------------------------------------------------

    public IntegrityReport verifyActive(Progress progress) throws IOException {
        if (!busy.compareAndSet(false, true)) throw new ContentException(ContentException.Code.BUSY, "another content task is running");
        try {
            IntegrityReport rep = new IntegrityReport();
            Loaded l = load(activeId());
            if (l == null) throw new ContentException(ContentException.Code.BAD_SIGNATURE, "no valid content installed");
            Map<String, ContentManifest.Entry> objects = l.manifest.objects();
            long total = 0;
            for (ContentManifest.Entry e : objects.values()) total += e.size;
            long done = 0;
            for (ContentManifest.Entry e : objects.values()) {
                File f = objectFile(e.sha256);
                if (!f.exists()) rep.missing.add(e.path);
                else if (!matches(f, e, progress, Phase.CHECKING, done, total)) rep.corrupt.add(e.path);
                rep.checked++;
                done += e.size;
            }
            return rep;
        } finally {
            busy.set(false);
        }
    }

    /** Removes what neither the active nor the previous version needs, including leftovers of cancelled imports. */
    public long freeUnused() throws IOException {
        if (!busy.compareAndSet(false, true)) throw new ContentException(ContentException.Code.BUSY, "another content task is running");
        try {
            return collectGarbage();
        } finally {
            busy.set(false);
        }
    }

    private long collectGarbage() {
        Set<String> keepIds = new LinkedHashSet<>();
        synchronized (this) {
            if (active != null) keepIds.add(active);
            if (previous != null) keepIds.add(previous);
        }
        Set<String> keep = new HashSet<>();
        for (String id : keepIds) {
            Loaded l = load(id);
            // A kept version that cannot be read right now: do not delete anything it may still need.
            if (l == null) return 0;
            keep.addAll(l.manifest.objects().keySet());
        }
        for (File v : list(new File(root, "versions"))) if (!keepIds.contains(v.getName())) Io.deleteTree(v);
        long freed = 0;
        for (File d : list(new File(root, "objects"))) {
            for (File f : list(d)) {
                if (!keep.contains(f.getName())) {
                    long n = f.length();
                    if (f.delete()) freed += n;
                }
            }
        }
        return freed;
    }

    private static List<File> list(File dir) {
        File[] f = dir.listFiles();
        if (f == null) return Collections.emptyList();
        List<File> l = new ArrayList<>(f.length);
        Collections.addAll(l, f);
        return l;
    }
}
