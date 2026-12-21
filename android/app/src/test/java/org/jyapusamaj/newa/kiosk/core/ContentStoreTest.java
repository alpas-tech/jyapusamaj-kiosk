package org.jyapusamaj.newa.kiosk.core;

import static org.junit.Assert.*;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.MessageDigest;
import java.security.Signature;
import java.security.spec.ECGenParameterSpec;
import java.util.Base64;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class ContentStoreTest {
    @Rule public TemporaryFolder tmp = new TemporaryFolder();
    private KeyPair keys;
    private File root;
    private long free = Long.MAX_VALUE;

    @Before public void setUp() throws Exception {
        keys = newKeys();
        root = new File(tmp.getRoot(), "content");
    }

    private static KeyPair newKeys() throws Exception {
        KeyPairGenerator g = KeyPairGenerator.getInstance("EC");
        g.initialize(new ECGenParameterSpec("secp256r1"));
        return g.generateKeyPair();
    }

    private ContentStore store() {
        return new ContentStore(root, Collections.singletonList(keys.getPublic()), 5, () -> free);
    }

    private static String sha(String s) throws Exception {
        return Io.hex(MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8)));
    }

    private static Map<String, String> files(String... kv) {
        Map<String, String> m = new LinkedHashMap<>();
        for (int i = 0; i < kv.length; i += 2) m.put(kv[i], kv[i + 1]);
        return m;
    }

    private static JSONObject manifest(String version, Map<String, String> files) throws Exception {
        JSONArray a = new JSONArray();
        for (Map.Entry<String, String> e : files.entrySet())
            a.put(new JSONObject().put("path", e.getKey()).put("size", e.getValue().getBytes(StandardCharsets.UTF_8).length).put("sha256", sha(e.getValue())));
        return new JSONObject().put("format", 1).put("product", ContentManifest.PRODUCT).put("version", version)
                .put("minAppVersion", 1).put("files", a).put("coverage", new JSONObject().put("x", 1));
    }

    private File write(JSONObject manifest, Map<String, String> files, KeyPair signer) throws Exception {
        File dir = tmp.newFolder();
        byte[] raw = manifest.toString().getBytes(StandardCharsets.UTF_8);
        Signature s = Signature.getInstance("SHA256withECDSA");
        s.initSign(signer.getPrivate());
        s.update(raw);
        Io.writeAtomic(new File(dir, "manifest.json"), raw);
        Io.writeAtomic(new File(dir, "manifest.sig"), Base64.getEncoder().encodeToString(s.sign()) + "\n");
        for (String body : files.values()) Io.writeAtomic(object(dir, sha(body)), body);
        return dir;
    }

    private File pkg(String version, Map<String, String> files) throws Exception {
        return write(manifest(version, files), files, keys);
    }

    private static File object(File dir, String sha) {
        return new File(dir, "objects/" + sha.substring(0, 2) + "/" + sha);
    }

    private static ContentStore.Source src(File dir) {
        return new ContentStore.DirSource(dir, false);
    }

    private static void refused(ContentStore s, File dir, ContentException.Code code) throws Exception {
        String before = s.activeId();
        try {
            s.install(src(dir), null);
            fail("accepted, expected " + code);
        } catch (ContentException e) {
            assertEquals(e.getMessage(), code, e.code);
        }
        assertEquals(before, s.activeId());
        assertFalse(s.isBusy());
    }

    private static String read(ContentStore s, String path) throws IOException {
        return Io.readText(s.objectFile(s.loadActive().manifest.get(path).sha256));
    }

    private static final Map<String, String> V1 = files("index.html", "one", "data/a.json", "A", "media/big.mp4", "same");
    private static final Map<String, String> V2 = files("index.html", "two", "data/a.json", "A2", "media/big.mp4", "same");

    @Test public void installThenUpdateReusesUnchangedFiles() throws Exception {
        ContentStore s = store();
        assertNull(s.loadActive());
        s.install(src(pkg("1", V1)), null);
        s.confirm(s.activeId());
        assertEquals("one", read(s, "index.html"));

        File p2 = pkg("2", V2);
        assertTrue(object(p2, sha("same")).delete()); // an update package may leave out what the device already has
        s.install(src(p2), null);
        assertEquals("two", read(s, "index.html"));
        assertEquals("same", read(s, "media/big.mp4"));
        assertEquals("1", ContentStore.versionOf(s.previousId()));
        assertTrue(s.isPending());
        assertEquals("two", read(store(), "index.html")); // survives a restart
    }

    @Test public void refusesForeignSignature() throws Exception {
        refused(store(), write(manifest("1", V1), V1, newKeys()), ContentException.Code.BAD_SIGNATURE);
    }

    @Test public void refusesEditedManifest() throws Exception {
        File d = pkg("1", V1);
        File m = new File(d, "manifest.json");
        Io.writeAtomic(m, Io.readText(m).replace("\"version\":\"1\"", "\"version\":\"9\""));
        refused(store(), d, ContentException.Code.BAD_SIGNATURE);
    }

    @Test public void refusesMissingOrEmptySignature() throws Exception {
        File d = pkg("1", V1);
        Io.writeAtomic(new File(d, "manifest.sig"), "");
        refused(store(), d, ContentException.Code.BAD_SIGNATURE);
        assertTrue(new File(d, "manifest.sig").delete());
        refused(store(), d, ContentException.Code.MISSING_FILE);
    }

    @Test public void tamperedFileLeavesTheRunningVersionAlone() throws Exception {
        ContentStore s = store();
        s.install(src(pkg("1", V1)), null);
        s.confirm(s.activeId());
        File d = pkg("2", V2);
        Io.writeAtomic(object(d, sha("two")), "tw0"); // same length
        refused(s, d, ContentException.Code.HASH_MISMATCH);
        Io.writeAtomic(object(d, sha("two")), "two and much more");
        refused(s, d, ContentException.Code.HASH_MISMATCH);
        assertEquals("one", read(s, "index.html"));
        assertFalse(s.isPending());
        assertTrue(object(d, sha("two")).delete());
        refused(s, d, ContentException.Code.MISSING_FILE);
    }

    @Test public void refusesUnsafeManifestsEvenWhenSigned() throws Exception {
        for (String bad : new String[] {"../../config.json", "/etc/passwd", "a/../b", "a\\b", "a//b", ""}) {
            Map<String, String> f = files("index.html", "x", bad, "evil");
            refused(store(), write(manifest("1", f), f, keys), ContentException.Code.BAD_MANIFEST);
        }
        for (String v : new String[] {"../1", "", "a/b", "a..b", "x~y"})
            refused(store(), write(manifest(v, V1), V1, keys), ContentException.Code.BAD_MANIFEST);
        JSONObject dup = manifest("1", V1);
        dup.getJSONArray("files").put(dup.getJSONArray("files").getJSONObject(0));
        refused(store(), write(dup, V1, keys), ContentException.Code.BAD_MANIFEST);
        JSONObject sha = manifest("1", V1);
        sha.getJSONArray("files").getJSONObject(0).put("sha256", "../../../../config.json");
        refused(store(), write(sha, V1, keys), ContentException.Code.BAD_MANIFEST);
        refused(store(), write(manifest("1", files("a", "b")), files("a", "b"), keys), ContentException.Code.BAD_MANIFEST);
        refused(store(), write(manifest("1", V1).put("product", "other"), V1, keys), ContentException.Code.BAD_MANIFEST);
        refused(store(), write(manifest("1", V1).put("minAppVersion", 6), V1, keys), ContentException.Code.APP_TOO_OLD);
    }

    @Test public void refusesWithoutSpace() throws Exception {
        free = 1000;
        refused(store(), pkg("1", V1), ContentException.Code.NO_SPACE);
    }

    @Test public void firstInstallMeasuresTheRealDisk() throws Exception {
        new ContentStore(new File(root, "not/yet/there"), Collections.singletonList(keys.getPublic()), 5, null).install(src(pkg("1", V1)), null);
    }

    @Test public void cancelledImportContinuesLater() throws Exception {
        ContentStore s = store();
        File d = pkg("1", V1);
        try {
            s.install(src(d), (phase, done, total) -> phase != ContentStore.Phase.COPYING || done < total);
            fail();
        } catch (ContentException e) {
            assertEquals(ContentException.Code.CANCELLED, e.code);
        }
        assertNull(s.activeId());
        assertFalse(new File(root, "tmp").exists());
        assertTrue(s.objectFile(sha("one")).exists());
        assertTrue(object(d, sha("one")).delete()); // proves that the stored copy is used
        s.install(src(d), null);
        assertEquals("one", read(s, "index.html"));
    }

    @Test public void consumingSourceDeletesOnlyWhatIsStored() throws Exception {
        File d = pkg("1", V1);
        store().install(new ContentStore.DirSource(d, true), null);
        assertFalse(object(d, sha("one")).exists());
        File bad = pkg("2", V2);
        Io.writeAtomic(object(bad, sha("A2")), "XX");
        try {
            store().install(new ContentStore.DirSource(bad, true), null);
            fail();
        } catch (ContentException e) {
            assertTrue(object(bad, sha("A2")).exists());
        }
    }

    @Test public void silentVersionIsRolledBack() throws Exception {
        ContentStore s = store();
        s.install(src(pkg("1", V1)), null);
        s.confirm(s.activeId());
        s.install(src(pkg("2", V2)), null);
        String bad = s.activeId();
        for (int i = 0; i < ContentStore.MAX_ATTEMPTS; i++) assertFalse(store().beginAttempt()); // counted across restarts
        s = store();
        assertTrue(s.beginAttempt());
        assertEquals("1", ContentStore.versionOf(s.activeId()));
        assertEquals(bad, s.failedId());
        assertFalse(s.isPending());
        assertFalse(s.beginAttempt());
        assertEquals("one", read(s, "index.html"));
    }

    @Test public void heartbeatOfTheOldPageDoesNotConfirmTheNewVersion() throws Exception {
        ContentStore s = store();
        s.install(src(pkg("1", V1)), null);
        String one = s.activeId();
        s.confirm(one);
        s.install(src(pkg("2", V2)), null);
        s.confirm(one);
        assertTrue(s.isPending());
        s.confirm(s.activeId());
        assertFalse(s.isPending());
    }

    @Test public void firstVersionThatFailsLeavesNothingActive() throws Exception {
        ContentStore s = store();
        s.install(src(pkg("1", V1)), null);
        for (int i = 0; i < ContentStore.MAX_ATTEMPTS; i++) s.beginAttempt();
        assertTrue(s.beginAttempt());
        assertNull(s.loadActive());
        assertEquals("1", ContentStore.versionOf(s.previousId()));
    }

    @Test public void manualRollbackAndForward() throws Exception {
        ContentStore s = store();
        s.install(src(pkg("1", V1)), null);
        try {
            s.rollbackManually();
            fail();
        } catch (ContentException e) {
            assertEquals(ContentException.Code.NO_TARGET, e.code);
        }
        s.install(src(pkg("2", V2)), null);
        s.rollbackManually();
        assertEquals("one", read(s, "index.html"));
        assertTrue(s.isPending());
        s.rollbackManually();
        assertEquals("two", read(s, "index.html"));
    }

    @Test public void onlyTwoVersionsAreKept() throws Exception {
        ContentStore s = store();
        s.install(src(pkg("1", V1)), null);
        s.install(src(pkg("2", V2)), null);
        s.install(src(pkg("3", files("index.html", "three", "media/big.mp4", "same"))), null);
        assertFalse(s.objectFile(sha("one")).exists());
        assertTrue(s.objectFile(sha("two")).exists());
        assertTrue(s.objectFile(sha("same")).exists());
        assertEquals(2, new File(root, "versions").list().length);
    }

    @Test public void integrityCheckAndRepair() throws Exception {
        ContentStore s = store();
        File d = pkg("1", V1);
        s.install(src(d), null);
        assertTrue(s.verifyActive(null).ok());
        Files.write(s.objectFile(sha("same")).toPath(), "sAme".getBytes());
        assertTrue(s.objectFile(sha("A")).delete());
        ContentStore.IntegrityReport r = s.verifyActive(null);
        assertEquals(Collections.singletonList("media/big.mp4"), r.corrupt);
        assertEquals(Collections.singletonList("data/a.json"), r.missing);
        s.install(src(d), null); // the same package repairs the damage
        assertTrue(s.verifyActive(null).ok());
        assertNull(s.previousId());
    }

    @Test public void damagedInstalledManifestFallsBack() throws Exception {
        ContentStore s = store();
        s.install(src(pkg("1", V1)), null);
        s.install(src(pkg("2", V2)), null);
        Io.writeAtomic(new File(root, "versions/" + s.activeId() + "/manifest.json"), "{}");
        assertEquals("one", read(store(), "index.html"));
    }

    @Test public void unreadableStateMeansNoContent() throws Exception {
        store().install(src(pkg("1", V1)), null);
        Io.writeAtomic(new File(root, "state.json"), "{\"active\":\"../../x~00000000\"}");
        assertNull(store().activeId());
        Io.writeAtomic(new File(root, "state.json"), "not json");
        assertNull(store().loadActive());
    }

    @Test public void keyRotationAcceptsAnyTrustedKey() throws Exception {
        KeyPair other = newKeys();
        String pem = "";
        for (KeyPair k : new KeyPair[] {other, keys})
            pem += "-----BEGIN PUBLIC KEY-----\n" + Base64.getMimeEncoder().encodeToString(k.getPublic().getEncoded()) + "\n-----END PUBLIC KEY-----\n";
        assertEquals(2, PackageSignature.parsePublicKeys(pem).size());
        new ContentStore(root, PackageSignature.parsePublicKeys(pem), 5, () -> free).install(src(pkg("1", V1)), null);
    }

    /** The packager is JavaScript, the verifier is Java: this fixture was made by scripts/content-package.mjs. */
    @Test public void acceptsAPackageFromTheRealScript() throws Exception {
        File fixture = new File(getClass().getResource("/js-package/manifest.json").toURI()).getParentFile();
        java.util.List<java.security.PublicKey> k = PackageSignature.parsePublicKeys(Io.readText(new File(fixture, "public.pem")));
        ContentStore s = new ContentStore(root, k, 1, () -> free);
        s.install(src(fixture), null);
        assertTrue(s.verifyActive(null).ok());
        assertNotNull(s.loadActive().manifest.get("index.html"));
        assertNull(s.loadActive().manifest.get("sw.js"));
    }
}
