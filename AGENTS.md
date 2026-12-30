# Repository Instructions

These instructions apply to the entire repository.

## Purpose

This repository renders the GitHub profile page for [TheStreamCode](https://github.com/TheStreamCode).

- `README.md` is the rendered profile page: a light/dark illustrated programme assembled from animated SVG cards in a compact, minimal editorial style.
- `assets/studio/` holds the artwork used by the page:
  - `cover-{light,dark}.svg` single opening card (1280 x 580): title, pitch, availability, Mikesoft logo icon in orbit and the studio metrics strip
  - `work/` compact Selected work cards (640 x 248, two per row)
  - `cast/` compact More open source work catalogue covers (640 x 220, two per row)
  - `open-source-{light,dark}.svg` merged card (1280 x 320): three open source pillars and the stack row
  - `studio-{light,dark}.svg` slim client work card for Mikesoft (1280 x 172)
  - `support-{light,dark}.svg` slim sponsorship card with the sponsor button (1280 x 212)
  - `badges/` animated contact badges (Email, LinkedIn, X, Mikesoft, GitHub), wrapped in links by the README
- The synopsis details moved into the cover, whose orbit centre embeds the Mikesoft logo icon from mikesoft.it (`public/assets/brand/mikesoft-icon.svg` in the website repository), with the site clips and gradient stops unchanged.
- `scripts/generate-profile-stats.mjs` regenerates `profile/activity-{light,dark}.svg` from GitHub data, using outlined glyphs from `scripts/profile-stats-glyphs.json` (Instrument Sans display, captions and footer).
- `.github/workflows/` lints Markdown and refreshes the statistics on the `profile-stats` branch.
- `assets/avatar.svg` and `assets/underline-*.svg` are legacy header artwork, no longer referenced by the redesigned README.

## Invariants

- Keep the public wording English, sentence case, second person where it addresses the reader. No
  emoji, no exclamation marks, no promotional superlatives.
- Keep the page accurate: no repository, product or metric that is not live.
- Keep the page compact: one cover card, paired 49% cards in two columns, collapsed repository lists
  under `<details>`, no separate credits image. Do not add sections or cards without removing weight
  elsewhere.
- Use sentence case for visible labels, categories, counts, metrics and button text; keep capitals for
  acronyms such as VS Code, CLI, MCP and npm. No decorative numbering: numbers appear only when they
  count or sequence something.
- Keep copy legible at GitHub's 49% column width: body at least 20 px and secondary labels at least
  14 px on 640-wide cards; body at least 18 px, metric labels at least 14 px on full-width cards.
  The filled cobalt button is reserved for the primary sponsor action.
- Keep the statistics block generated. Do not hand-edit numbers that the script produces, and keep
  `scripts/profile-stats-glyphs.json` covering every character the generator emits.
- The statistics marquee inside `assets/studio/cover-{light,dark}.svg` is maintained by hand; round
  its numbers down so they stay true between refreshes, and keep the README alt text in sync.
- Keep every `<picture>` element on a single line. GitHub breaks multi-line picture markup into
  separate paragraphs.
- Keep every animated SVG self-contained: inline CSS animations only, no external scripts, fonts or
  network requests, and a `prefers-reduced-motion` rule that disables motion.
- Every image on the page must animate, and each animation must belong to the subject it illustrates.
  The contact links use the local animated badges under `assets/studio/badges/`, never static
  third-party badge services.
- Keep the light and dark variants of each asset in sync.
- Keep links absolute and stable.
- Artwork copy that also exists as text (metrics, counts, descriptions) must match the README alt
  text and the projects it describes.
- Artwork lettering is outlined vector paths from Instrument Sans (structure) and Instrument Serif
  Italic (the single accent on the cover), both SIL Open Font License fonts, so GitHub renders the
  same shapes everywhere. Repeated glyph outlines live once in each SVG's `defs` block and are
  referenced with `<use href>`, keeping all artwork and the generated activity card under 900 KB.

## Validation

```powershell
npx --yes markdownlint-cli2 "README.md"
node scripts/generate-profile-stats.mjs   # requires GITHUB_TOKEN
```

## Change boundaries

- Do not commit, push, tag or change GitHub settings unless the user explicitly authorizes it.
- Do not add AI-attribution or generated-by-footers to commits, pull requests or documentation.
