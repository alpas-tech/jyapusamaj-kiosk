# 05 | Brand identity and art direction

## Positioning
NEWA — The Living Heritage. Proposed presentation line: Jyapu Samaj • Lalitpur (use official identity only after authorization). Tagline concept: “Hear our language. Experience our traditions. Discover our identity.” Translate and review rather than invent a Nepal Bhasa slogan. Create a premium museum identity: warm, dignified, rooted in Lalitpur, welcoming to every age. Not an AI showcase, toy or SaaS dashboard.

## Brand system
| Token | Hex | Use |
|---|---|---|
| heritage-red | #8B3026 | Primary action and selection |
| antique-gold | #D4AF67 | Active accents, logo on dark |
| carved-wood | #38251C | Dark navigation, framing |
| warm-ivory | #F6EFE3 | Calm reading surfaces |
| museum-black | #171513 | Cinematic canvas |
| terracotta | #B96937 | Accent; verify contrast |
| natural-green | #596B50 | Nature collections |
| stone-grey | #8A857D | Secondary decorative elements |
| white | #FFFFFF | Accessible high contrast where appropriate |
Use light body text on dark and dark on ivory; validate actual composited backgrounds, not just swatches; use opaque scrims over photos. Gold is not the default for body text. Add semantic success/error/warning colors with icons and labels, never color alone. Provide reduced motion and high-contrast variants.

## Logo and iconography
Create original primary mark inspired by researched Newa architectural silhouette, crafted window geometry or courtyard rhythm; avoid claiming a sacred emblem or official logo. Produce SVG master, flat monochrome, horizontal/stacked, small mark, PNG sizes 48–512, Android adaptive foreground/background and monochrome where supported, splash, animated 1–2s reveal, dark/light variants. Maintain clear space ≥ quarter mark width, no distortion or busy backdrop, legibility at smallest use, appropriate cultural review. Keep official Jyapu Samaj co-brand separate with approved asset/clearance. Do not copy unrelated institutions' marks.
Design a coherent icon library using original SVG (appropriate for interface icons): consistent 24-unit viewbox, 1.75–2 unit stroke, rounded joins, optical correction; high-detail subject icons inspired by verified Dhime, Yomari, traditional windows, textiles, chariot, tools, manuscripts and pottery. Standard universal controls for play/pause/home/back/search/captions/volume/settings; add localized text labels; never use symbols alone for uncertain cultural or navigation meanings. Test at 32/40/48 CSS px and in high contrast.
## Typography
Bundle font files and OFL/other license notices, test shaping offline in actual WebView. Candidate families: Noto Sans Devanagari UI and Noto Serif Devanagari display, Noto Sans or Inter English UI, one restrained editorial English serif (Cormorant Garamond/Playfair Display if licensed). Select compatible verified typefaces for Newa, Ranjana and Prachalit learning examples; script support is not merely a font substitution. Confirm actual Unicode sequences, conjuncts, vowel marks and line breaks. No decorative fake scripts.
| Full HD CSS-scale baseline (adjust using measured density) | Size |
|---|---|
| Hero | 72–96 px |
| Page heading | 48–64 px |
| Section | 32–42 px |
| Category | 28–36 px |
| Body | 24–30 px |
| Subtitle | 28–36 px |
| Action/navigation | 22–28 px |
| Secondary/credits | 18–22 px, readable |
Use body line height 1.45–1.65, labels 1.2–1.4, appropriate Devanagari vertical metrics; text resizing without clipping. Limit long line length ~45–70 Latin characters; assess other scripts with speakers. Skip letter spacing for scripts where inappropriate. Minimize text over photos; not repeated title/subtitle filler.
## Photography, layout and motion
Licensed actual Patan courtyards, real people with rights, crafts, food, architecture, festivals, fields. Prefer purposeful compositions and wide cinematic backgrounds with safe focal areas; portrait/detail gallery, no generic stock. Never recolor as if historically exact or fake documentary evidence. Use warm grounded materials, brick/carved wood patterns only as accents, large editorial compositions, restrained edges/shadows, no gratuitous glass effects. Use subtle camera motion and authentic looping video selectively; pause decorative motion on reading, reduced-motion or low-resource modes.
Mascots: original realistic stylized 2.5D/3D character family (10), not demeaning caricatures. Consistent voice/wardrobe and role; photographic background when appropriate. Sound identity: original brief motif or licensed context-specific recordings, never appropriate restricted ritual audio as generic theme. See 09.
## Deliverables and checks
branding/{logos,icons,fonts,patterns,mascots,examples}, BRAND_GUIDELINES.md and generated visual token reference. Include usage/don't examples, clear space, typography samples in all languages, icon map, attribution, high contrast and actual screenshots. Apply to every visitor and protected admin screen; validate in actual build, no separate pretty mockup mistaken for implementation.
