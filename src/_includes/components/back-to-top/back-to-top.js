// Show the back-to-top button only while the hero is out of view.
for (const button of document.querySelectorAll(".back-to-top")) {
  const hero = document.querySelector(".hero");
  if (!hero) continue;

  new IntersectionObserver(([entry]) => {
    button.toggleAttribute("data-visible", !entry.isIntersecting);
  }).observe(hero);
}
