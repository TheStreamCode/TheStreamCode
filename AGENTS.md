# Repository Instructions

These instructions apply to the entire repository.

## Purpose

This repository renders the GitHub profile page for [TheStreamCode](https://github.com/TheStreamCode).

- `README.md` is the rendered profile page: native Markdown typography with three transparent, animated SVG figures drawn on GitHub's own light or dark surface.
- `assets/studio/` holds the studio figures:
  - `system-map-{light,dark}.svg` (1280 x 342) maps the three practice areas to their live numbers and projects, then gathers three animated signal traces into the Mikesoft hub with the logo icon in orbit
  - `studio-mark-{light,dark}.svg` (96 x 84) is the animated Mikesoft mark, with orbiting arc and floating logo
- `scripts/generate-profile-stats.mjs` regenerates `profile/activity-{light,dark}.svg` (1280 x 196), a transparent ledger with totals and a 52-week contribution sparkline from GitHub data, using outlined glyphs from `scripts/profile-stats-glyphs.json` (Bricolage Grotesque numbers, IBM Plex Mono labels).
- `.github/workflows/` lints Markdown and refreshes the statistics on the `profile-stats` branch.
- `assets/avatar.svg` and `assets/underline-*.svg` are legacy header artwork, no longer referenced by the README.

## Invariants

- Keep the public wording English, sentence case, second person where it addresses the reader. No
  emoji, no exclamation marks, no promotional superlatives.
- Keep the page accurate: no repository, product or metric that is not live. Round hand-maintained
  figures down so they stay true between refreshes, and keep the README alt text in sync.
- Keep the page native-first: the name, pitch, selected work table, repository lists, support and
  contact details are real Markdown text, selectable, indexable and readable by screen readers.
- Keep the figures transparent and borderless on GitHub's surface. No card frames, no shadows, no
  decorative indices or all-caps labels; sentence case for visible labels and data annotations.
- Keep only the three figure pairs. Do not add more images, badges or decorative artwork. Every image
  must animate with motion that belongs to its subject and respect `prefers-reduced-motion`.
- Keep the statistics figure generated. Do not hand-edit numbers the script produces, and keep
  `scripts/profile-stats-glyphs.json` covering every character the generator emits.
- Keep every `<picture>` element on a single line. GitHub breaks multi-line picture markup into
  separate paragraphs.
- Keep links absolute and stable. Link the Reach column to the authoritative destination.
- Keep the light and dark variants in sync. Both are self-contained inline CSS animations with no
  external scripts, fonts or network requests.
- Artwork lettering is outlined vector paths from Bricolage Grotesque, IBM Plex Mono and the
  Mikesoft logo icon from mikesoft.it (`public/assets/brand/mikesoft-icon.svg` in the website
  repository, clips and gradient stops unchanged), all SIL Open Font License fonts. Repeated glyph
  outlines live once in each SVG's `defs` block via `<use href>`, keeping all six figures under
  300 KB.

## Validation

```powershell
npx --yes markdownlint-cli2 "README.md"
node scripts/generate-profile-stats.mjs   # requires GITHUB_TOKEN
```

## Change boundaries

- Do not commit, push, tag or change GitHub settings unless the user explicitly authorizes it.
- Do not add AI-attribution or generated-by-footers to commits, pull requests or documentation.
