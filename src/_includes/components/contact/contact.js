// The address is not in the HTML (see the obfuscateEmail filter); it is decoded only on click.
for (const button of document.querySelectorAll(".contact__email")) {
  button.addEventListener("click", () => {
    const address = [...atob(button.dataset.email)].reverse().join("");
    location.href = `mailto:${address}`;
  });
}
