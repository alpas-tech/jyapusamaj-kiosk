package org.jyapusamaj.newa.kiosk.core;

import static org.junit.Assert.*;

import java.util.HashSet;
import java.util.Set;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.Test;

public class PinTest {
    private final Fakes.Clock clock = new Fakes.Clock();
    private final Fakes.Mem pinStore = new Fakes.Mem();
    private final Fakes.Mem limitStore = new Fakes.Mem();

    private static PinVault.DeviceKey key(String k) {
        return data -> {
            Mac m = Mac.getInstance("HmacSHA256");
            m.init(new SecretKeySpec(k.getBytes(), "HmacSHA256"));
            return m.doFinal(data);
        };
    }

    private PinVault vault(String key) {
        return new PinVault(pinStore, key(key), new RateLimiter(limitStore, clock), 1000);
    }

    private static PinPolicy.Verdict check(String s) {
        return PinPolicy.check(s.toCharArray());
    }

    @Test public void policyRefusesTrivialPins() {
        for (String p : new String[] {"000000", "111111", "123456", "654321", "890123", "135791", "123123", "121212", "112233",
            "112211", "1231231", "12341234", "159753", "777777777777", "012345678901", "111222"})
            assertEquals(p, PinPolicy.Verdict.TRIVIAL, check(p));
    }

    @Test public void policyChecksLengthAndDigits() {
        assertEquals(PinPolicy.Verdict.LENGTH, check("48205"));
        assertEquals(PinPolicy.Verdict.LENGTH, check("4820571936482"));
        assertEquals(PinPolicy.Verdict.NOT_DIGITS, check("48a057"));
        assertEquals(PinPolicy.Verdict.NOT_DIGITS, check("४८२०५७"));
        assertEquals(PinPolicy.Verdict.OK, check("482057"));
        assertEquals(PinPolicy.Verdict.OK, check("482057193648"));
    }

    @Test public void rightAndWrongPin() throws Exception {
        PinVault v = vault("a");
        assertFalse(v.isSet());
        v.set("482057".toCharArray());
        assertTrue(v.isSet());
        assertEquals(PinVault.Result.WRONG, v.verify("482058".toCharArray()));
        assertEquals(1, v.limiter().failures());
        assertEquals(PinVault.Result.OK, v.verify("482057".toCharArray()));
        assertEquals(0, v.limiter().failures());
    }

    @Test public void storedFormHasNoPinAndNewSaltEachTime() throws Exception {
        Set<String> seen = new HashSet<>();
        for (int i = 0; i < 3; i++) {
            vault("a").set("482057".toCharArray());
            assertFalse(pinStore.text.contains("482057"));
            assertTrue(seen.add(pinStore.text));
        }
    }

    @Test public void copiedFileIsUselessWithoutTheDeviceKey() throws Exception {
        vault("device-1").set("482057".toCharArray());
        assertEquals(PinVault.Result.WRONG, vault("device-2").verify("482057".toCharArray()));
    }

    @Test public void failsClosed() throws Exception {
        assertEquals(PinVault.Result.ERROR, vault("a").verify("482057".toCharArray())); // no PIN stored
        pinStore.text = "{broken";
        assertTrue(vault("a").isSet());
        assertEquals(PinVault.Result.ERROR, vault("a").verify("482057".toCharArray()));
    }

    @Test(expected = IllegalArgumentException.class) public void vaultRefusesTrivialPin() throws Exception {
        vault("a").set("123456".toCharArray());
    }

    @Test public void defaultIterationsAreHigh() {
        assertTrue(PinVault.ITERATIONS >= 200_000);
    }

    @Test public void lockoutBlocksEvenTheRightPin() throws Exception {
        PinVault v = vault("a");
        v.set("482057".toCharArray());
        for (int i = 0; i < 5; i++) assertEquals(PinVault.Result.WRONG, v.verify("999888".toCharArray()));
        assertEquals(PinVault.Result.LOCKED, v.verify("482057".toCharArray()));
        clock.now += 30_000;
        assertEquals(PinVault.Result.OK, v.verify("482057".toCharArray()));
    }

    @Test public void lockoutGrowsToOneHour() throws Exception {
        RateLimiter l = new RateLimiter(limitStore, clock);
        long[] want = {0, 0, 0, 0, 30_000, 60_000, 300_000, 900_000, 1_800_000, 3_600_000, 3_600_000};
        for (long w : want) {
            assertTrue(l.beginAttempt());
            assertEquals(w, l.remainingMs());
            if (w > 0) assertFalse(l.beginAttempt());
            clock.now += w;
        }
    }

    @Test public void restartOfTheAppKeepsTheLock() throws Exception {
        RateLimiter l = new RateLimiter(limitStore, clock);
        for (int i = 0; i < 5; i++) l.beginAttempt();
        clock.now += 10_000;
        assertEquals(20_000, new RateLimiter(limitStore, clock).remainingMs());
    }

    @Test public void rebootStartsTheLockAgain() throws Exception {
        RateLimiter l = new RateLimiter(limitStore, clock);
        for (int i = 0; i < 6; i++) {
            l.beginAttempt();
            clock.now += l.remainingMs() == 60_000 ? 0 : l.remainingMs();
        }
        clock.now += 59_000;
        clock.reboot();
        RateLimiter after = new RateLimiter(limitStore, clock);
        assertEquals(60_000, after.remainingMs());
        clock.now += 60_000;
        assertEquals(0, after.remainingMs());
        assertEquals(6, after.failures()); // the count survives, so the next failure waits longer
    }

    @Test public void attemptIsCountedBeforeTheCheck() throws Exception {
        vault("a").set("482057".toCharArray());
        PinVault dying = new PinVault(pinStore, d -> { throw new java.security.GeneralSecurityException("power cut"); },
                new RateLimiter(limitStore, clock), 1000);
        dying.verify("482057".toCharArray());
        assertEquals(1, new RateLimiter(limitStore, clock).failures());
    }

    @Test public void damagedLimiterStateLocks() {
        limitStore.text = "garbage";
        assertEquals(3_600_000, new RateLimiter(limitStore, clock).remainingMs());
    }

    @Test public void sessionExpiresAndFreshPinWorksOnce() {
        AdminSession s = new AdminSession(clock);
        assertFalse(s.valid());
        s.begin();
        assertTrue(s.consumeFreshPin());
        assertFalse(s.consumeFreshPin());
        clock.now += AdminSession.IDLE_MS - 1;
        s.touch();
        clock.now += AdminSession.IDLE_MS - 1;
        assertTrue(s.valid());
        clock.now += 1;
        assertFalse(s.valid());
        s.touch();
        assertFalse(s.valid());
        s.begin();
        clock.now += AdminSession.FRESH_MS;
        assertFalse(s.consumeFreshPin());
        s.end();
        assertFalse(s.valid());
    }
}
