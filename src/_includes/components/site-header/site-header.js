// Remember the language picked by hand, so the server's language redirect on "/" respects it.
const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

for (const link of document.querySelectorAll(".lang-switch__link")) {
  link.addEventListener("click", () => {
    document.cookie = `lang=${link.hreflang}; path=/; max-age=${ONE_YEAR_IN_SECONDS}; samesite=lax; secure`;
  });
}

// Close the small-screen menu after choosing a link, on Escape, or on a click outside.
for (const menu of document.querySelectorAll(".site-menu")) {
  const close = () => {
    menu.open = false;
  };

  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) close();
  });

  menu.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.open) {
      close();
      menu.querySelector("summary").focus();
    }
  });

  document.addEventListener("click", (event) => {
    if (menu.open && !menu.contains(event.target)) close();
  });
}
