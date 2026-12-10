// Files the CV is built from. Their hash is stored next to the PDF, so the site
// build can warn when the data changed and the PDF wasn't rebuilt (check-cv.js).
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../../", import.meta.url));
export const hashFile = join(root, "scripts/cv/cv.sha256");

const files = [
  "src/_data/site.json",
  "src/_data/experience.json",
  "src/_data/education.json",
  "src/_data/skills.json",
  "src/_data/languages.json",
  "src/_data/interests.json",
  "src/_data/recommendations.json",
  "src/_data/i18n.json",
  "src/_data/cv.json",
  "src/_includes/css/tokens.css",
  "src/_includes/cv/cv.njk",
  "src/_includes/cv/cv.css",
  "scripts/cv/build-cv.js",
];

export function inputsHash() {
  const hash = createHash("sha256");
  const fonts = readdirSync(join(root, "scripts/cv/fonts")).filter((f) => f.endsWith(".ttf")).sort();
  const ampersand = readdirSync(join(root, "src/fonts")).filter((f) => f.endsWith(".woff2")).sort();
  const all = [...files, ...fonts.map((f) => `scripts/cv/fonts/${f}`), ...ampersand.map((f) => `src/fonts/${f}`)];
  for (const file of all) {
    hash.update(file);
    hash.update(readFileSync(join(root, file)));
  }
  return hash.digest("hex");
}
