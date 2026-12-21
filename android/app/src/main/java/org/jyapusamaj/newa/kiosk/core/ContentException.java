package org.jyapusamaj.newa.kiosk.core;

import java.io.IOException;

/** Reasons a package can be refused. The code selects the message shown to staff. */
public final class ContentException extends IOException {
    public enum Code { BAD_SIGNATURE, BAD_MANIFEST, APP_TOO_OLD, MISSING_FILE, HASH_MISMATCH, NO_SPACE, CANCELLED, BUSY, IO, NO_TARGET }

    public final Code code;

    public ContentException(Code code, String detail) {
        super(detail);
        this.code = code;
    }

    public ContentException(Code code, String detail, Throwable cause) {
        super(detail, cause);
        this.code = code;
    }
}
