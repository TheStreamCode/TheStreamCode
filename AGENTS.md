# Repository Instructions

These instructions apply to the entire repository.

## Purpose

This repository renders the GitHub profile page for [TheStreamCode](https://github.com/TheStreamCode).

- `README.md` is the rendered profile page: native Markdown typography with transparent, animated SVG figures that adapt to GitHub's column width.
- `assets/studio/` holds the capabilities figure:
  - `system-map-{light,dark}.svg` (1280 x 380) maps the four capability areas (web and e-commerce, software and apps, AI and automation, open source) to what they cover, then gathers four animated signal traces into the Mikesoft hub with the logo icon in orbit, for viewports 1012 px and wider. This is the only place the Mikesoft logo appears.
  - `system-map-phone.svg` (360 x 603) is the stacked layout for the narrow GitHub mobile column (viewports up to 480 px), authored so mono labels stay legible at about 280-370 px rendered width.
  - `system-map-tablet.svg` (600 x 800) is the stacked layout for tablet and narrow desktop columns (viewports 481 to 1011 px), where GitHub renders the body at about 385-670 px.
- `scripts/generate-profile-stats.mjs` regenerates `profile/activity-light.svg` and `profile/activity-dark.svg` (1280 x 196) plus `profile/activity-phone.svg` (360 x 244) and `profile/activity-tablet.svg` (600 x 424), with totals and a 52-week contribution sparkline from GitHub data, using outlined glyphs from `scripts/profile-stats-glyphs.json` (Bricolage Grotesque numbers, IBM Plex Mono labels).
- `.github/workflows/` lints Markdown and refreshes the statistics on the `profile-stats` branch.
- `assets/avatar.svg` and `assets/underline-*.svg` are legacy header artwork, no longer referenced by the README.

## Invariants

- Keep the public wording English, sentence case, second person where it addresses the reader. No
  emoji, no exclamation marks, no promotional superlatives.
- Keep the page accurate: no repository, product or metric that is not live. Round hand-maintained
  figures down so they stay true between refreshes, and keep the README alt text in sync.
- Keep the capabilities map broad: it describes what can be built (web and e-commerce, software and
  apps, AI and automation, open source), never only the projects shipped so far. Selected work is
  evidence, not the limit of the practice. Do not let a past product list narrow the introduction,
  the map or the studio description.
- Keep the page native-first: the name, pitch, selected work list, repository lists, support and
  contact details are real Markdown text, selectable, indexable and readable by screen readers.
- Keep the page mobile-first. Selected work is a list, never a wide table, with each reach figure or
  host count on its own `<sub>` line. Every `<picture>` starts with width sources for GitHub's
  column widths: `(max-width: 480px)` for the phone figure, `(min-width: 481px) and (max-width: 1011px)`
  for the tablet figure, then the dark source, then the light desktop image as fallback. This
  ordering works with GitHub's `themed-picture` script, which rewrites only sources that mention
  `prefers-color-scheme` and leaves the width sources intact.
- Keep every figure borderless. Desktop figures are transparent and use GitHub ink colours. Compact
  figures use a flat canvas fill that matches GitHub (`#FFFFFF` light, `#0D1117` dark) with an
  internal `prefers-color-scheme` palette, so they blend into the page without a nested panel and
  stay legible when GitHub's theme is forced. Do not add borders, shadows, decorative indices or
  all-caps labels; sentence case for visible labels and data annotations.
- Use inline `style="fill:var(--…)"` rather than presentation attributes for CSS variables, so they
  resolve inside an `img` in every browser. Layout the compact figures from their text measurements
  and keep the collision assertions green: traces sit below each row's last detail line and titles
  clear the previous trace.
- Keep only the system map and the generated activity ledger. Do not add more images, badges or
  decorative artwork. Every image must animate with motion that belongs to its subject and respect
  `prefers-reduced-motion`.
- Keep the statistics figures generated. Do not hand-edit numbers the script produces, and keep
  `scripts/profile-stats-glyphs.json` covering every character the generator emits.
- Keep every `<picture>` element on a single line. GitHub breaks multi-line picture markup into
  separate paragraphs.
- Keep links absolute and stable. Link each reach figure to its authoritative destination.
- Keep the light and dark variants in sync. All figures are self-contained inline CSS animations
  with no external scripts, fonts or network requests.
- Artwork lettering is outlined vector paths from Bricolage Grotesque, IBM Plex Mono and the
  Mikesoft logo icon from mikesoft.it (`public/assets/brand/mikesoft-icon.svg` in the website
  repository, clips and gradient stops unchanged), all SIL Open Font License fonts. Repeated glyph
  outlines live once in each SVG's `defs` block via `<use href>`, keeping all eight figures under
  400 KB.

## Validation

```powershell
npx --yes markdownlint-cli2 "README.md"
node scripts/generate-profile-stats.mjs   # requires GITHUB_TOKEN
```

## Change boundaries

- Do not commit, push, tag or change GitHub settings unless the user explicitly authorizes it.
- Do not add AI-attribution or generated-by-footers to commits, pull requests or documentation.
