# Repository Instructions

These instructions apply to the entire repository.

## Purpose

This repository renders the GitHub profile page for [TheStreamCode](https://github.com/TheStreamCode).

- `README.md` is the rendered profile page: a light/dark illustrated programme assembled from animated SVG cards in a clean, minimal editorial style.
- `assets/studio/` holds the artwork used by the page:
  - `hero-{light,dark}.svg` title card with a hairline orbital diagram and a flat terminal chip
  - `marquee-{light,dark}.svg` statistics strip
  - `synopsis-{light,dark}.svg` profile card with the Mikesoft logo icon from the site inside the orbit ring
  - `work/` Selected work plates
  - `cast/` More open source work catalogue covers
  - `pillars-`, `client-work-`, `stack-`, `support-`, `contact-`, `credits-` programme cards
  - `badges/` animated contact badges (email, LinkedIn, X, Mikesoft, GitHub), wrapped in links by the README
- `scripts/generate-profile-stats.mjs` regenerates `profile/activity-{light,dark}.svg` from GitHub data, using outlined glyphs from `scripts/profile-stats-glyphs.json` (Instrument Sans display, captions and footer).
- The synopsis card embeds the Mikesoft logo icon from mikesoft.it (`public/assets/brand/mikesoft-icon.svg` in the website repository), with the site clips and gradient stops unchanged.
- `.github/workflows/` lints Markdown and refreshes the statistics on the `profile-stats` branch.
- `assets/avatar.svg` and `assets/underline-*.svg` are legacy header artwork, no longer referenced by the redesigned README.

## Invariants

- Keep the public wording English, sentence case, second person where it addresses the reader. No
  emoji, no exclamation marks, no promotional superlatives.
- Keep the page accurate: no repository, product or metric that is not live.
- Keep the statistics block generated. Do not hand-edit numbers that the script produces, and keep
  `scripts/profile-stats-glyphs.json` covering every character the generator emits.
- The statistics marquee is maintained by hand inside `assets/studio/marquee-{light,dark}.svg`; round
  its numbers down so they stay true between refreshes, and keep the README alt text in sync.
- Keep every `<picture>` element on a single line. GitHub breaks multi-line picture markup into
  separate paragraphs.
- Keep every animated SVG self-contained: inline CSS animations only, no external scripts, fonts or
  network requests, and a `prefers-reduced-motion` rule that disables motion.
- Every image on the page must animate. The contact links use the local animated badges under
  `assets/studio/badges/`, never static third-party badge services.
- Keep the light and dark variants of each asset in sync.
- Keep links absolute and stable.
- Artwork copy that also exists as text (metrics, counts, descriptions) must match the README alt
  text and the projects it describes.
- Artwork lettering is outlined vector paths from Instrument Sans (structure) and Instrument Serif
  Italic (the single accent on the hero), both SIL Open Font License fonts, so GitHub renders the
  same shapes everywhere.

## Validation

```powershell
npx --yes markdownlint-cli2 "README.md"
node scripts/generate-profile-stats.mjs   # requires GITHUB_TOKEN
```

## Change boundaries

- Do not commit, push, tag or change GitHub settings unless the user explicitly authorizes it.
- Do not add AI-attribution or generated-by-footers to commits, pull requests or documentation.
