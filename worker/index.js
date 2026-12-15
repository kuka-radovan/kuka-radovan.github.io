// Runs only for "/" (see run_worker_first in wrangler.jsonc).
// Sends visitors whose browser prefers English or a language the site doesn't have to /en/.
// A language picked in the language switch (cookie "lang") always wins.

const ENGLISH_URL = "/en/";
const SLOVAK_READERS = ["sk", "cs"];
const SITE_LANGUAGES = [...SLOVAK_READERS, "en"];
const LANGUAGE_COOKIE = /(?:^|;\s*)lang=(sk|en)(?:;|$)/;

function chosenLanguage(request) {
  return request.headers.get("Cookie")?.match(LANGUAGE_COOKIE)?.[1];
}

// "en-GB,en;q=0.9,sk;q=0.8" → ["en", "en", "sk"], most preferred first
function preferredLanguages(acceptLanguage) {
  return acceptLanguage
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const quality = params.find((param) => param.trim().startsWith("q="));
      return { code: tag.split("-")[0].toLowerCase(), weight: quality ? Number(quality.trim().slice(2)) : 1 };
    })
    .filter(({ code, weight }) => code && code !== "*" && weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .map(({ code }) => code);
}

// Search engines usually send no Accept-Language: they get the Slovak default.
function wantsEnglish(request) {
  const chosen = chosenLanguage(request);
  if (chosen) return chosen === "en";

  const acceptLanguage = request.headers.get("Accept-Language");
  if (!acceptLanguage) return false;

  const bestMatch = preferredLanguages(acceptLanguage).find((code) => SITE_LANGUAGES.includes(code));
  return !SLOVAK_READERS.includes(bestMatch);
}

// The answer for "/" depends on these headers, so caches must keep them apart.
function variesByLanguage(response) {
  const varied = new Response(response.body, response);
  varied.headers.append("Vary", "Accept-Language, Cookie");
  return varied;
}

export default {
  async fetch(request, env) {
    if (wantsEnglish(request)) {
      return variesByLanguage(new Response(null, { status: 302, headers: { Location: ENGLISH_URL } }));
    }
    return variesByLanguage(await env.ASSETS.fetch(request));
  },
};
