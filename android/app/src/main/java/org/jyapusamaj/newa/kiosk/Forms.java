package org.jyapusamaj.newa.kiosk;

import android.widget.LinearLayout;
import java.util.function.Consumer;
import org.jyapusamaj.newa.kiosk.core.ContentStore;
import org.jyapusamaj.newa.kiosk.core.KioskConfig;
import org.jyapusamaj.newa.kiosk.core.Schedule;

/** Settings groups shared by the setup wizard and the admin dashboard. Each change is saved at once. */
final class Forms {
    private final Ui ui;
    private final App app;
    /** Called after a change that must be visible immediately on the native screen (orientation, brightness). */
    private final Consumer<KioskConfig> onDisplay;

    Forms(Ui ui, App app, Consumer<KioskConfig> onDisplay) {
        this.ui = ui;
        this.app = app;
        this.onDisplay = onDisplay;
    }

    private void edit(Consumer<KioskConfig> change) {
        KioskConfig c = app.config();
        change.accept(c);
        app.saveConfig(c);
    }

    private String[] labels(int... res) {
        String[] s = new String[res.length];
        for (int i = 0; i < res.length; i++) s[i] = ui.s(res[i]);
        return s;
    }

    private String percent(int v) {
        return v + "%";
    }

    void device(LinearLayout to) {
        KioskConfig c = app.config();
        LinearLayout card = ui.card(to, ui.s(R.string.group_device));
        ui.edit(card, ui.s(R.string.device_name), c.deviceName, 60, v -> edit(k -> k.deviceName = v));
        ui.edit(card, ui.s(R.string.location), c.location, 80, v -> edit(k -> k.location = v));
    }

    void display(LinearLayout to) {
        KioskConfig c = app.config();
        LinearLayout card = ui.card(to, ui.s(R.string.group_display));
        ui.choice(card, ui.s(R.string.orientation), null,
                labels(R.string.landscape, R.string.landscape_flipped, R.string.portrait, R.string.portrait_flipped),
                KioskConfig.ORIENTATIONS.indexOf(c.orientation), i -> {
                    edit(k -> k.orientation = KioskConfig.ORIENTATIONS.get(i));
                    onDisplay.accept(app.config());
                });
        ui.slider(card, ui.s(R.string.brightness), c.brightness < 0 ? 100 : c.brightness, 5, 100, this::percent, v -> {
            edit(k -> k.brightness = v);
            onDisplay.accept(app.config());
        });
        card.addView(ui.note(ui.s(R.string.brightness_hint)));
    }

    void sound(LinearLayout to) {
        KioskConfig c = app.config();
        LinearLayout card = ui.card(to, ui.s(R.string.group_sound));
        ui.slider(card, ui.s(R.string.volume), c.volume, 0, 100, this::percent, v -> {
            edit(k -> k.volume = v);
            app.setVolume(v);
        });
        ui.slider(card, ui.s(R.string.max_volume), c.maxVolume, 0, 100, this::percent, v -> {
            edit(k -> k.maxVolume = v);
            app.setVolume(app.config().volume);
        });
        card.addView(ui.note(ui.s(R.string.max_volume_hint)));
    }

    void language(LinearLayout to) {
        LinearLayout card = ui.card(to, ui.s(R.string.group_language));
        // Core languages first, then the complete language packs of the installed content, by their own names.
        app.worker.execute(() -> {
            ContentStore.Loaded l = app.store.load(app.store.activeId());
            org.json.JSONArray packs = l == null ? null : l.manifest.coverage.optJSONArray("languages");
            java.util.List<String> codes = new java.util.ArrayList<>(KioskConfig.LANGS), names = new java.util.ArrayList<>(java.util.Arrays.asList(labels(R.string.lang_new, R.string.lang_ne, R.string.lang_en)));
            for (int i = 0; packs != null && i < packs.length(); i++) {
                org.json.JSONObject p = packs.optJSONObject(i);
                if (p == null || codes.contains(p.optString("code"))) continue;
                codes.add(p.optString("code")); names.add(p.optString("name"));
            }
            app.main.post(() -> ui.choice(card, ui.s(R.string.default_language), ui.s(R.string.default_language_hint), names.toArray(new String[0]),
                    Math.max(0, codes.indexOf(app.config().defaultLang)), i -> edit(k -> k.defaultLang = codes.get(i))));
        });
    }

    void accessibility(LinearLayout to) {
        KioskConfig c = app.config();
        LinearLayout card = ui.card(to, ui.s(R.string.group_accessibility));
        int sel = 0;
        for (int i = 0; i < 3; i++) if (KioskConfig.TEXT_SCALES[i] == c.textScale) sel = i;
        ui.choice(card, ui.s(R.string.text_size), null, new String[] {"100%", "115%", "130%"}, sel,
                i -> edit(k -> k.textScale = KioskConfig.TEXT_SCALES[i]));
        ui.toggle(card, ui.s(R.string.high_contrast), null, c.highContrast, v -> edit(k -> k.highContrast = v));
        ui.toggle(card, ui.s(R.string.reduced_motion), null, c.reducedMotion, v -> edit(k -> k.reducedMotion = v));
        ui.toggle(card, ui.s(R.string.captions), null, c.captions, v -> edit(k -> k.captions = v));
    }

    void visitor(LinearLayout to) {
        KioskConfig c = app.config();
        LinearLayout card = ui.card(to, ui.s(R.string.group_visitor));
        ui.stepper(card, ui.s(R.string.idle_time), ui.s(R.string.idle_hint), c.idleSeconds, 30, 1800, 30, this::seconds,
                v -> edit(k -> k.idleSeconds = v));
        ui.stepper(card, ui.s(R.string.warn_time), ui.s(R.string.warn_hint), c.warnSeconds, 5, 60, 5, this::seconds,
                v -> edit(k -> k.warnSeconds = v));
        ui.toggle(card, ui.s(R.string.media_ambience), ui.s(R.string.media_ambience_hint), c.mediaAmbience, v -> edit(k -> k.mediaAmbience = v));
        ui.toggle(card, ui.s(R.string.media_characters), ui.s(R.string.media_characters_hint), c.mediaCharacters, v -> edit(k -> k.mediaCharacters = v));
    }

    private String seconds(int s) {
        return s < 120 || s % 60 != 0 ? ui.s(R.string.n_seconds, s) : ui.s(R.string.n_minutes, s / 60);
    }

    void attract(LinearLayout to) {
        KioskConfig c = app.config();
        LinearLayout card = ui.card(to, ui.s(R.string.group_attract));
        ui.toggle(card, ui.s(R.string.attract_on), ui.s(R.string.attract_hint), c.attractEnabled, v -> edit(k -> k.attractEnabled = v));
        int[] names = {R.string.attract_videos, R.string.attract_photos, R.string.attract_features};
        for (int i = 0; i < 3; i++) {
            int n = i;
            ui.toggle(card, ui.s(names[i]), null, c.attractSources[i], v -> edit(k -> k.attractSources[n] = v));
        }
        ui.stepper(card, ui.s(R.string.attract_seconds), null, c.attractSeconds, 4, 120, 2, this::seconds,
                v -> edit(k -> k.attractSeconds = v));
        ui.toggle(card, ui.s(R.string.attract_sound), null, c.attractSound, v -> edit(k -> k.attractSound = v));
        ui.slider(card, ui.s(R.string.attract_volume), c.attractVolume, 0, 100, this::percent, v -> edit(k -> k.attractVolume = v));
    }

    void schedule(LinearLayout to) {
        KioskConfig c = app.config();
        LinearLayout card = ui.card(to, ui.s(R.string.group_schedule));
        ui.toggle(card, ui.s(R.string.schedule_on), ui.s(R.string.schedule_hint), c.scheduleEnabled, v -> edit(k -> k.scheduleEnabled = v));
        ui.stepper(card, ui.s(R.string.open_time), null, Schedule.parse(c.open), 0, 1425, 15, Schedule::format,
                v -> edit(k -> k.open = Schedule.format(v)));
        ui.stepper(card, ui.s(R.string.close_time), null, Schedule.parse(c.close), 0, 1425, 15, Schedule::format,
                v -> edit(k -> k.close = Schedule.format(v)));
        String[] days = ui.ctx.getResources().getStringArray(R.array.days);
        for (int i = 0; i < 7; i++) {
            int d = i;
            ui.toggle(card, days[i], null, c.days[i], v -> edit(k -> k.days[d] = v));
        }
    }

    void quality(LinearLayout to) {
        LinearLayout card = ui.card(to, ui.s(R.string.group_quality));
        ui.choice(card, ui.s(R.string.quality), ui.s(R.string.quality_hint),
                labels(R.string.quality_high, R.string.quality_balanced, R.string.quality_low),
                KioskConfig.QUALITIES.indexOf(app.config().quality), i -> edit(k -> k.quality = KioskConfig.QUALITIES.get(i)));
        ui.choice(card, ui.s(R.string.theme), ui.s(R.string.theme_hint),
                labels(R.string.theme_day, R.string.theme_dusk, R.string.theme_auto),
                KioskConfig.THEMES.indexOf(app.config().theme), i -> edit(k -> k.theme = KioskConfig.THEMES.get(i)));
    }
}
