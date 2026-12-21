package org.jyapusamaj.newa.kiosk.core;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** Plain-text event log with one rotated generation. It never receives PINs or visitor data. */
public final class EventLog {
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    private final File file;
    private final long maxBytes;

    public EventLog(File file, long maxBytes) {
        this.file = file;
        this.maxBytes = maxBytes;
    }

    public synchronized void add(String level, String source, String message) {
        String m = message == null ? "" : message;
        if (m.length() > 4000) m = m.substring(0, 4000) + "…";
        String line = LocalDateTime.now().format(TIME) + " " + level + " [" + source + "] "
                + m.replace("\r", "").replace("\n", "\n    ") + "\n";
        try {
            File dir = file.getParentFile();
            if (!dir.isDirectory() && !dir.mkdirs()) return;
            if (file.length() > maxBytes) {
                File old = old();
                old.delete();
                file.renameTo(old);
            }
            try (FileOutputStream out = new FileOutputStream(file, true)) {
                out.write(line.getBytes(StandardCharsets.UTF_8));
            }
        } catch (IOException ignored) {
            // logging must never break the kiosk
        }
    }

    private File old() {
        return new File(file.getPath() + ".1");
    }

    /** Newest entries first. */
    public synchronized List<String> tail(int max) {
        List<String> out = new ArrayList<>();
        for (File f : new File[] {old(), file}) {
            if (!f.exists()) continue;
            try {
                for (String l : Io.readText(f).split("\n")) {
                    if (l.startsWith("    ") && !out.isEmpty()) out.set(out.size() - 1, out.get(out.size() - 1) + "\n" + l);
                    else if (!l.isEmpty()) out.add(l);
                }
            } catch (IOException ignored) {
                // show what is readable
            }
        }
        Collections.reverse(out);
        return out.size() > max ? new ArrayList<>(out.subList(0, max)) : out;
    }

    public synchronized void clear() {
        file.delete();
        old().delete();
    }
}
