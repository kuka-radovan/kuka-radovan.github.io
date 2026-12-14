const fonts = "node_modules/@fontsource-variable/archivo/files";

export default function (eleventyConfig) {
  // CSS is written next to its layout/component and inlined into <head>.
  // Buckets keep the order: "global" (tokens, base, layout) before "default" (components).
  eleventyConfig.addBundle("css");
  // Component scripts, inlined as one module at the end of <body>.
  eleventyConfig.addBundle("js");

  // Items whose `key` equals `value` (Nunjucks' selectattr only tests truthiness).
  eleventyConfig.addFilter("where", (items, key, value) => items.filter((item) => item[key] === value));

  // Keeps an e-mail address out of the HTML for harvesters: reversed, then Base64.
  // contact.js turns it back only when someone clicks the button.
  eleventyConfig.addFilter("obfuscateEmail", (email) => btoa([...email].reverse().join("")));

  eleventyConfig.addGlobalData("currentYear", new Date().getFullYear());

  eleventyConfig.addPassthroughCopy({ "src/img": "img" });
  eleventyConfig.addPassthroughCopy({ "src/files": "files" });
  // Winter snow script, loaded only in season (see components/winter/winter-season.js); winter.css.njk builds its CSS.
  eleventyConfig.addPassthroughCopy({ "src/_includes/components/winter/winter.js": "winter/winter.js" });
  // Inter "&" (see src/fonts/README.md): copied as is, its README is not a page.
  eleventyConfig.addPassthroughCopy({ "src/fonts": "fonts" });
  eleventyConfig.ignores.add("src/fonts/**");
  eleventyConfig.addPassthroughCopy({
    [`${fonts}/archivo-latin-standard-normal.woff2`]: "fonts/archivo-latin-standard-normal.woff2",
    [`${fonts}/archivo-latin-ext-standard-normal.woff2`]: "fonts/archivo-latin-ext-standard-normal.woff2",
  });
}

export const config = {
  dir: {
    input: "src",
    output: "_site",
  },
};
