package org.jyapusamaj.newa.kiosk;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.res.ColorStateList;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.text.Editable;
import android.text.InputFilter;
import android.text.InputType;
import android.text.TextWatcher;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.SeekBar;
import android.widget.Switch;
import android.widget.TextView;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.function.Consumer;
import java.util.function.IntConsumer;
import java.util.function.IntFunction;

/** Native widgets in the NEWA look. Sizes are dp, also for text, so a system font setting cannot break the layout. */
public final class Ui {
    public static final int RED = 0xFF8B3026;
    public static final int GOLD = 0xFFD4AF67;
    public static final int WOOD = 0xFF38251C;
    public static final int IVORY = 0xFFF6EFE3;
    public static final int BLACK = 0xFF171513;
    public static final int TERRACOTTA = 0xFFB96937;
    public static final int GREEN = 0xFF596B50;
    public static final int GREY = 0xFF8A857D;
    /** Grey is too dark for small text on black; this is the ivory at reduced strength. */
    public static final int MUTED = 0xFFC9BFB0;

    public enum Style { PRIMARY, SECONDARY, DANGER }

    private static final Map<String, Typeface> FONTS = new HashMap<>();
    public final Context ctx;
    private final float density;

    public Ui(Context ctx) {
        this.ctx = ctx;
        density = ctx.getResources().getDisplayMetrics().density;
    }

    public static Context localized(Context base, String lang) {
        Configuration c = new Configuration(base.getResources().getConfiguration());
        c.setLocale(Locale.forLanguageTag(lang));
        c.fontScale = 1f;
        return base.createConfigurationContext(c);
    }

    public int dp(float v) {
        return Math.round(v * density);
    }

    public String s(int res, Object... args) {
        return args.length == 0 ? ctx.getString(res) : ctx.getString(res, args);
    }

    private Typeface font(boolean serif, int weight) {
        // Eczar is the display face of the brand. Both files contain Latin and Devanagari.
        String file = serif ? "www/fonts/Eczar.ttf" : "www/fonts/NotoSans.ttf";
        return FONTS.computeIfAbsent(file + weight, k -> {
            Typeface t = null;
            try {
                t = new Typeface.Builder(ctx.getAssets(), file).setFontVariationSettings("'wght' " + weight).build();
            } catch (RuntimeException ignored) {
                // use the system font below
            }
            return t != null ? t : Typeface.create(serif ? Typeface.SERIF : Typeface.SANS_SERIF, weight >= 600 ? Typeface.BOLD : Typeface.NORMAL);
        });
    }

    // ---- text -----------------------------------------------------------------------------------------------------

    public TextView text(CharSequence t, float size, int color, int weight, boolean serif) {
        TextView v = new TextView(ctx);
        v.setText(t);
        v.setTextSize(TypedValue.COMPLEX_UNIT_DIP, size);
        v.setTextColor(color);
        v.setTypeface(font(serif, weight));
        v.setLineSpacing(0, 1.12f);
        return v;
    }

    public TextView title(CharSequence t) {
        TextView v = text(t, 34, IVORY, 700, true);
        return v;
    }

    public TextView heading(CharSequence t) {
        return text(t, 23, GOLD, 600, true);
    }

    public TextView body(CharSequence t) {
        return text(t, 18, IVORY, 400, false);
    }

    public TextView note(CharSequence t) {
        return text(t, 16, MUTED, 400, false);
    }

    // ---- layout ---------------------------------------------------------------------------------------------------

    public LinearLayout column() {
        LinearLayout l = new LinearLayout(ctx);
        l.setOrientation(LinearLayout.VERTICAL);
        return l;
    }

    public LinearLayout row() {
        LinearLayout l = new LinearLayout(ctx);
        l.setOrientation(LinearLayout.HORIZONTAL);
        l.setGravity(Gravity.CENTER_VERTICAL);
        return l;
    }

    public LinearLayout.LayoutParams lp(int w, int h, float weight, int left, int top, int right, int bottom) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(w, h, weight);
        p.setMargins(dp(left), dp(top), dp(right), dp(bottom));
        return p;
    }

    public void add(LinearLayout parent, View v, int top) {
        parent.addView(v, lp(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, 0, 0, top, 0, 0));
    }

    public LinearLayout card(LinearLayout parent, CharSequence heading) {
        LinearLayout c = column();
        c.setPadding(dp(28), dp(22), dp(28), dp(24));
        c.setBackground(shape(WOOD, 14, 0x55D4AF67, 1));
        if (heading != null) c.addView(heading(heading));
        add(parent, c, 18);
        return c;
    }

    public GradientDrawable shape(int fill, float radius, int stroke, float strokeWidth) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(fill);
        d.setCornerRadius(dp(radius));
        if (strokeWidth > 0) d.setStroke(Math.max(1, dp(strokeWidth)), stroke);
        return d;
    }

    private RippleDrawable pressable(GradientDrawable d) {
        return new RippleDrawable(ColorStateList.valueOf(0x44FFFFFF), d, null);
    }

    // ---- controls -------------------------------------------------------------------------------------------------

    public Button button(CharSequence label, Style style, Runnable onClick) {
        Button b = new Button(ctx);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextSize(TypedValue.COMPLEX_UNIT_DIP, 19);
        b.setTypeface(font(false, 600));
        b.setStateListAnimator(null);
        b.setMinHeight(dp(64));
        b.setMinimumHeight(dp(64));
        b.setPadding(dp(28), dp(8), dp(28), dp(8));
        b.setTextColor(new ColorStateList(new int[][] {{-android.R.attr.state_enabled}, {}},
                new int[] {0xFF9C948A, style == Style.PRIMARY ? BLACK : IVORY}));
        int fill = style == Style.PRIMARY ? GOLD : style == Style.DANGER ? RED : BLACK;
        GradientDrawable d = shape(fill, 32, style == Style.SECONDARY ? GOLD : fill, 1.5f);
        d.setColor(new ColorStateList(new int[][] {{-android.R.attr.state_enabled}, {}}, new int[] {0xFF2A2420, fill}));
        b.setBackground(pressable(d));
        if (onClick != null) b.setOnClickListener(v -> onClick.run());
        return b;
    }

    /** Label (and hint) on the left, control on the right. */
    public LinearLayout setting(LinearLayout parent, CharSequence label, CharSequence hint, View control) {
        LinearLayout r = row();
        r.setMinimumHeight(dp(72));
        LinearLayout l = column();
        l.addView(body(label));
        if (hint != null) l.addView(note(hint));
        r.addView(l, lp(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1, 0, 6, 24, 6));
        r.addView(control);
        add(parent, r, 6);
        return r;
    }

    public void toggle(LinearLayout parent, CharSequence label, CharSequence hint, boolean value, Consumer<Boolean> onChange) {
        Switch w = new Switch(ctx);
        w.setChecked(value);
        w.setContentDescription(label);
        w.setMinHeight(dp(56));
        w.setSwitchMinWidth(dp(68));
        w.setScaleX(1.25f);
        w.setScaleY(1.25f);
        w.setPadding(dp(16), 0, dp(12), 0);
        int[][] st = {{android.R.attr.state_checked}, {}};
        w.setThumbTintList(new ColorStateList(st, new int[] {GOLD, MUTED}));
        w.setTrackTintList(new ColorStateList(st, new int[] {TERRACOTTA, GREY}));
        w.setOnCheckedChangeListener((b, on) -> onChange.accept(on));
        LinearLayout r = setting(parent, label, hint, w);
        r.setOnClickListener(v -> w.toggle());
    }

    public void slider(LinearLayout parent, CharSequence label, int value, int min, int max, IntFunction<String> show, IntConsumer onChange) {
        LinearLayout r = row();
        SeekBar b = new SeekBar(ctx);
        b.setMax(max - min);
        b.setProgress(value - min);
        b.setContentDescription(label);
        b.setMinimumHeight(dp(64));
        b.setPadding(dp(24), dp(20), dp(24), dp(20));
        b.setProgressTintList(ColorStateList.valueOf(GOLD));
        b.setProgressBackgroundTintList(ColorStateList.valueOf(MUTED));
        b.setThumbTintList(ColorStateList.valueOf(GOLD));
        TextView v = text(show.apply(value), 18, GOLD, 600, false);
        v.setGravity(Gravity.END);
        b.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar s, int p, boolean user) {
                v.setText(show.apply(p + min));
            }

            @Override public void onStartTrackingTouch(SeekBar s) {}

            @Override public void onStopTrackingTouch(SeekBar s) {
                onChange.accept(s.getProgress() + min);
            }
        });
        r.addView(b, lp(dp(360), ViewGroup.LayoutParams.WRAP_CONTENT, 0, 0, 0, 0, 0));
        r.addView(v, lp(dp(90), ViewGroup.LayoutParams.WRAP_CONTENT, 0, 0, 0, 0, 0));
        setting(parent, label, null, r);
    }

    public void stepper(LinearLayout parent, CharSequence label, CharSequence hint, int value, int min, int max, int step,
            IntFunction<String> show, IntConsumer onChange) {
        int[] cur = {value};
        TextView v = text(show.apply(value), 20, GOLD, 600, false);
        v.setGravity(Gravity.CENTER);
        LinearLayout r = row();
        Button minus = button("−", Style.SECONDARY, null);
        Button plus = button("+", Style.SECONDARY, null);
        minus.setContentDescription(label + " −");
        plus.setContentDescription(label + " +");
        IntConsumer move = d -> {
            int n = Math.max(min, Math.min(max, cur[0] + d));
            if (n == cur[0]) return;
            cur[0] = n;
            v.setText(show.apply(n));
            onChange.accept(n);
        };
        minus.setOnClickListener(x -> move.accept(-step));
        plus.setOnClickListener(x -> move.accept(step));
        r.addView(minus);
        r.addView(v, lp(dp(130), ViewGroup.LayoutParams.WRAP_CONTENT, 0, 4, 0, 4, 0));
        r.addView(plus);
        setting(parent, label, hint, r);
    }

    /** One of several options as a row of buttons. */
    public void choice(LinearLayout parent, CharSequence label, CharSequence hint, String[] options, int selected, IntConsumer onChange) {
        LinearLayout r = row();
        Button[] all = new Button[options.length];
        for (int i = 0; i < options.length; i++) {
            int k = i;
            Button b = button(options[i], Style.SECONDARY, null);
            b.setPadding(dp(20), dp(8), dp(20), dp(8));
            b.setOnClickListener(v -> {
                for (int j = 0; j < all.length; j++) paintOption(all[j], j == k);
                onChange.accept(k);
            });
            paintOption(b, i == selected);
            all[i] = b;
            r.addView(b, lp(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, 0, i == 0 ? 0 : 8, 0, 0, 0));
        }
        setting(parent, label, hint, r);
    }

    private void paintOption(Button b, boolean on) {
        b.setSelected(on);
        b.setTextColor(on ? BLACK : IVORY);
        b.setBackground(pressable(shape(on ? GOLD : BLACK, 32, GOLD, 1.5f)));
    }

    public void edit(LinearLayout parent, CharSequence label, String value, int max, Consumer<String> onChange) {
        EditText e = new EditText(ctx);
        e.setText(value);
        e.setSingleLine();
        e.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        e.setImeOptions(EditorInfo.IME_ACTION_DONE | EditorInfo.IME_FLAG_NO_EXTRACT_UI | EditorInfo.IME_FLAG_NO_FULLSCREEN);
        e.setFilters(new InputFilter[] {new InputFilter.LengthFilter(max)});
        e.setTextColor(IVORY);
        e.setTextSize(TypedValue.COMPLEX_UNIT_DIP, 19);
        e.setTypeface(font(false, 400));
        e.setContentDescription(label);
        e.setPadding(dp(20), dp(14), dp(20), dp(14));
        e.setBackground(shape(BLACK, 10, GREY, 1));
        e.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b, int c) {}

            @Override public void onTextChanged(CharSequence s, int a, int b, int c) {}

            @Override public void afterTextChanged(Editable s) {
                onChange.accept(s.toString());
            }
        });
        e.setLayoutParams(lp(dp(460), ViewGroup.LayoutParams.WRAP_CONTENT, 0, 0, 0, 0, 0));
        setting(parent, label, null, e);
    }

    public TextView info(LinearLayout parent, CharSequence key, CharSequence value) {
        LinearLayout r = row();
        TextView k = note(key);
        TextView v = body(value);
        v.setTextIsSelectable(false);
        r.addView(k, lp(0, ViewGroup.LayoutParams.WRAP_CONTENT, 2, 0, 0, 16, 0));
        r.addView(v, lp(0, ViewGroup.LayoutParams.WRAP_CONTENT, 3, 0, 0, 0, 0));
        add(parent, r, 8);
        return v;
    }

    /** Coloured status line; the mark carries the meaning as well as the colour. */
    public TextView status(LinearLayout parent, boolean good, CharSequence t) {
        TextView v = text((good ? "●  " : "▲  ") + t, 18, IVORY, 600, false);
        v.setPadding(dp(18), dp(12), dp(18), dp(12));
        v.setBackground(shape(good ? 0xFF3F4D38 : RED, 10, 0, 0));
        add(parent, v, 12);
        return v;
    }

    public ProgressBar progress() {
        ProgressBar p = new ProgressBar(ctx, null, android.R.attr.progressBarStyleHorizontal);
        p.setMax(1000);
        p.setProgressTintList(ColorStateList.valueOf(GOLD));
        p.setProgressBackgroundTintList(ColorStateList.valueOf(GREY));
        return p;
    }

    public void confirm(Activity a, int title, CharSequence message, int ok, boolean danger, Runnable run) {
        LinearLayout c = column();
        c.setPadding(dp(36), dp(30), dp(36), dp(28));
        c.setBackground(shape(WOOD, 16, GOLD, 1.5f));
        c.addView(heading(s(title)));
        add(c, body(message), 14);
        LinearLayout r = row();
        r.setGravity(Gravity.END);
        AlertDialog d = new AlertDialog.Builder(a).setView(c).create();
        r.addView(button(s(R.string.cancel), Style.SECONDARY, d::dismiss));
        r.addView(button(s(ok), danger ? Style.DANGER : Style.PRIMARY, () -> {
            d.dismiss();
            run.run();
        }), lp(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, 0, 14, 0, 0, 0));
        add(c, r, 26);
        d.setCanceledOnTouchOutside(false);
        d.show();
        if (d.getWindow() != null) {
            d.getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(Color.TRANSPARENT));
            d.getWindow().setLayout(dp(760), ViewGroup.LayoutParams.WRAP_CONTENT);
            BaseActivity.immersive(d.getWindow());
        }
    }
}
