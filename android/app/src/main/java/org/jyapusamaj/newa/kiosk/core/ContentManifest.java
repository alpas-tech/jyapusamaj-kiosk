package org.jyapusamaj.newa.kiosk.core;

import java.nio.charset.StandardCharsets;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Parsed and validated manifest.json of a content package. The caller checks the signature first. */
public final class ContentManifest {
    public static final int FORMAT = 1;
    public static final String PRODUCT = "org.jyapusamaj.newa.content";
    private static final int MAX_FILES = 200_000;

    public static final class Entry {
        public final String path;
        public final long size;
        public final String sha256;

        Entry(String path, long size, String sha256) {
            this.path = path;
            this.size = size;
            this.sha256 = sha256;
        }
    }

    public final String version;
    public final String created;
    public final int minAppVersion;
    public final long totalBytes;
    /** Free-form research, translation, narration and media figures shown in the admin dashboard. */
    public final JSONObject coverage;
    private final Map<String, Entry> files;

    private ContentManifest(String version, String created, int minApp, long total, JSONObject coverage, Map<String, Entry> files) {
        this.version = version;
        this.created = created;
        this.minAppVersion = minApp;
        this.totalBytes = total;
        this.coverage = coverage;
        this.files = files;
    }

    public Entry get(String path) {
        return files.get(path);
    }

    public Collection<Entry> entries() {
        return files.values();
    }

    /** One entry per distinct file content; packages store every content once. */
    public Map<String, Entry> objects() {
        Map<String, Entry> m = new LinkedHashMap<>();
        for (Entry e : files.values()) m.putIfAbsent(e.sha256, e);
        return m;
    }

    public static boolean validVersion(String v) {
        return v != null && v.matches("[A-Za-z0-9][A-Za-z0-9._-]{0,63}") && !v.contains("..");
    }

    public static ContentManifest parse(byte[] raw) throws ContentException {
        try {
            JSONObject o = new JSONObject(new String(raw, StandardCharsets.UTF_8));
            if (o.getInt("format") != FORMAT) throw bad("unsupported format " + o.getInt("format"));
            if (!PRODUCT.equals(o.getString("product"))) throw bad("not a NEWA content package");
            String version = o.getString("version");
            if (!validVersion(version)) throw bad("invalid version");
            int minApp = o.getInt("minAppVersion");
            JSONArray arr = o.getJSONArray("files");
            if (arr.length() == 0 || arr.length() > MAX_FILES) throw bad("invalid number of files");
            Map<String, Entry> files = new LinkedHashMap<>(arr.length() * 2);
            Map<String, Long> sizes = new HashMap<>(arr.length() * 2);
            long total = 0;
            for (int i = 0; i < arr.length(); i++) {
                JSONObject f = arr.getJSONObject(i);
                String path = f.getString("path");
                long size = f.getLong("size");
                String sha = f.getString("sha256");
                if (!SafePath.isSafe(path)) throw bad("unsafe path in manifest");
                if (size < 0 || size > (1L << 40)) throw bad("invalid size: " + path);
                if (!sha.matches("[0-9a-f]{64}")) throw bad("invalid sha256: " + path);
                Long same = sizes.putIfAbsent(sha, size);
                if (same != null && same != size) throw bad("two sizes for one hash: " + path);
                if (files.put(path, new Entry(path, size, sha)) != null) throw bad("duplicate path: " + path);
                total += size;
            }
            if (!files.containsKey("index.html")) throw bad("index.html is missing");
            JSONObject cov = o.optJSONObject("coverage");
            return new ContentManifest(version, o.optString("created"), minApp, total, cov != null ? cov : new JSONObject(), files);
        } catch (JSONException e) {
            throw bad("manifest is not valid JSON");
        }
    }

    private static ContentException bad(String why) {
        return new ContentException(ContentException.Code.BAD_MANIFEST, why);
    }
}
