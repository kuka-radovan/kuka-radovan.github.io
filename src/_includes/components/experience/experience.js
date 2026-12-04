// Older jobs start collapsed; the button shows and hides them.
for (const experience of document.querySelectorAll(".experience")) {
  const older = experience.querySelector(".experience__older");
  const toggle = experience.querySelector(".experience__toggle");
  if (!toggle) continue;

  const setOpen = (open) => {
    older.inert = !open;
    older.toggleAttribute("data-collapsed", !open);
    toggle.setAttribute("aria-expanded", String(open));
  };

  toggle.addEventListener("click", () => setOpen(older.inert));

  setOpen(false);
}
