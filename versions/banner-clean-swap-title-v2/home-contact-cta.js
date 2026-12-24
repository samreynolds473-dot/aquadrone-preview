(() => {
  // Hebrew home only. These two buttons keep href="tel:+972534641133" as the no-JS fallback.
  // Touch phones (pointer: coarse) keep the tel: link so the call option can open.
  // Desktop mouse (pointer: fine), or a wide viewport when the browser reports no pointer type,
  // scrolls to the existing #contact section.
  const buttons = [
    document.querySelector(".header-cta a.quote-cta"),
    document.querySelector(".hero-side a.btn.btn-primary.btn-lg"),
  ].filter(Boolean);
  const contact = document.getElementById("contact");
  if (!contact || !buttons.length) return;

  const coarse = window.matchMedia("(pointer: coarse)");
  const fine = window.matchMedia("(pointer: fine)");

  const goesToContact = () => {
    if (coarse.matches) return false;
    if (fine.matches) return true;
    return window.innerWidth >= 821;
  };

  buttons.forEach((btn) => {
    btn.addEventListener("click", (event) => {
      if (!goesToContact()) return;
      event.preventDefault();
      contact.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
})();
