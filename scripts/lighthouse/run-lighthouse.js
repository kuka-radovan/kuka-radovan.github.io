// Runs Lighthouse on the built site (_site/) for every page and form factor
// and fails when any category scores below 100.
//
// `npm run lighthouse` builds first. Reports go to .cache/lighthouse/.
// Chrome comes from playwright-core (installed Google Chrome, or CHROME_PATH).
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { createBrotliCompress } from "node:zlib";
import lighthouse from "lighthouse";
import desktopConfig from "lighthouse/core/config/desktop-config.js";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../../", import.meta.url));
const siteDir = join(root, "_site");
const reportDir = join(root, ".cache/lighthouse");

const PAGES = ["/", "/en/"];
const FORM_FACTORS = { mobile: undefined, desktop: desktopConfig };
const CATEGORIES = ["performance", "accessibility", "best-practices", "seo"];
const TARGET_SCORE = 100;
const DEBUGGING_PORT = 9223;

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf",
  ".webmanifest": "application/manifest+json",
};
const COMPRESSED_TYPES = [".html", ".css", ".js", ".json", ".xml", ".txt", ".svg", ".webmanifest"];

function filePath(urlPath) {
  const path = join(siteDir, normalize(decodeURIComponent(urlPath)));
  if (!path.startsWith(siteDir)) return undefined;
  if (existsSync(path) && statSync(path).isDirectory()) return join(path, "index.html");
  return path;
}

// Serves _site/ compressed, like Cloudflare does in production.
function serveSite() {
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url, "http://localhost");
    const found = filePath(pathname);
    const path = found && existsSync(found) ? found : join(siteDir, "404.html");
    const extension = extname(path);

    response.statusCode = path === found ? 200 : 404;
    response.setHeader("Content-Type", CONTENT_TYPES[extension] ?? "application/octet-stream");
    if (COMPRESSED_TYPES.includes(extension)) {
      response.setHeader("Content-Encoding", "br");
      createReadStream(path).pipe(createBrotliCompress()).pipe(response);
    } else {
      createReadStream(path).pipe(response);
    }
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

async function launchChrome() {
  const options = { args: [`--remote-debugging-port=${DEBUGGING_PORT}`] };
  if (process.env.CHROME_PATH) return chromium.launch({ ...options, executablePath: process.env.CHROME_PATH });
  try {
    return await chromium.launch({ ...options, channel: "chrome" });
  } catch {
    console.error("Google Chrome not found. Install it, or set CHROME_PATH to a Chrome/Chromium binary.");
    process.exit(1);
  }
}

function reportName(page, formFactor) {
  const slug = page.replaceAll("/", "") || "sk";
  return `${slug}-${formFactor}`;
}

// Only audits that count towards the score; insights with weight 0 are hints.
function failedAudits(lhr, category) {
  return lhr.categories[category].auditRefs
    .filter((ref) => ref.weight > 0)
    .map((ref) => lhr.audits[ref.id])
    .filter((audit) => audit.score !== null && audit.score < 1)
    .map((audit) => `      - ${audit.id}: ${audit.title}${audit.displayValue ? ` (${audit.displayValue})` : ""}`);
}

if (!existsSync(siteDir)) {
  console.error("No _site/. Run `npm run build` first.");
  process.exit(1);
}
mkdirSync(reportDir, { recursive: true });

const server = await serveSite();
const baseUrl = `http://127.0.0.1:${server.address().port}`;
const browser = await launchChrome();
let allPerfect = true;

try {
  for (const page of PAGES) {
    for (const [formFactor, config] of Object.entries(FORM_FACTORS)) {
      const options = { port: DEBUGGING_PORT, onlyCategories: CATEGORIES, output: "html", logLevel: "error" };
      const { lhr, report } = await lighthouse(`${baseUrl}${page}`, options, config);
      const name = reportName(page, formFactor);
      writeFileSync(join(reportDir, `${name}.html`), report);

      const scores = CATEGORIES.map((category) => Math.round(lhr.categories[category].score * 100));
      console.log(`${page} ${formFactor}: ${CATEGORIES.map((c, i) => `${c} ${scores[i]}`).join(", ")}`);

      CATEGORIES.forEach((category, i) => {
        if (scores[i] >= TARGET_SCORE) return;
        allPerfect = false;
        console.log(`    ${category}:\n${failedAudits(lhr, category).join("\n")}`);
      });
    }
  }
} finally {
  await browser.close();
  server.close();
}

console.log(`Reports: ${reportDir}`);
if (!allPerfect) process.exit(1);
