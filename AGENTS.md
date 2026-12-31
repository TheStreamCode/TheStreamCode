# Repository Instructions

These instructions apply to the entire repository.

## Purpose

This repository renders the GitHub profile page for [TheStreamCode](https://github.com/TheStreamCode).

- `README.md` is the rendered profile page: native Markdown typography with transparent, animated SVG figures on desktop and compact self-contained panels on narrow screens.
- `assets/studio/` holds the studio figure:
  - `system-map-{light,dark}.svg` (1280 x 342) maps the three practice areas to their live numbers and projects, then gathers three animated signal traces into the Mikesoft hub with the logo icon in orbit. This is the only place the Mikesoft logo appears.
  - `system-map-mobile.svg` (640 x 752) is the stacked phone and tablet layout, used below 1012 px viewport width. It carries its own panel surface and switches light/dark with an internal `prefers-color-scheme` rule, so it stays legible in every GitHub theme mode.
- `scripts/generate-profile-stats.mjs` regenerates `profile/activity-light.svg` and `profile/activity-dark.svg` (1280 x 196) plus `profile/activity-mobile.svg` (640 x 376), with totals and a 52-week contribution sparkline from GitHub data, using outlined glyphs from `scripts/profile-stats-glyphs.json` (Bricolage Grotesque numbers, IBM Plex Mono labels).
- `.github/workflows/` lints Markdown and refreshes the statistics on the `profile-stats` branch.
- `assets/avatar.svg` and `assets/underline-*.svg` are legacy header artwork, no longer referenced by the README.

## Invariants

- Keep the public wording English, sentence case, second person where it addresses the reader. No
  emoji, no exclamation marks, no promotional superlatives.
- Keep the page accurate: no repository, product or metric that is not live. Round hand-maintained
  figures down so they stay true between refreshes, and keep the README alt text in sync.
- Keep the page native-first: the name, pitch, selected work list, repository lists, support and
  contact details are real Markdown text, selectable, indexable and readable by screen readers.
- Keep the page mobile-first. Selected work is a list, never a wide table. Every `<picture>` starts
  with a width source for narrow GitHub layouts: `media="(max-width: 1011px)"` pointing at the
  compact variant, then the dark source, then the light desktop image as fallback. This ordering
  works with GitHub's `themed-picture` script, which rewrites only sources that mention
  `prefers-color-scheme` and leaves the width source intact.
- Keep desktop figures transparent and borderless on GitHub's surface. Compact mobile figures carry
  their own rounded panel with a hairline border and an internal light/dark switch. No shadows, no
  decorative indices or all-caps labels; sentence case for visible labels and data annotations.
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
  outlines live once in each SVG's `defs` block via `<use href>`, keeping all six figures under
  350 KB.

## Validation

```powershell
npx --yes markdownlint-cli2 "README.md"
node scripts/generate-profile-stats.mjs   # requires GITHUB_TOKEN
```

## Change boundaries

- Do not commit, push, tag or change GitHub settings unless the user explicitly authorizes it.
- Do not add AI-attribution or generated-by-footers to commits, pull requests or documentation.
