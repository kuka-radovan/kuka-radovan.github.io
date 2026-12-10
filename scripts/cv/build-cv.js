// Builds the CV as an A4 PDF from the same data as the website (src/_data):
// `npm run cv` writes it to src/files/… (site.cv, the website's "Download CV" link).
//
// The e-mail and phone come only from CV_EMAIL and CV_PHONE (.env or the shell),
// never from git. The website's e-mail (site.json) is an alias for the site only.
//
// The template is src/_includes/cv/cv.njk; CV-only settings are in src/_data/cv.json.
// Chrome prints it through playwright-core (installed Google Chrome, or CHROME_PATH).
import { mkdirSync, readFileSync, rmSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import nunjucks from "nunjucks";
import { chromium } from "playwright-core";
import { hashFile, inputsHash, root } from "./inputs.js";

const data = (name) => JSON.parse(readFileSync(join(root, "src/_data", `${name}.json`), "utf8"));
const tr = (value, lang) => (value && typeof value === "object" ? (value[lang] ?? value.en) : value);
const fileUrl = (path) => pathToFileURL(join(root, path)).href;
const shortUrl = (url) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

const site = data("site");
const experience = data("experience");
const education = data("education");
const skills = data("skills");
const languages = data("languages");
const interests = data("interests");
const recommendations = data("recommendations");
const i18n = data("i18n");
const settings = data("cv");

// Personal contacts come only from the environment, never from git.
try {
  process.loadEnvFile(join(root, ".env"));
} catch {
  // No .env file: use variables already set in the shell.
}
const env = { email: process.env.CV_EMAIL, phone: process.env.CV_PHONE };
if (!env.email || !env.phone) {
  console.error("Missing CV_EMAIL or CV_PHONE. Copy .env.example to .env and fill them in.");
  process.exit(1);
}

// The quote shown on the website and in the CV must be a verbatim part of the
// whole recommendation, so both always say exactly what the author wrote.
for (const r of recommendations.items) {
  for (const [lang, quote] of Object.entries(r.quote)) {
    const full = r.full?.[lang] ?? "";
    if (!full.includes(quote.replace(/^…|…$/g, ""))) {
      console.warn(`Recommendation by ${r.name} (${lang}): the quote is not part of the full text.`);
    }
  }
}

const fonts = [
  ["Archivo CV", 400, "Regular"],
  ["Archivo CV", 500, "Medium"],
  ["Archivo CV", 600, "SemiBold"],
  ["Archivo CV", 700, "Bold"],
  ["Archivo CV", 800, "ExtraBold"],
  ["Archivo CV Expanded", 300, "ExpandedLight"],
  ["Archivo CV Expanded", 800, "ExpandedExtraBold"],
  ["Archivo CV Expanded", 900, "ExpandedBlack"],
].map(([family, weight, file]) => ({
  family,
  weight,
  latin: fileUrl(`scripts/cv/fonts/Archivo-${file}-latin.ttf`),
  latinExt: fileUrl(`scripts/cv/fonts/Archivo-${file}-latin-ext.ttf`),
}));
// Inter's "&" (shared with the website, src/fonts), used instead of Archivo's.
const ampersand = [400, 500, 600, 700, 800, 900].map((weight) => ({
  weight,
  src: fileUrl(`src/fonts/inter-ampersand-${weight}.woff2`),
}));

// Education, with degrees from the same school and faculty under one heading.
// Only what matters in a CV; education.json keeps the programme, abstract and keywords too.
function educationGroups(lang) {
  const groups = [];
  for (const e of education.items) {
    const school = { institution: tr(e.institution, lang), faculty: tr(e.faculty, lang) };
    const degree = {
      level: tr(e.level, lang),
      degree: e.degree,
      field: tr(e.field, lang),
      period: e.period,
      examSubjects: tr(e.examSubjects, lang),
      thesis: e.thesis && { type: tr(e.thesis.type, lang), title: tr(e.thesis.title, lang) },
    };
    const last = groups.at(-1);
    if (last && last.institution === school.institution && last.faculty === school.faculty) last.degrees.push(degree);
    else groups.push({ ...school, degrees: [degree] });
  }
  return groups;
}

function viewModel(lang) {
  const t = i18n[lang];
  // Contacts, then where to look you up; one line in the CV header.
  const contacts = [
    { value: env.email, href: `mailto:${env.email}` },
    { value: env.phone, href: `tel:${env.phone.replace(/[^\d+]/g, "")}` },
    { value: tr(site.location, lang) },
  ];
  const links = [
    { value: shortUrl(site.url), href: site.url },
    ...site.social.map((s) => ({ value: shortUrl(s.url), href: s.url })),
  ];

  // Positions, newest first. Each carries its company, so a parser never has to
  // guess which employer a title belongs to.
  const jobs = [];
  for (const item of experience.items) {
    const positions = Array.isArray(item.position) ? item.position : [item.position];
    const place = [tr(item.country, lang), item.workMode && t.resume.workMode[item.workMode]].filter(Boolean).join(" · ");
    for (const p of positions) {
      const detailed = jobs.length < settings.detailedCount;
      const [start, end] = p.period.split(" – ");
      jobs.push({
        role: p.role,
        start,
        end: p.isCurrent ? t.experience.present : (end ?? start),
        color: p.color,
        company: tr(item.company, lang),
        place,
        text: tr(p.text, lang),
        compact: !detailed,
        points: detailed ? (p.points ?? []).map((x) => tr(x, lang)) : [],
        tags: detailed ? (p.tags ?? []).map((x) => x.label) : [],
      });
    }
  }

  // Skills in the order recruiters search for them (cv.json), not the website's.
  const rank = (list, key) => (list.includes(key) ? list.indexOf(key) : list.length);
  const { categories = [], order = [], highlight = [] } = settings.skills;
  const recOrder = settings.recommendations?.order ?? [];
  const skillGroups = [...skills.categories]
    .sort((a, b) => rank(categories, a.key) - rank(categories, b.key))
    .map((cat) => ({
      label: t.skills.categories[cat.key],
      color: cat.color,
      skills: skills.items
        .filter((s) => s.category === cat.key)
        .sort((a, b) => rank(order, tr(a.label, "en")) - rank(order, tr(b.label, "en")))
        .map((s) => ({ label: tr(s.label, lang), main: highlight.includes(tr(s.label, "en")) })),
    }));

  return {
    lang,
    site,
    t: t.resume,
    fonts,
    ampersand,
    photo: site.photo ? fileUrl(`src${site.photo}`) : null,
    roles: site.roles.map((r) => tr(r.label, lang)),
    contacts,
    links,
    summary: t.resume.summaryText,
    skillGroups,
    jobs,
    education: educationGroups(lang),
    languages: languages.items.map((l) => ({ label: tr(l.label, lang), level: tr(l.level, lang) })),
    interests: interests.items.map((x) => tr(x, lang)),
    recommendations: recommendations.items
      .filter((r) => r.cv)
      .sort((a, b) => rank(recOrder, a.name) - rank(recOrder, b.name))
      .map((r) => ({ quote: tr(r.quote, lang), name: r.name, role: r.role, company: r.company })),
    recommendationsTitle: t.recommendations.title,
    recommendationsUrl: `${site.social.find((s) => s.label === "LinkedIn").url}details/recommendations/`,
  };
}

// The first language gets the plain name, the others a suffix (kuka-CV-sk.pdf).
function outputPath(lang, index) {
  const suffix = index === 0 ? "" : `-${lang}`;
  return join(root, "src", site.cv.replace(/\.pdf$/, `${suffix}.pdf`));
}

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
const tmp = mkdtempSync(join(tmpdir(), "cv-"));
const browser = await launch();
try {
  // Viewport = the printable width (A4 210 mm minus the 12.5 mm side margins in cv.css,
  // 185 mm = 699 px), so the check below sees what the PDF gets.
  const page = await browser.newPage({ viewport: { width: 699, height: 1000 } });
  await page.emulateMedia({ media: "print" });
  for (const [index, lang] of settings.langs.entries()) {
    const html = join(tmp, `cv-${lang}.html`);
    writeFileSync(html, templates.render("cv/cv.njk", viewModel(lang)));
    await page.goto(pathToFileURL(html).href);
    await page.evaluate("document.fonts.ready");
    // Content wider than the page makes Chrome shrink the whole PDF to fit, so every
    // size in cv.css would print smaller than written. Stop instead.
    const width = await page.evaluate("document.documentElement.scrollWidth");
    if (width > 700) {
      console.error(`CV content is ${width}px wide, wider than the page (699px). Shorten or wrap the widest line.`);
      process.exit(1);
    }
    const out = outputPath(lang, index);
    mkdirSync(join(out, ".."), { recursive: true });
    await page.pdf({ path: out, preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
    console.log(`CV written: ${out.slice(root.length)}`);
  }
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}

// Marks which data the PDF was built from (see check-cv.js).
writeFileSync(hashFile, `${inputsHash()}\n`);
