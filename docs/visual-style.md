# Visual style

## Home hero text on the sky scenes (approved 1 Dec 2026)

Chosen by Storm from three options each (ss_visual-variations, round 1).

- **"Games and mods" title:** Chewy, text filled with a vertical sunrise gradient `#FFE36B` (0%) to `#FFB238` (55%) to `#FF8A3D` (100%), spread over the two title lines (background 100% × 71% of the h1, `background-clip: text`). Soft shadow only: `drop-shadow(0 3px 10px rgba(20,24,60,.55))` + `drop-shadow(0 10px 28px rgba(10,12,40,.35))`. No hard offset shadow.
- **"by Storm Eckhart." byline:** Caveat Brush, brand sun yellow `#FFD43C`.
- **Brush underline under the byline:** tangerine `#FF8A3D` (the `byline-brush.svg` mask), soft drop shadow `0 2px 6px rgba(44,17,64,.55)`.
- **Subtitle:** cream `#FFF3DA`, weight 600, soft shadow.
- **Backgrounds:** light mode = Unity day render (`public/decor/playroom/world-hero.webp`, BOXOPHOBIC Polyverse "Blue Sky"); dark mode = Unity night render (`world-hero-night.webp`, Polyverse "Night Sky" recoloured to navy, blue horizon). Both fade at the bottom into the page colour with a noisy, uneven edge; no side fades.
- CSS lives at the end of `src/styles/playroom-home.css`. Approved look: `C:\Users\storm\AppData\Local\Temp\claude\5cfbfada6668402e\eaf2b0a5-85c5-4a36-8827-eb79137bb4c5\scratchpad\site_day_titles.png` (scratch copy).
