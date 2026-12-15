// Builds the share image (og:image) from the same data as the website (src/_data):
// `npm run og` writes it to src/img/… (ogImage.url). Always without the winter look.
//
// The template is src/_includes/og/og.njk; Chrome takes the screenshot through
// playwright-core (installed Google Chrome, or CHROME_PATH).
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import nunjucks from "nunjucks";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../../", import.meta.url));
const data = (name) => JSON.parse(readFileSync(join(root, "src/_data", `${name}.json`), "utf8"));
const fileUrl = (path) => pathToFileURL(join(root, path)).href;
const fonts = "node_modules/@fontsource-variable/archivo/files";

const site = data("site");
const ogImage = data("ogImage");

// og.css lays the image out at 1200 × 630; the PNG gets twice the pixels,
// so the text stays sharp on retina screens and in enlarged previews.
const PIXEL_RATIO = 2;
const layout = { width: ogImage.width / PIXEL_RATIO, height: ogImage.height / PIXEL_RATIO };

const viewModel = {
  site,
  layout,
  roles: site.roles.map(({ label }) => label.en ?? label),
  // "www." tells people it is a website; that address redirects to site.url.
  domain: `www.${new URL(site.url).host}`,
  photo: fileUrl(`src${site.photo}`),
  fonts: {
    latin: fileUrl(`${fonts}/archivo-latin-standard-normal.woff2`),
    latinExt: fileUrl(`${fonts}/archivo-latin-ext-standard-normal.woff2`),
  },
};

async function launch() {
  if (process.env.CHROME_PATH) return chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    return await chromium.launch({ channel: "chrome" });
  } catch {
    console.error("Google Chrome not found. Install it, or set CHROME_PATH to a Chrome/Chromium binary.");
    process.exit(1);
  }
}

const templates = new nunjucks.Environment(new nunjucks.FileSystemLoader(join(root, "src/_includes")), { autoescape: true });
const tmp = mkdtempSync(join(tmpdir(), "og-"));
const browser = await launch();
try {
  const page = await browser.newPage({
    viewport: { width: layout.width, height: layout.height },
    deviceScaleFactor: PIXEL_RATIO,
  });
  const html = join(tmp, "og.html");
  writeFileSync(html, templates.render("og/og.njk", viewModel));
  await page.goto(pathToFileURL(html).href);
  await page.evaluate("document.fonts.ready");
  const out = join(root, "src", ogImage.url);
  await page.screenshot({ path: out });
  console.log(`Share image written: ${out.slice(root.length)}`);
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}
