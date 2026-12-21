package org.jyapusamaj.newa.kiosk.core;

import static org.junit.Assert.*;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import org.junit.Test;

public class WebServingTest {
    private static void range(String h, long size, HttpRange.Kind kind, long start, long end) {
        HttpRange r = HttpRange.parse(h, size);
        assertEquals(h, kind, r.kind);
        if (kind == HttpRange.Kind.PARTIAL) {
            assertEquals(h, start, r.start);
            assertEquals(h, end, r.end);
        }
    }

    @Test public void ranges() {
        range("bytes=0-", 100, HttpRange.Kind.PARTIAL, 0, 99);
        range("bytes=10-19", 100, HttpRange.Kind.PARTIAL, 10, 19);
        range("bytes=10-500", 100, HttpRange.Kind.PARTIAL, 10, 99);
        range("bytes=-20", 100, HttpRange.Kind.PARTIAL, 80, 99);
        range("bytes=-500", 100, HttpRange.Kind.PARTIAL, 0, 99);
        range("Bytes=99-99", 100, HttpRange.Kind.PARTIAL, 99, 99);
        range("bytes=100-", 100, HttpRange.Kind.UNSATISFIABLE, 0, 0);
        range("bytes=-0", 100, HttpRange.Kind.UNSATISFIABLE, 0, 0);
        range("bytes=0-", 0, HttpRange.Kind.UNSATISFIABLE, 0, 0);
        for (String h : new String[] {null, "", "bytes=", "bytes=-", "bytes=a-b", "bytes=5-2", "bytes=0-1,5-6", "items=0-1",
            "bytes=99999999999999999999-"})
            range(h, 100, HttpRange.Kind.FULL, 0, 0);
        assertEquals(3_000_000_000L, HttpRange.parse("bytes=3000000000-", 5_000_000_000L).start);
    }

    private static final byte[] DATA = new byte[1000];
    static {
        for (int i = 0; i < DATA.length; i++) DATA[i] = (byte) (i * 7);
    }

    private static byte[] want(int a, int b) {
        return java.util.Arrays.copyOfRange(DATA, a, b + 1);
    }

    @Test public void streamForAReaderThatSkips() throws IOException { // what Chromium does
        RangeStream s = new RangeStream(new ByteArrayInputStream(DATA), 1000, 300, 399);
        assertEquals(1000, s.available());
        long left = 300;
        while (left > 0) left -= s.skip(Math.min(left, 128));
        assertEquals(100, s.available());
        assertArrayEquals(want(300, 399), Io.readAll(s, 5000));
    }

    @Test public void streamForAReaderThatDoesNotSkip() throws IOException {
        assertArrayEquals(want(300, 399), Io.readAll(new RangeStream(new ByteArrayInputStream(DATA), 1000, 300, 399), 5000));
        RangeStream one = new RangeStream(new ByteArrayInputStream(DATA), 1000, 999, 999);
        assertEquals(DATA[999] & 255, one.read());
        assertEquals(-1, one.read());
    }

    @Test public void paths() {
        assertEquals("index.html", SafePath.fromUrlPath("/"));
        assertEquals("data/x.json", SafePath.fromUrlPath("/data/x.json"));
        assertEquals("a/index.html", SafePath.fromUrlPath("/a/"));
        for (String p : new String[] {"/../x", "/a/../../x", "/a/./b", "//etc/passwd", "/a//b", "/a\\..\\b", "/a\0b", "x", "/a%2e%2e/b",
            "/C:/x", "/..", "/a/.."})
            assertNull(p, SafePath.fromUrlPath(p));
        assertFalse(SafePath.isSafe("/abs"));
        assertFalse(SafePath.isSafe(""));
        assertTrue(SafePath.isSafe("media/पाटन.webp"));
    }

    @Test public void mime() {
        assertEquals("text/javascript", MimeTypes.of("assets/a.js"));
        assertEquals("video/mp4", MimeTypes.of("x/Y.MP4"));
        assertEquals("audio/mp4", MimeTypes.of("n.m4a"));
        assertEquals("text/vtt", MimeTypes.of("n.vtt"));
        assertEquals("application/octet-stream", MimeTypes.of("noext"));
        assertEquals("utf-8", MimeTypes.charsetOf("application/json"));
        assertNull(MimeTypes.charsetOf("video/mp4"));
    }
}
