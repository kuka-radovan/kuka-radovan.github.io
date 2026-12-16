# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

The personal site (Eleventy 3 + Nunjucks), `kuka-radovan/personal-website`, served at radovankuka.sk.

## Commands

There are no tests or formatter. To check a change, run `npm run build` and look at the HTML in `_site/`.

`npm run lint` runs ESLint on JS, Stylelint on `src/**/*.css` (BEM class names enforced) and html-validate on the built `_site/` HTML. Each also runs alone: `lint:js`, `lint:css`, `lint:html`.

`npm run lighthouse` builds the site, serves `_site/` locally (Brotli, like Cloudflare) and runs Lighthouse on `/` and `/en/`, mobile and desktop, in a temporary headless Chrome (installed Google Chrome or `CHROME_PATH`). It fails when any category is below 100 and lists the scored audits that failed. HTML reports go to `.cache/lighthouse/`.

## Website architecture

**No client framework, no CSS build.** CSS and JS are inlined into each page through Eleventy bundles (`eleventy.config.js`):

- Each component lives in `src/_includes/components/<name>/` as `<name>.njk` plus optional `<name>.css` and `<name>.js`.
- The `.njk` file registers its own assets at the top: `{% css %}{% include "components/x/x.css" %}{% endcss %}` and `{% js %}...{% endjs %}`.
- Some folders hold only shared CSS (`button`, `card`, `section`). Components that use them include that CSS too; the bundle drops duplicates.
- `layouts/base.njk` puts global CSS (tokens, fonts, base, layout) in the `"global"` bucket so it comes before component CSS. All JS goes out as one `<script type="module">` at the end of `<body>`.
- Component JS is plain DOM code that loops over its root elements (`for (const x of document.querySelectorAll(".x"))`). The first paint must already look like the state JS sets, so nothing jumps on load. Handle the no-JS case in CSS with `@media (scripting: none)`; don't reveal or collapse things from the script.

**CSS conventions.** BEM-style class names (`.hero__title`, `.skills__chip--yellow`). All colors, type sizes, borders and spacing come from `src/_includes/css/tokens.css`; use those tokens, not one-off values. Fluid sizing uses `cqw` against `.page` (a container) and, on wide screens, the `--fit` unit (tied to `svh`) so the hero fits the first screen.

**Two languages.** Slovak is the default at `/`, English at `/en/`.

- `src/sk/index.njk` and `src/en/index.njk` are thin pages that include the same components. The `*.11tydata.json` in each folder sets `lang` and the layout.
- All UI text lives in `src/_data/i18n.json`, keyed by language. Components read it as `i18n[lang]`. Add new strings for both `sk` and `en`.
- Language-neutral content lives in `src/_data/site.json` (name, roles, stats, social links, languages) and `src/_data/skills.json`. A skill label is either a plain string or `{ "sk": ..., "en": ... }`.
- `base.njk` builds the title, canonical, hreflang and Open Graph tags from `site.languages`.

**CV (PDF).** `npm run cv` prints the CV from the same `src/_data` as the site to `src/files/kuka-CV.pdf` (the "Download CV" link). Its e-mail and phone come only from `CV_EMAIL` / `CV_PHONE` (`.env`, see `.env.example`), never from git; `site.email` is an alias for the website only and never goes into the CV. Template: `src/_includes/cv/` (in `_includes`, so Eleventy doesn't output it); CV-only settings (languages to build, skill order and highlights, how many positions get full detail): `src/_data/cv.json`. `scripts/cv/build-cv.js` renders it with Nunjucks and prints it with playwright-core and the installed Google Chrome (or `CHROME_PATH`). The layout is one column with real text and static TrueType fonts (`scripts/cv/fonts/`) so CV parsers (ATS) read it. `npm run build` warns (`check:cv`) when the CV inputs changed since the last `npm run cv`; rebuild and commit the PDF together with the data change.

**Ampersand.** Archivo's `&` is replaced everywhere (site and CV) by Inter's: `src/fonts/inter-ampersand-<weight>.woff2` hold only that glyph, the "Inter Ampersand" face (`unicode-range: U+0026`, in `fonts.css` and the CV template) comes first in `--font-sans` and the CV's font stacks. See `src/fonts/README.md`.

**Custom filter.** `where(items, key, value)` filters by exact equality (Nunjucks' `selectattr` only tests truthiness).

## Agent skills

`skills-lock.json` pins the `eleventy-nunjucks` skill (installed into `.agents/` and `.claude/skills/`, both gitignored; restore with `npx skills install`). Its `references/` cover Eleventy config, data cascade and Nunjucks details.
