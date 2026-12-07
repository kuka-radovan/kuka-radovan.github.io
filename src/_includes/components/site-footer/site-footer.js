for (const year of document.querySelectorAll(".site-footer__year")) {
  year.textContent = new Date().getFullYear();
}
