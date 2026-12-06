(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hero plays the matching rendition. Phones never request the desktop file.
  const hv = $('#heroVideo');
  const mobile = matchMedia('(max-width: 820px)');
  const pickSrc = (video) => mobile.matches && video.dataset.srcMobile ? video.dataset.srcMobile : (video.dataset.srcDesktop || video.dataset.src);
  if (hv && !reduce) {
    hv.preload = 'auto';
    hv.src = pickSrc(hv);
    const kick = () => hv.play().catch(() => {});
    if (hv.readyState >= 2) kick();
    else hv.addEventListener('loadeddata', kick, { once: true });
  }
  const armLazy = (video) => {
    if (!video || video.dataset.armed) return;
    video.dataset.armed = '1';
    if (reduce) return;
    const start = () => {
      if (video.src) return;
      video.preload = 'metadata';
      video.src = pickSrc(video);
      video.play().catch(() => {});
    };
    const vio = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      start();
      vio.disconnect();
    }, { rootMargin: '240px' });
    vio.observe(video);
  };

  // contact background: reduced motion keeps the poster only
  const cv = $('.contact > video');
  if (cv && reduce) {
    cv.removeAttribute('autoplay');
    cv.pause();
    cv.removeAttribute('src');
    $$('source', cv).forEach(s => s.remove());
    cv.load();
  }

  // header
  const header = $('#header');
  const onScroll = () => header.classList.toggle('scrolled', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // mobile nav
  const mnav = $('#mnav');
  if ($('#burger') && mnav) $('#burger').onclick = () => mnav.classList.add('open');
  if ($('#mclose') && mnav) $('#mclose').onclick = () => mnav.classList.remove('open');
  $$('a', mnav).forEach(a => a.addEventListener('click', () => mnav.classList.remove('open')));

  // reveal + counters
  const count = el => {
    const to = +el.dataset.to, t0 = performance.now(), d = 1600;
    const tick = t => { const p = Math.min(1, (t - t0) / d); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); };
    reduce ? (el.textContent = to) : requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in', 'in-view');
    $$('.count', e.target).forEach(count);
    io.unobserve(e.target);
  }), { threshold: .15, rootMargin: '0px 0px -6% 0px' });
  $$('.rv').forEach(el => io.observe(el));

  // Logo strip: one half is wider than 2560px, and the loop moves at about 40px/s.
  $$('.marquee .track').forEach(track => {
    const half = $('.half', track);
    if (!half) return;
    const apply = () => {
      const w = half.scrollWidth;
      if (w > 0) track.style.animationDuration = (w / 40) + 's';
    };
    apply();
    addEventListener('resize', apply);
  });

  // Below the fold: poster only until the film is about to enter view.
  $$('.lazyvid').forEach(armLazy);

  // sectors accordion — linked cards navigate; unlinked cards still toggle
  $$('.sector').forEach(s => {
    if (s.tagName === 'A') return;
    s.addEventListener('click', () => {
      const open = s.classList.contains('open');
      $$('.sector').forEach(x => x.classList.remove('open'));
      if (!open) s.classList.add('open');
    });
  });

  // FAQ
  $$('.qa button').forEach(b => b.addEventListener('click', () => {
    const qa = b.parentElement, open = qa.classList.toggle('open');
    b.setAttribute('aria-expanded', open);
  }));

  // before/after — every .ba slider, including the small row
  $$('.ba').forEach(ba => {
    let drag = false;
    $$('img', ba).forEach(img => { img.draggable = false; img.setAttribute('draggable', 'false'); });
    const set = p => { p = Math.max(2, Math.min(98, p)); ba.style.setProperty('--pos', p + '%'); ba.setAttribute('aria-valuenow', Math.round(p)); };
    const fromEvt = e => { const r = ba.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
    const blockSelect = e => e.preventDefault();
    ba.addEventListener('pointerdown', e => { e.preventDefault(); drag = true; ba.setPointerCapture(e.pointerId); fromEvt(e); });
    ba.addEventListener('mousedown', blockSelect);
    ba.addEventListener('dragstart', blockSelect);
    ba.addEventListener('pointermove', e => { if (!drag) return; e.preventDefault(); fromEvt(e); });
    ba.addEventListener('pointerup', () => drag = false);
    ba.addEventListener('pointercancel', () => drag = false);
    ba.addEventListener('keydown', e => {
      const cur = parseFloat(getComputedStyle(ba).getPropertyValue('--pos')) || 50;
      if (e.key === 'ArrowLeft') set(cur - 4); if (e.key === 'ArrowRight') set(cur + 4);
    });
  });

  // lead form — posts to the endpoint on the form. Honeypot field name is _honey.
  const form = $('#leadForm');
  if (form) form.addEventListener('submit', async e => {
    e.preventDefault();
    let ok = true;
    $$('[required]', form).forEach(f => {
      const bad = f.type === 'checkbox' ? !f.checked : !f.value.trim();
      (f.closest('.field') || f.parentElement).classList.toggle('err', bad);
      if (bad) ok = false;
    });
    const ph = $('#f-phone');
    if (ph && ph.value && !/^[0-9+\-\s()]{9,}$/.test(ph.value)) { ph.closest('.field').classList.add('err'); ok = false; }
    if (!ok) return;
    if (form.querySelector('[name="_honey"]')?.value) return;
    const btn = form.querySelector('[type="submit"]');
    if (btn) btn.disabled = true;
    try {
      const res = await fetch(form.dataset.endpoint, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form)
      });
      if (!res.ok) throw new Error('form');
      $('#formBox').classList.add('done');
      if (form.dataset.thanks) location.assign(form.dataset.thanks);
    } catch (err) {
      if (btn) btn.disabled = false;
      const he = !(document.documentElement.lang || '').toLowerCase().startsWith('en');
      const msg = he
        ? 'לא הצלחנו לשלוח. התקשרו ל-053-464-1133 או כתבו ל-info@aquadrone.co.il.'
        : 'We could not send this. Call 053-464-1133 or email info@aquadrone.co.il.';
      form.insertAdjacentHTML('beforeend', '<p class="note" role="alert">' + msg + '</p>');
    }
  });

  $('#yr').textContent = new Date().getFullYear();
})();
