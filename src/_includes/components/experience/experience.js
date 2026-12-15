// Older jobs start collapsed; the button shows and hides them.
//
// Opening and closing are one animation played forwards or backwards: each frame sets
// the list's height, its opacity and the page's scroll from the same eased progress.
// The easing is symmetric, so closing looks exactly like opening in reverse.
const DURATION_MS = 700;
const REVEALED_LIST_VIEWPORT_SHARE = 0.3;
const TOGGLE_VIEWPORT_MARGIN = 16;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const pageTop = (element) => element.getBoundingClientRect().top + scrollY;
const maxScroll = () => document.documentElement.scrollHeight - innerHeight;

// Runs `frame(eased)` with eased going 0 → 1, then resolves.
const animate = (frame) =>
  new Promise((resolve) => {
    const start = performance.now();
    const step = (now) => {
      const progress = reducedMotion.matches ? 1 : Math.min((now - start) / DURATION_MS, 1);
      frame(easeInOutCubic(progress));
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        resolve();
      }
    };
    requestAnimationFrame(step);
  });

for (const experience of document.querySelectorAll(".experience")) {
  const older = experience.querySelector(".experience__older");
  const toggle = experience.querySelector(".experience__toggle");
  if (!toggle) continue;

  let animating = false;
  let toggleTopBeforeOpen = 0;
  let scrollAfterOpen = 0;

  // Sets how much of the list shows (0 = none, 1 = all) and where the page is scrolled.
  const show = (fullHeight, shown, scroll) => {
    older.style.height = `${fullHeight * shown}px`;
    older.style.opacity = shown;
    window.scrollTo({ top: scroll, behavior: "instant" });
  };

  const run = async (change) => {
    animating = true;
    older.setAttribute("data-animating", "");
    await change();
    older.removeAttribute("data-animating");
    older.style.removeProperty("height");
    older.style.removeProperty("opacity");
    animating = false;
  };

  // The list unrolls while the page scrolls down so its top lands in the upper part of the screen.
  const open = () =>
    run(async () => {
      toggleTopBeforeOpen = toggle.getBoundingClientRect().top;
      older.style.height = "0px";
      older.removeAttribute("data-collapsed");
      toggle.setAttribute("aria-expanded", "true");

      const fullHeight = older.scrollHeight;
      const from = scrollY;
      const wanted = pageTop(older) - innerHeight * REVEALED_LIST_VIEWPORT_SHARE;
      const to = clamp(wanted, from, maxScroll() + fullHeight);

      await animate((eased) => show(fullHeight, eased, from + (to - from) * eased));
      scrollAfterOpen = scrollY;
    });

  // The reverse: the list rolls up while the page scrolls back so the button ends where it was
  // before opening, or, if the reader has scrolled since, where it is now (kept on screen).
  const close = () =>
    run(async () => {
      toggle.setAttribute("aria-expanded", "false");

      const fullHeight = older.offsetHeight;
      const lowestToggleTop = innerHeight - toggle.offsetHeight - TOGGLE_VIEWPORT_MARGIN;
      const toggleTop =
        scrollY === scrollAfterOpen
          ? toggleTopBeforeOpen
          : clamp(toggle.getBoundingClientRect().top, TOGGLE_VIEWPORT_MARGIN, lowestToggleTop);
      const from = scrollY;
      const to = Math.max(pageTop(toggle) - fullHeight - toggleTop, 0);

      await animate((eased) => show(fullHeight, 1 - eased, from + (to - from) * eased));
      older.setAttribute("data-collapsed", "");
    });

  toggle.addEventListener("click", () => {
    if (animating) return;
    if (older.hasAttribute("data-collapsed")) {
      open();
    } else {
      close();
    }
  });
}
