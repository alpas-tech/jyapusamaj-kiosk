package org.jyapusamaj.newa.kiosk.core;

import static org.junit.Assert.*;

import java.io.File;
import java.util.List;
import org.json.JSONObject;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class KioskLogicTest {
    @Rule public TemporaryFolder tmp = new TemporaryFolder();

    // ---- schedule
    private static final boolean[] NOT_SAT = {true, true, true, true, true, true, false};

    @Test public void openingHours() {
        assertFalse(Schedule.isOpen(540, 1020, NOT_SAT, 1, 539));
        assertTrue(Schedule.isOpen(540, 1020, NOT_SAT, 1, 540));
        assertTrue(Schedule.isOpen(540, 1020, NOT_SAT, 1, 1019));
        assertFalse(Schedule.isOpen(540, 1020, NOT_SAT, 1, 1020));
        assertFalse(Schedule.isOpen(540, 1020, NOT_SAT, 6, 600));
        assertTrue(Schedule.isOpen(600, 600, NOT_SAT, 0, 0));
    }

    @Test public void overnightOpeningBelongsToTheEveningBefore() {
        assertTrue(Schedule.isOpen(1200, 120, NOT_SAT, 5, 1300));  // Friday evening
        assertTrue(Schedule.isOpen(1200, 120, NOT_SAT, 6, 60));    // Saturday 01:00
        assertFalse(Schedule.isOpen(1200, 120, NOT_SAT, 6, 1300)); // Saturday evening
        assertFalse(Schedule.isOpen(1200, 120, NOT_SAT, 0, 60));
    }

    @Test public void scheduleText() {
        assertEquals(545, Schedule.parse("09:05"));
        assertEquals("09:05", Schedule.format(545));
        for (String s : new String[] {null, "", "9:05", "24:00", "12:60", "ab:cd"}) assertEquals(-1, Schedule.parse(s));
        assertEquals(2280, Schedule.minutesToOpen(540, 1020, NOT_SAT, 5, 1140)); // Friday 19:00 to Sunday 09:00
        assertEquals(-1, Schedule.minutesToOpen(540, 1020, new boolean[7], 5, 1140));
    }

    // ---- configuration
    @Test public void packLanguagesAreAccepted() throws Exception {
        assertEquals("zh-Hans", KioskConfig.fromJson("{\"defaultLang\":\"zh-Hans\"}").defaultLang);
        assertEquals("ja", KioskConfig.fromJson("{\"defaultLang\":\"ja\"}").defaultLang);
        assertEquals("new", KioskConfig.fromJson("{\"defaultLang\":\"<script>\"}").defaultLang);
        assertEquals("new", KioskConfig.fromJson("{}").defaultLang);
    }
    @Test public void configIsClamped() throws Exception {
        KioskConfig c = KioskConfig.fromJson("{\"volume\":500,\"maxVolume\":70,\"idleSeconds\":1,\"warnSeconds\":900,\"defaultLang\":\"../en\","
                + "\"orientation\":\"up\",\"quality\":7,\"theme\":\"neon\",\"brightness\":1,\"attract\":{\"sources\":[\"nope\"],\"volume\":99,\"secondsPerItem\":-4},"
                + "\"accessibility\":{\"textScale\":9},\"schedule\":{\"enabled\":true,\"open\":\"25:00\",\"days\":[9,-1]}}");
        assertEquals(70, c.volume);
        assertEquals(70, c.attractVolume);
        assertEquals(30, c.idleSeconds);
        assertEquals(20, c.warnSeconds);
        assertEquals("new", c.defaultLang);
        assertEquals("landscape", c.orientation);
        assertEquals("balanced", c.quality);
        assertEquals("day", c.theme);
        assertEquals(5, c.brightness);
        assertTrue(c.attractSources[1]);
        assertEquals(4, c.attractSeconds);
        assertEquals(1.3, c.textScale, 0);
        assertEquals("09:00", c.open);
        assertFalse("no opening day would close the kiosk for ever", c.scheduleEnabled);
        assertFalse(c.setupComplete);
    }

    @Test public void configRoundTrip() throws Exception {
        KioskConfig c = new KioskConfig();
        c.deviceName = "  Lobby\n1 ";
        c.orientation = "reverse-portrait";
        c.days = NOT_SAT.clone();
        c.scheduleEnabled = true;
        c.textScale = 1.15;
        c.attractSources = new boolean[] {true, false, true};
        c.setupComplete = true;
        c.normalize();
        KioskConfig d = c.copy();
        assertEquals("Lobby 1", d.deviceName);
        assertEquals(c.toJson(), d.toJson());
        JSONObject w = d.toWeb("1.0", "2026.1");
        assertEquals("portrait", w.getString("orientation"));
        assertEquals("[0,1,2,3,4,5]", w.getJSONObject("schedule").getJSONArray("days").toString());
        assertEquals("[\"videos\",\"features\"]", w.getJSONObject("attract").getJSONArray("sources").toString());
        assertEquals("2026.1", w.getString("contentVersion"));
        for (String secret : new String[] {"setupComplete", "pin", "basicMode", "adminLang"}) assertFalse(secret, w.has(secret));
    }

    // ---- watchdog
    @Test public void watchdogReloadsThenRestarts() {
        Watchdog w = new Watchdog();
        w.loading(0);
        assertEquals(Watchdog.Action.NONE, w.tick(Watchdog.FIRST_MS - 1));
        assertEquals(Watchdog.Action.RELOAD, w.tick(Watchdog.FIRST_MS));
        assertEquals(Watchdog.Action.NONE, w.tick(Watchdog.FIRST_MS + 1));
        w.loading(100_000);
        w.beat(101_000); // one heartbeat is no proof
        assertEquals(Watchdog.Action.RESTART, w.tick(101_000 + Watchdog.GAP_MS));
    }

    @Test public void healthyPageClearsStrikesAndPauseIsQuiet() {
        Watchdog w = new Watchdog();
        w.loading(0);
        w.tick(Watchdog.FIRST_MS);
        w.loading(50_000);
        for (int i = 1; i <= 3; i++) w.beat(50_000 + i * 5000);
        assertTrue(w.proved());
        w.pause();
        assertEquals(Watchdog.Action.NONE, w.tick(10_000_000));
        w.resume(10_000_000);
        assertEquals(Watchdog.Action.NONE, w.tick(10_000_000 + Watchdog.GAP_MS - 1));
        assertEquals(Watchdog.Action.RELOAD, w.tick(10_000_000 + Watchdog.GAP_MS));
    }

    // ---- crash loop
    @Test public void crashLoopBacksOffAndEndsOnTheSafeScreen() {
        Fakes.Clock k = new Fakes.Clock();
        Fakes.Mem m = new Fakes.Mem();
        long last = -1;
        for (int i = 0; i < 4; i++) {
            CrashLoop c = new CrashLoop(m, k); // a new process each time
            c.record();
            assertFalse(c.safeMode());
            assertTrue(c.restartDelayMs() > last);
            last = c.restartDelayMs();
            k.now += 5000;
        }
        CrashLoop c = new CrashLoop(m, k);
        c.record();
        assertTrue(new CrashLoop(m, k).safeMode());
        assertEquals(60_000, c.safeRetryMs());
        c.retry();
        assertFalse(c.safeMode());
        c.record();
        assertTrue(c.safeMode());
        assertEquals(120_000, c.safeRetryMs());
        c.healthy();
        assertEquals(0, c.restartDelayMs());
    }

    @Test public void oldCrashesAndRebootsAreForgotten() {
        Fakes.Clock k = new Fakes.Clock();
        Fakes.Mem m = new Fakes.Mem();
        CrashLoop c = new CrashLoop(m, k);
        for (int i = 0; i < 20; i++) {
            c.record();
            k.now += CrashLoop.WINDOW_MS + 1;
        }
        assertFalse(c.safeMode());
        for (int i = 0; i < 6; i++) c.record();
        assertTrue(c.safeMode());
        k.reboot();
        assertFalse(new CrashLoop(m, k).safeMode());
    }

    // ---- log
    @Test public void logRotatesAndReadsNewestFirst() throws Exception {
        EventLog l = new EventLog(new File(tmp.getRoot(), "l/e.log"), 2000);
        for (int i = 0; i < 200; i++) l.add("INFO", "t", "message " + i + "\nsecond line");
        List<String> t = l.tail(5);
        assertEquals(5, t.size());
        assertTrue(t.get(0).contains("message 199"));
        assertTrue(t.get(0).contains("second line"));
        assertTrue(new File(tmp.getRoot(), "l").listFiles()[0].length() < 4000);
        l.clear();
        assertTrue(l.tail(5).isEmpty());
    }
}
