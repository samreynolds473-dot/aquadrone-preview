(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rtl = document.documentElement.dir === 'rtl';

  $$('.air-vid').forEach(v => {
    if (!reduce) return;
    v.removeAttribute('autoplay');
    v.pause();
    v.removeAttribute('src');
    $$('source', v).forEach(s => s.remove());
    v.load();
  });
  if (!reduce) {
    const wide = matchMedia('(min-width: 821px)');
    const syncAir = () => $$('.air-vid').forEach(v => {
      const on = v.classList.contains('air-vid-wide') ? wide.matches : v.classList.contains('air-vid-port') ? !wide.matches : true;
      if (on) v.play().catch(() => {});
      else v.pause();
    });
    syncAir();
    wide.addEventListener('change', syncAir);
  }

  const initCarousel = (carousel) => {
  const slides = $$('.film-slide', carousel);
  const sources = slides.map(s => {
    const img = $('img', s);
    const cap = $('figcaption', s);
    return { src: img.getAttribute('src'), alt: img.getAttribute('alt') || '', cap: cap ? cap.textContent.trim() : '' };
  });
  const n = sources.length;
  if (!n) return;
  const dotsWrap = $('.film-dots', carousel);
  const viewport = $('.film-viewport', carousel);
  const stage = document.createElement('div');
  stage.className = 'film-stage';
  viewport.appendChild(stage);
  slides.forEach(s => { s.classList.add('film-source'); s.setAttribute('aria-hidden', 'true'); });
  const copies = 6;
  const strip = [];
  for (let c = 0; c < copies; c++) sources.forEach((_, i) => strip.push(i));
  let cursor = n * 2;
  let timer = 0;
  let paused = reduce;
  let touching = false;
  let dragged = false;
  let startX = 0;
  let dx = 0;
  let pointerKind = 'mouse';
  let pointerDown = false;
  let recenterTimer = 0;
  const cards = strip.map((logical, i) => {
    const fig = document.createElement('figure');
    fig.className = 'film-card';
    const img = document.createElement('img');
    img.src = sources[logical].src;
    img.alt = '';
    img.draggable = false;
    fig.appendChild(img);
    if (sources[logical].cap) {
      const label = document.createElement('span');
      label.className = 'film-cap';
      label.textContent = sources[logical].cap;
      fig.appendChild(label);
    }
    fig.addEventListener('click', () => {
      if (dragged || i === cursor) return;
      cursor = i;
      layout(false);
      scheduleRecenter();
      restart();
    });
    stage.appendChild(fig);
    return fig;
  });
  const dots = sources.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'film-dot';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', (rtl ? 'תמונה ' : 'Photo ') + (i + 1));
    b.addEventListener('click', () => { goLogical(i); restart(); });
    dotsWrap.appendChild(b);
    return b;
  });
  const logicalOf = c => ((c % n) + n) % n;
  const layout = instant => {
    stage.classList.toggle('is-instant', !!instant);
    const logical = logicalOf(cursor);
    cards.forEach((card, i) => {
      const delta = i - cursor;
      card.classList.toggle('is-center', delta === 0);
      card.classList.toggle('is-next', delta === 1);
      card.classList.toggle('is-prev', delta === -1);
      card.classList.toggle('is-far-left', delta > 1);
      card.classList.toggle('is-far-right', delta < -1);
      const img = $('img', card);
      const on = delta === 0;
      img.alt = on ? sources[logical].alt : '';
      card.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    dots.forEach((d, i) => {
      const on = i === logical;
      d.classList.toggle('is-active', on);
      d.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    slides.forEach((s, i) => s.classList.toggle('is-active', i === logical));
  };
  const recenter = () => {
    const target = n * 2 + logicalOf(cursor);
    if (target === cursor) return;
    cursor = target;
    layout(true);
    stage.getBoundingClientRect();
    stage.classList.remove('is-instant');
  };
  const scheduleRecenter = () => {
    clearTimeout(recenterTimer);
    recenterTimer = setTimeout(recenter, reduce ? 0 : 580);
  };
  const step = dir => { cursor += dir; layout(false); scheduleRecenter(); };
  const next = () => step(1);
  const prev = () => step(-1);
  const goLogical = logical => {
    let best = cursor, bestAbs = Infinity;
    strip.forEach((item, i) => {
      if (item !== logical) return;
      const d = Math.abs(i - cursor);
      if (d < bestAbs) { bestAbs = d; best = i; }
    });
    if (best === cursor) return;
    cursor = best;
    layout(false);
    scheduleRecenter();
  };
  const nextBtn = $('.film-next', carousel);
  const prevBtn = $('.film-prev', carousel);
  if (nextBtn) nextBtn.addEventListener('click', () => { next(); restart(); });
  if (prevBtn) prevBtn.addEventListener('click', () => { prev(); restart(); });
  carousel.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); next(); restart(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); prev(); restart(); }
  });
  carousel.addEventListener('pointerdown', e => {
    const kind = e.pointerType || 'mouse';
    pointerDown = kind === 'mouse' || kind === 'touch';
    const btn = e.target.closest('button');
    if (btn && pointerDown) e.preventDefault();
    if (btn) return;
    touching = true;
    dragged = false;
    pointerKind = e.pointerType || 'mouse';
    startX = e.clientX;
    dx = 0;
    stop();
  });
  carousel.addEventListener('pointermove', e => { if (touching) dx = e.clientX - startX; });
  const endSwipe = () => {
    if (!touching) return;
    touching = false;
    if (dx <= -48) { dragged = true; next(); }
    else if (dx >= 48) { dragged = true; prev(); }
    dx = 0;
    if (pointerKind === 'touch') paused = false;
    restart();
  };
  const releasePointer = () => { endSwipe(); pointerDown = false; };
  carousel.addEventListener('pointerup', releasePointer);
  carousel.addEventListener('pointercancel', releasePointer);
  const stop = () => { clearInterval(timer); timer = 0; };
  const start = () => {
    stop();
    if (paused || reduce || n < 2) return;
    timer = setInterval(next, 6500);
  };
  const restart = () => { if (!touching) start(); };
  carousel.addEventListener('pointerenter', e => {
    if (e.pointerType === 'touch') return;
    paused = true;
    stop();
  });
  carousel.addEventListener('pointerleave', () => {
    paused = carousel.contains(document.activeElement);
    start();
  });
  carousel.addEventListener('focusin', e => {
    if (pointerDown && (e.target === carousel || e.target.classList.contains('film-nav') || e.target.classList.contains('film-dot'))) e.target.blur();
    paused = true;
    stop();
  });
  carousel.addEventListener('focusout', () => {
    paused = carousel.matches(':hover');
    start();
  });
  document.addEventListener('visibilitychange', () => { document.hidden ? stop() : start(); });
  layout(true);
  start();
  };
  $$('.film-carousel').forEach(initCarousel);
})();
