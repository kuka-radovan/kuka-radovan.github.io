// Winter look: from December to the end of January, loads the snow (winter.css
// and winter.js, built from this folder). Out of season the page holds nothing
// else of it. The snow then fades in once its files arrive (see winter.css).
// Included only when site.winterModeEnabled is true, and never on bare pages such as 404 (see base.njk).
const DECEMBER = 11;
const JANUARY = 0;
const month = new Date().getMonth();

if (month === DECEMBER || month === JANUARY) {
  document.documentElement.setAttribute("data-winter", "");

  const style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = "/winter/winter.css";

  const script = document.createElement("script");
  script.type = "module";
  script.src = "/winter/winter.js";

  document.head.append(style, script);
}
