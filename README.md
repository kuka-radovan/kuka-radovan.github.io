# radovankuka.sk

Personal website built with Eleventy 3 and Nunjucks. No client framework, no CSS build. It is served by Cloudflare Workers.

## Setup

Requires Node 26 (see `.nvmrc`).

```sh
npm ci
npm start        # dev server with live reload
```

## Commands

| Command | What it does |
| --- | --- |
| `npm start` | Eleventy dev server |
| `npm run build` | Build to `_site/`, check links, warn if the CV PDF is out of date |
| `npm run lint` | ESLint, Stylelint (BEM class names) and html-validate on `_site/` |
| `npm run cv` | Print the CV to `src/files/kuka-CV.pdf` |

There are no tests. To check a change, build and look at the HTML in `_site/`.

## Project layout

- `src/sk/`, `src/en/`: the two language versions. Slovak is at `/`, English at `/en/`.
- `src/_includes/components/<name>/`: one folder per component (`.njk`, plus `.css` and `.js` if needed). CSS and JS are inlined into the page.
- `src/_includes/css/tokens.css`: colors, type sizes and spacing. Use these tokens.
- `src/_data/i18n.json`: all UI text, for both `sk` and `en`.
- `src/_data/site.json`, `skills.json`: content that doesn't depend on language.
- `src/_includes/cv/`, `src/_data/cv.json`, `scripts/cv/`: the CV template and build script.
- `worker/index.js`: Cloudflare Worker for the language redirect.

## CV

The CV is built from the same data as the site. Contacts come only from `.env`:

```sh
cp .env.example .env   # fill in CV_EMAIL and CV_PHONE
npm run cv
```

It prints with the installed Google Chrome (or `CHROME_PATH`). Commit the new PDF together with the data change.

## Language redirect

The Worker runs only for `/` (`run_worker_first` in `wrangler.jsonc`). It sends visitors to `/en/` when their browser prefers English or a language the site doesn't have. Slovak and Czech stay on `/`. A language picked in the language switch is saved in the `lang` cookie and always wins.

Try it locally:

```sh
npm run build
npx wrangler dev
curl -sI -H "Accept-Language: en-US" http://localhost:8787/   # 302 to /en/
curl -sI -H "Accept-Language: sk-SK" http://localhost:8787/   # 200
```

## Deploy

Cloudflare Workers builds `_site/` and deploys it from `master` (config in `wrangler.jsonc`).
