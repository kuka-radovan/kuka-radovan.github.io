# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

The personal site (Eleventy 3 + Nunjucks), `kuka-radovan/kuka-radovan.github.io`, served at radovankuka.com.

## Commands

There are no tests or formatter. To check a change, run `npm run build` and look at the HTML in `_site/`.

`npm run lint` runs ESLint on JS, Stylelint on `src/**/*.css` (BEM class names enforced) and html-validate on the built `_site/` HTML. Each also runs alone: `lint:js`, `lint:css`, `lint:html`.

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

**Custom filter.** `where(items, key, value)` filters by exact equality (Nunjucks' `selectattr` only tests truthiness).

## Agent skills

`skills-lock.json` pins the `eleventy-nunjucks` skill (installed into `.agents/` and `.claude/skills/`, both gitignored; restore with `npx skills install`). Its `references/` cover Eleventy config, data cascade and Nunjucks details.
