package org.jyapusamaj.newa.kiosk.core;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Stores and checks the admin PIN: {@code tag = HMAC(deviceKey, PBKDF2-HMAC-SHA256(pin, salt, iterations))}.
 *
 * <p>The device key lives in the Android Keystore and cannot be exported, so a copied file cannot be attacked off the
 * device. PBKDF2 slows down guessing on the device itself. Attempts are counted BEFORE the PIN is checked.
 */
public final class PinVault {
    public static final int ITERATIONS = 210_000;

    /** Keystore-bound HMAC. */
    public interface DeviceKey {
        byte[] hmac(byte[] data) throws GeneralSecurityException;
    }

    public enum Result { OK, WRONG, LOCKED, ERROR }

    private final TextStore store;
    private final DeviceKey key;
    private final RateLimiter limiter;
    private final int iterations;

    public PinVault(TextStore store, DeviceKey key, RateLimiter limiter) {
        this(store, key, limiter, ITERATIONS);
    }

    PinVault(TextStore store, DeviceKey key, RateLimiter limiter, int iterations) {
        this.store = store;
        this.key = key;
        this.limiter = limiter;
        this.iterations = iterations;
    }

    public boolean isSet() {
        try {
            return store.load() != null;
        } catch (IOException e) {
            return true; // unreadable: fail closed, never offer to create a new PIN
        }
    }

    /** The caller has already checked {@link PinPolicy} and, when a PIN exists, the current PIN. */
    public synchronized void set(char[] pin) throws GeneralSecurityException, IOException {
        if (PinPolicy.check(pin) != PinPolicy.Verdict.OK) throw new IllegalArgumentException("PIN refused by policy");
        byte[] salt = new byte[16];
        new SecureRandom().nextBytes(salt);
        byte[] tag = tag(pin, salt, iterations);
        Base64.Encoder b64 = Base64.getEncoder();
        try {
            store.save(new JSONObject().put("v", 1).put("iterations", iterations)
                    .put("salt", b64.encodeToString(salt)).put("tag", b64.encodeToString(tag)).toString());
        } catch (JSONException e) {
            throw new IOException(e);
        }
        limiter.success();
    }

    public synchronized Result verify(char[] pin) {
        try {
            if (!limiter.beginAttempt()) return Result.LOCKED;
            JSONObject o = new JSONObject(store.load());
            byte[] expected = Base64.getDecoder().decode(o.getString("tag"));
            byte[] actual = tag(pin, Base64.getDecoder().decode(o.getString("salt")), o.getInt("iterations"));
            if (!MessageDigest.isEqual(expected, actual)) return Result.WRONG;
            limiter.success();
            return Result.OK;
        } catch (GeneralSecurityException | IOException | JSONException | RuntimeException e) {
            return Result.ERROR; // fail closed
        }
    }

    public RateLimiter limiter() {
        return limiter;
    }

    private byte[] tag(char[] pin, byte[] salt, int rounds) throws GeneralSecurityException {
        PBEKeySpec spec = new PBEKeySpec(pin, salt, rounds, 256);
        byte[] derived = null;
        try {
            derived = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
            return key.hmac(derived);
        } finally {
            spec.clearPassword();
            if (derived != null) Arrays.fill(derived, (byte) 0);
        }
    }
}
