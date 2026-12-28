package org.jyapusamaj.newa.kiosk.core;

import java.util.Arrays;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Non-secret settings. Everything read from disk goes through {@link #normalize()}, so values are always in range. */
public final class KioskConfig {
    /** Languages built into every content version. Packs are listed by the signed manifest (coverage.languages). */
    public static final List<String> LANGS = Arrays.asList("new", "ne", "en");
    public static final List<String> SOURCES = Arrays.asList("videos", "photos", "features");
    public static final List<String> QUALITIES = Arrays.asList("high", "balanced", "low");
    /** Starting look of the exhibit; "auto" follows the device clock (Day 06:00 to 18:00). */
    public static final List<String> THEMES = Arrays.asList("day", "dusk", "auto");
    public static final List<String> ORIENTATIONS = Arrays.asList("landscape", "reverse-landscape", "portrait", "reverse-portrait");
    public static final double[] TEXT_SCALES = {1, 1.15, 1.3};

    public String deviceName = "";
    public String location = "";
    public String orientation = "landscape";
    public String defaultLang = "new";
    public int volume = 60;
    public int maxVolume = 80;
    /** Window brightness in percent; -1 leaves the system setting alone. */
    public int brightness = -1;
    public int idleSeconds = 120;
    public int warnSeconds = 15;
    public boolean attractEnabled = true;
    public boolean[] attractSources = {true, true, true};
    public int attractSeconds = 12;
    public boolean attractSound = false;
    public int attractVolume = 30;
    public double textScale = 1;
    public boolean highContrast = false;
    public boolean reducedMotion = false;
    public boolean captions = true;
    public String quality = "balanced";
    public String theme = "day";
    /** Generated media shown to visitors; off by default (real recordings and photographs only). */
    public boolean mediaAmbience = false;
    public boolean mediaCharacters = false;
    public boolean scheduleEnabled = false;
    public String open = "09:00";
    public String close = "17:00";
    public boolean[] days = {true, true, true, true, true, true, true};

    // native only, not sent to the page
    /** Staff-screen languages (Android resources values-XX) and their own names. Nepal Bhasa has no staff translation. */
    public static final String[] ADMIN_LANGS = {"en", "ne", "es", "fr", "it", "pt", "de", "nl", "hi", "ja", "zh-CN", "zh-TW", "ko", "ru", "ar", "th", "vi", "id", "bn"};
    public static final String[] ADMIN_LANG_NAMES = {"English", "नेपाली", "Español", "Français", "Italiano", "Português", "Deutsch", "Nederlands", "हिन्दी", "日本語", "简体中文", "繁體中文", "한국어", "Русский", "العربية", "ไทย", "Tiếng Việt", "Bahasa Indonesia", "বাংলা"};
    public static int adminLangIndex(String l) { for (int i = 0; i < ADMIN_LANGS.length; i++) if (ADMIN_LANGS[i].equals(l)) return i; return -1; }
    public String adminLang = "en";
    public boolean setupComplete = false;
    /** Show the app shell from the APK when no content package is installed. */
    public boolean basicMode = false;

    public KioskConfig normalize() {
        deviceName = clean(deviceName, 60);
        location = clean(location, 80);
        if (!ORIENTATIONS.contains(orientation)) orientation = "landscape";
        // a pack language is only checked for shape here: the page falls back to Nepal Bhasa when the installed content lacks it
        if (defaultLang == null || !defaultLang.matches("[a-z]{2,3}(-[A-Z][a-z]{3})?")) defaultLang = "new";
        maxVolume = clamp(maxVolume, 0, 100);
        volume = clamp(volume, 0, maxVolume);
        brightness = brightness < 0 ? -1 : clamp(brightness, 5, 100);
        idleSeconds = clamp(idleSeconds, 30, 1800);
        warnSeconds = clamp(warnSeconds, 5, Math.min(60, idleSeconds - 10));
        if (attractSources == null || attractSources.length != 3) attractSources = new boolean[] {true, true, true};
        if (!attractSources[0] && !attractSources[1] && !attractSources[2]) attractSources[1] = true;
        attractSeconds = clamp(attractSeconds, 4, 120);
        attractVolume = clamp(attractVolume, 0, maxVolume);
        double best = 1;
        for (double t : TEXT_SCALES) if (Math.abs(t - textScale) < Math.abs(best - textScale)) best = t;
        textScale = best;
        if (!QUALITIES.contains(quality)) quality = "balanced";
        if (!THEMES.contains(theme)) theme = "day";
        if (Schedule.parse(open) < 0) open = "09:00";
        if (Schedule.parse(close) < 0) close = "17:00";
        if (days == null || days.length != 7) days = new boolean[] {true, true, true, true, true, true, true};
        boolean any = false;
        for (boolean d : days) any |= d;
        if (!any) scheduleEnabled = false; // a schedule without days would keep the kiosk closed for ever
        if (adminLangIndex(adminLang) < 0) adminLang = "en";
        return this;
    }

    private static int clamp(int v, int lo, int hi) {
        return Math.max(lo, Math.min(hi, v));
    }

    private static String clean(String s, int max) {
        String t = s == null ? "" : s.replaceAll("\\p{Cntrl}", " ").trim();
        return t.length() > max ? t.substring(0, t.offsetByCodePoints(0, Math.min(max, t.codePointCount(0, t.length())))) : t;
    }

    /** The part of the configuration that the page may read. */
    public JSONObject toWeb(String appVersion, String contentVersion) throws JSONException {
        JSONArray sources = new JSONArray();
        for (int i = 0; i < 3; i++) if (attractSources[i]) sources.put(SOURCES.get(i));
        return new JSONObject()
                .put("appVersion", appVersion).put("contentVersion", contentVersion)
                .put("deviceName", deviceName).put("location", location)
                .put("orientation", orientation.endsWith("portrait") ? "portrait" : "landscape")
                .put("defaultLang", defaultLang).put("volume", volume).put("maxVolume", maxVolume)
                .put("idleSeconds", idleSeconds).put("warnSeconds", warnSeconds)
                .put("attract", new JSONObject().put("enabled", attractEnabled).put("sources", sources)
                        .put("secondsPerItem", attractSeconds).put("sound", attractSound).put("volume", attractVolume))
                .put("accessibility", new JSONObject().put("textScale", textScale).put("highContrast", highContrast)
                        .put("reducedMotion", reducedMotion).put("captions", captions))
                .put("quality", quality).put("theme", theme)
                .put("media", new JSONObject().put("ambience", mediaAmbience).put("characters", mediaCharacters))
                .put("schedule", new JSONObject().put("enabled", scheduleEnabled).put("open", open).put("close", close)
                        .put("days", daysJson()));
    }

    private JSONArray daysJson() {
        JSONArray d = new JSONArray();
        for (int i = 0; i < 7; i++) if (days[i]) d.put(i);
        return d;
    }

    public String toJson() {
        try {
            return toWeb("", "").put("orientation", orientation).put("brightness", brightness).put("adminLang", adminLang)
                    .put("setupComplete", setupComplete).put("basicMode", basicMode).toString();
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    public static KioskConfig fromJson(String json) throws JSONException {
        JSONObject o = new JSONObject(json);
        KioskConfig c = new KioskConfig();
        c.deviceName = o.optString("deviceName");
        c.location = o.optString("location");
        c.orientation = o.optString("orientation", c.orientation);
        c.defaultLang = o.optString("defaultLang", c.defaultLang);
        c.volume = o.optInt("volume", c.volume);
        c.maxVolume = o.optInt("maxVolume", c.maxVolume);
        c.brightness = o.optInt("brightness", c.brightness);
        c.idleSeconds = o.optInt("idleSeconds", c.idleSeconds);
        c.warnSeconds = o.optInt("warnSeconds", c.warnSeconds);
        JSONObject a = o.optJSONObject("attract");
        if (a != null) {
            c.attractEnabled = a.optBoolean("enabled", c.attractEnabled);
            JSONArray s = a.optJSONArray("sources");
            if (s != null) {
                c.attractSources = new boolean[3];
                for (int i = 0; i < s.length(); i++) {
                    int k = SOURCES.indexOf(s.optString(i));
                    if (k >= 0) c.attractSources[k] = true;
                }
            }
            c.attractSeconds = a.optInt("secondsPerItem", c.attractSeconds);
            c.attractSound = a.optBoolean("sound", c.attractSound);
            c.attractVolume = a.optInt("volume", c.attractVolume);
        }
        JSONObject x = o.optJSONObject("accessibility");
        if (x != null) {
            c.textScale = x.optDouble("textScale", 1);
            c.highContrast = x.optBoolean("highContrast");
            c.reducedMotion = x.optBoolean("reducedMotion");
            c.captions = x.optBoolean("captions", c.captions);
        }
        c.quality = o.optString("quality", c.quality);
        c.theme = o.optString("theme", c.theme);
        JSONObject m = o.optJSONObject("media");
        if (m != null) {
            c.mediaAmbience = m.optBoolean("ambience", c.mediaAmbience);
            c.mediaCharacters = m.optBoolean("characters", c.mediaCharacters);
        }
        JSONObject s = o.optJSONObject("schedule");
        if (s != null) {
            c.scheduleEnabled = s.optBoolean("enabled");
            c.open = s.optString("open", c.open);
            c.close = s.optString("close", c.close);
            JSONArray d = s.optJSONArray("days");
            if (d != null) {
                c.days = new boolean[7];
                for (int i = 0; i < d.length(); i++) {
                    int k = d.optInt(i, -1);
                    if (k >= 0 && k < 7) c.days[k] = true;
                }
            }
        }
        c.adminLang = o.optString("adminLang", c.adminLang);
        c.setupComplete = o.optBoolean("setupComplete");
        c.basicMode = o.optBoolean("basicMode");
        return c.normalize();
    }

    public KioskConfig copy() {
        try {
            return fromJson(toJson());
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }
}
