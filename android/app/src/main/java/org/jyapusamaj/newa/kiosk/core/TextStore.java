package org.jyapusamaj.newa.kiosk.core;

import java.io.File;
import java.io.IOException;

/** A small persistent text value. */
public interface TextStore {
    /** Null when there is no value yet. */
    String load() throws IOException;

    void save(String text) throws IOException;

    static TextStore file(File f) {
        return new TextStore() {
            @Override public String load() throws IOException {
                return f.exists() ? Io.readText(f) : null;
            }

            @Override public void save(String text) throws IOException {
                Io.writeAtomic(f, text);
            }
        };
    }
}
