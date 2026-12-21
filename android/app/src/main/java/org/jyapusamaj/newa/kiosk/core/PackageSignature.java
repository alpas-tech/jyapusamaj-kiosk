package org.jyapusamaj.newa.kiosk.core;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;

/** ECDSA P-256 / SHA-256 signature over the raw bytes of manifest.json. */
public final class PackageSignature {
    private PackageSignature() {}

    /** Reads every PUBLIC KEY block of a PEM text. Several keys allow key rotation. */
    public static List<PublicKey> parsePublicKeys(String pem) throws GeneralSecurityException {
        List<PublicKey> keys = new ArrayList<>();
        String begin = "-----BEGIN PUBLIC KEY-----";
        String end = "-----END PUBLIC KEY-----";
        int at = 0;
        while ((at = pem.indexOf(begin, at)) >= 0) {
            int stop = pem.indexOf(end, at);
            if (stop < 0) break;
            byte[] der = Base64.getMimeDecoder().decode(pem.substring(at + begin.length(), stop).trim());
            keys.add(KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(der)));
            at = stop;
        }
        return keys;
    }

    public static boolean verify(byte[] manifest, byte[] signatureBase64, List<PublicKey> keys) {
        byte[] sig;
        try {
            sig = Base64.getMimeDecoder().decode(new String(signatureBase64, StandardCharsets.US_ASCII).trim());
        } catch (IllegalArgumentException e) {
            return false;
        }
        for (PublicKey k : keys) {
            try {
                Signature s = Signature.getInstance("SHA256withECDSA");
                s.initVerify(k);
                s.update(manifest);
                if (s.verify(sig)) return true;
            } catch (GeneralSecurityException ignored) {
                // wrong key or malformed signature: try the next key
            }
        }
        return false;
    }
}
