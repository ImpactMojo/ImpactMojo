# Typography

For people who write or change pages. All fonts are served from our own site through `css/fonts.css`. Do not load a font from another company's server.

| Use | Font |
|---|---|
| Headings | Amaranth, with Inter behind it |
| Text, labels and controls | Inter |
| Code | JetBrains Mono |
| Hindi, Marathi, Bengali, Tamil and Telugu | Noto Sans in the matching script |
| Reading pages in ImpactLex and these guides | Source Serif 4 for titles |

Some older pages carry their own fonts. When you rebuild one, move it to this set.

## Sizes

The shared sizes are in `css/site-chrome.css` as `--fs-h1`, `--fs-h2`, `--fs-feature` and `--fs-lead`. They change with the width of the screen. Use them instead of a fixed number. `scripts/check-type-scale.py` checks this in CI.

- Text is at least 16 pixels on a phone. A form field smaller than that makes some phones zoom.
- Keep a line of text under about 75 characters.
- Write headings in sentence case.

## Scripts other than Latin

- Give Indic text more line height than English, about 1.7.
- Do not add letter spacing to it. Spacing can break joined letters.
- Every file is UTF-8 and has `<meta charset="UTF-8">`.

A reader can switch to a dyslexia-friendly font from the bar at the top. Do not set a font with `!important`, because it would block that choice.
