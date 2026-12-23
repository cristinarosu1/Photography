/* =========================================================
   Comune: Lenis, cursor, magnetic, split text, tilt
   ========================================================= */
window.CR = (function () {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = typeof window.gsap !== 'undefined';
  if (hasGsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ---- Smooth scroll ---- */
  let lenis = null;
  function initLenis(opts = {}) {
    if (reduced || typeof window.Lenis === 'undefined') return null;
    lenis = new Lenis(Object.assign({ lerp: 0.085, smoothWheel: true }, opts));
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
    // ancore interne
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (id.length < 2) return;
        const el = document.querySelector(id);
        if (!el) return;
        e.preventDefault();
        const target = el.dataset.scrollTarget ? Number(el.dataset.scrollTarget) : el;
        lenis.scrollTo(target, { duration: 1.6, easing: (x) => 1 - Math.pow(1 - x, 4) });
      });
    });
    return lenis;
  }

  /* ---- Cursor ---- */
  function initCursor() {
    const c = document.querySelector('.cursor');
    if (!c || !fine) return;
    const dot = c.querySelector('.cursor__dot');
    const ring = c.querySelector('.cursor__ring');
    const label = c.querySelector('.cursor__label');
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    window.addEventListener('pointermove', (e) => {
      x = e.clientX; y = e.clientY;
      dot.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    }, { passive: true });
    (function loop() {
      rx += (x - rx) * 0.16; ry += (y - ry) * 0.16;
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      requestAnimationFrame(loop);
    })();
    document.addEventListener('pointerover', (e) => {
      const withLabel = e.target.closest('[data-cursor]');
      const link = e.target.closest('a, button, [data-magnetic]');
      c.classList.toggle('is-label', !!withLabel);
      c.classList.toggle('is-link', !withLabel && !!link);
      if (withLabel) label.textContent = withLabel.dataset.cursor;
      const dark = e.target.closest('[data-dark]');
      c.classList.toggle('is-dark', !!dark);
    });
    document.addEventListener('pointerleave', () => { c.style.opacity = 0; });
    document.addEventListener('pointerenter', () => { c.style.opacity = 1; });
  }

  /* ---- Butoane magnetice + umplere lichidă din punctul de intrare ---- */
  function initMagnetic() {
    document.querySelectorAll('.btn').forEach((b) => {
      b.addEventListener('pointerenter', (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--bx', `${e.clientX - r.left}px`);
        b.style.setProperty('--by', `${e.clientY - r.top}px`);
      });
      b.addEventListener('pointerleave', (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--bx', `${e.clientX - r.left}px`);
        b.style.setProperty('--by', `${e.clientY - r.top}px`);
      });
    });
    if (!fine || reduced || !hasGsap) return;
    document.querySelectorAll('[data-magnetic]').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.8, ease: 'elastic.out(1, 0.4)' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.8, ease: 'elastic.out(1, 0.4)' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.35);
        yTo((e.clientY - r.top - r.height / 2) * 0.45);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  /* ---- Split text (fără plugin) ---- */
  function split(el, type = 'chars') {
    if (el.dataset.splitDone) return el.querySelectorAll(type === 'chars' ? '.char' : '.w');
    const text = el.textContent;
    el.setAttribute('aria-label', text.trim());
    el.textContent = '';
    const words = text.trim().split(/\s+/);
    words.forEach((w, i) => {
      const line = document.createElement('span');
      line.className = 'split-line';
      line.style.display = 'inline-block';
      line.setAttribute('aria-hidden', 'true');
      const inner = document.createElement('span');
      if (type === 'chars') {
        [...w].forEach((ch) => {
          const c = document.createElement('span');
          c.className = 'char'; c.textContent = ch; inner.appendChild(c);
        });
      } else {
        inner.className = 'w'; inner.textContent = w;
      }
      line.appendChild(inner);
      el.appendChild(line);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    el.dataset.splitDone = '1';
    return el.querySelectorAll(type === 'chars' ? '.char' : '.w');
  }

  /* ---- Tilt 3D cu reflexie ---- */
  function initTilt(sel = '[data-tilt]') {
    if (!fine || reduced || !hasGsap) return;
    document.querySelectorAll(sel).forEach((el) => {
      const rx = gsap.quickTo(el, 'rotationX', { duration: 0.9, ease: 'power3.out' });
      const ry = gsap.quickTo(el, 'rotationY', { duration: 0.9, ease: 'power3.out' });
      gsap.set(el, { transformPerspective: 900 });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        ry(px * 16); rx(-py * 16);
      });
      el.addEventListener('pointerleave', () => { rx(0); ry(0); });
    });
  }

  /* ---- Email: adresa e codată în pagină și se compune doar la click, ca să nu o ia roboții ---- */
  const mail = (el) => atob([...el.dataset.m].reverse().join(''));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-mailto]');
    if (!a) return;
    e.preventDefault(); e.stopImmediatePropagation();
    window.location.href = 'mailto:' + mail(a);
  }, true);

  return { reduced, fine, mail, initLenis, initCursor, initMagnetic, split, initTilt, get lenis() { return lenis; } };
})();
