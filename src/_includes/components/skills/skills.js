// Skills filter. Changing the category animates the chip cloud in three steps:
// chips that leave fade out, the chips that stay glide to their new places
// (FLIP) while the list height eases to its new size, then new chips pop in.
for (const skills of document.querySelectorAll(".skills")) {
  const filter = skills.querySelector(".skills__filter");
  const list = skills.querySelector(".skills__list");
  const buttons = [...filter.querySelectorAll("[data-filter]")];
  const chips = [...list.querySelectorAll(".skills__chip")];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
  const EASE_IN = "cubic-bezier(0.5, 0, 0.9, 0.4)";
  const MOVE = 560;
  const HIDDEN_STATE = { opacity: 0, transform: "scale(0.82) translateY(6px)" };
  const SHOWN_STATE = { opacity: 1, transform: "none" };

  let current = "all";
  // Bumped on every change, so a late step of an interrupted change does nothing.
  let run = 0;

  const apply = (key) => {
    if (key === current) return;
    current = key;
    const token = ++run;

    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.filter === key));
    }

    // Drop any animation of an interrupted change (its fill too, so no chip stays
    // faded out). The hidden attributes still describe that change's start state.
    for (const animation of list.getAnimations({ subtree: true })) animation.cancel();

    const matches = (chip) => key === "all" || chip.dataset.category === key;
    const leaving = chips.filter((chip) => !chip.hidden && !matches(chip));
    const entering = chips.filter((chip) => chip.hidden && matches(chip));
    const staying = chips.filter((chip) => !chip.hidden && matches(chip));

    if (reducedMotion.matches) {
      for (const chip of leaving) chip.hidden = true;
      for (const chip of entering) chip.hidden = false;
      return;
    }

    const fadeOut = Promise.all(
      leaving.map((chip, i) =>
        chip
          .animate([SHOWN_STATE, HIDDEN_STATE], {
            duration: 280,
            delay: Math.min(i * 9, 150),
            easing: EASE_IN,
            fill: "forwards",
          })
          .finished.catch(() => {}),
      ),
    );

    fadeOut.then(() => {
      if (token !== run) return;

      // First: where things are now.
      const startHeight = list.getBoundingClientRect().height;
      const startRects = new Map(staying.map((chip) => [chip, chip.getBoundingClientRect()]));

      // Last: the new layout.
      for (const chip of leaving) {
        for (const animation of chip.getAnimations()) animation.cancel();
        chip.hidden = true;
      }
      for (const chip of entering) chip.hidden = false;
      const endHeight = list.getBoundingClientRect().height;

      // Invert and play.
      if (Math.abs(endHeight - startHeight) > 0.5) {
        list.animate([{ height: `${startHeight}px` }, { height: `${endHeight}px` }], {
          duration: MOVE,
          easing: EASE_OUT,
        });
      }
      for (const chip of staying) {
        const from = startRects.get(chip);
        const to = chip.getBoundingClientRect();
        const dx = from.left - to.left;
        const dy = from.top - to.top;
        if (dx || dy) {
          chip.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], {
            duration: MOVE,
            easing: EASE_OUT,
          });
        }
      }

      // New chips wait until the others have mostly settled, then pop in one by one.
      const delay = leaving.length && staying.length ? MOVE * 0.7 : 0;
      entering.forEach((chip, i) => {
        chip.animate([HIDDEN_STATE, SHOWN_STATE], {
          duration: 560,
          delay: delay + Math.min(i * 16, 300),
          easing: EASE_OUT,
          fill: "backwards",
        });
      });
    });
  };

  filter.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (button) apply(button.dataset.filter);
  });

  filter.hidden = false;
}
