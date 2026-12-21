package org.jyapusamaj.newa.kiosk.core;

import java.io.IOException;
import java.io.InputStream;

/**
 * Body stream for a 206 answer given to WebView.shouldInterceptRequest.
 *
 * <p>Chromium's WebView reads the Range request header itself and calls {@code available()} and {@code skip(start)} on the
 * stream it receives, so it expects a stream of the WHOLE file. A stream that has already been moved to the offset would be
 * moved twice, which breaks seeking. This class copes with both behaviours: if the reader skips first we follow it, and if
 * it reads straight away we move to the start of the range ourselves.
 */
public final class RangeStream extends InputStream {
    private final InputStream in;
    private final long size;
    private final long start;
    private final long end;
    private long pos;
    private boolean positioned;

    public RangeStream(InputStream in, long size, long start, long end) {
        this.in = in;
        this.size = size;
        this.start = start;
        this.end = end;
    }

    @Override public int available() {
        long left = positioned ? end + 1 - pos : size;
        return (int) Math.max(0, Math.min(Integer.MAX_VALUE, left));
    }

    @Override public long skip(long n) throws IOException {
        if (n <= 0) return 0;
        long done = skipRaw(Math.min(n, size - pos));
        if (pos >= start) positioned = true;
        return done;
    }

    private long skipRaw(long n) throws IOException {
        long done = 0;
        while (done < n) {
            long s = in.skip(n - done);
            if (s <= 0) {
                if (in.read() < 0) break;
                s = 1;
            }
            done += s;
        }
        pos += done;
        return done;
    }

    private void position() throws IOException {
        if (!positioned) {
            if (pos < start) skipRaw(start - pos);
            positioned = true;
        }
    }

    @Override public int read() throws IOException {
        position();
        if (pos > end) return -1;
        int b = in.read();
        if (b >= 0) pos++;
        return b;
    }

    @Override public int read(byte[] b, int off, int len) throws IOException {
        if (len == 0) return 0;
        position();
        if (pos > end) return -1;
        int n = in.read(b, off, (int) Math.min(len, end + 1 - pos));
        if (n > 0) pos += n;
        return n;
    }

    @Override public void close() throws IOException {
        in.close();
    }
}
