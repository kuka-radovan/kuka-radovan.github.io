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
