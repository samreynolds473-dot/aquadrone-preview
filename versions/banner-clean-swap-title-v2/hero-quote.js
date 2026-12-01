(() => {
  const btn = document.querySelector(".header-cta .quote-cta");
  const hero = document.querySelector("main .hero");
  if (!btn || !hero || !("IntersectionObserver" in window)) return;
  const sync = (onHero) => btn.classList.toggle("is-hero-hidden", onHero);
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => sync(entry.isIntersecting));
  }, { threshold: 0 });
  io.observe(hero);
  const rect = hero.getBoundingClientRect();
  sync(rect.bottom > 0 && rect.top < window.innerHeight);
})();
