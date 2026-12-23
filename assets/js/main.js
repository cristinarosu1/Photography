/* =========================================================
   Pagina principală — coregrafie
   ========================================================= */
(function () {
  const { reduced } = CR;
  const vertical = document.documentElement.classList.contains('vertical');
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- WebGL ---------- */
  const heroLiquid = new Liquid($('.hero__canvas'), { blob: true });
  new Liquid($('.contact__canvas'), {
    blob: false,
    palette: ['#f1effa', '#ffc4a8', '#c7b8ff', '#a9dbff', '#ffe9d6'],
    speed: 0.8
  });

  CR.initCursor();
  CR.initMagnetic();
  CR.initTilt();

  // fără GSAP (CDN blocat) — conținutul rămâne vizibil
  if (typeof gsap === 'undefined') {
    document.body.classList.remove('is-loading');
    $('.loader')?.remove();
    return;
  }

  const lenis = CR.initLenis();
  if (lenis) lenis.stop();

  /* ---------- Pregătire text ---------- */
  const heroChars = $$('.hero__line').map((l) => CR.split(l, 'chars'));
  const scrubWords = CR.split($('.scrub-words'), 'words');
  $$('.big-title[data-split="words"]').forEach((t) => CR.split(t, 'words'));
  const contactChars = CR.split($('.contact__title'), 'chars');

  gsap.set(heroChars.flatMap((n) => [...n]), { yPercent: 110, fontVariationSettings: '"wdth" 75' });
  gsap.set('.reveal-fade', { autoAlpha: 0, y: 24 });

  /* ---------- Loader → intrare ---------- */
  const intro = gsap.timeline({ paused: true });
  intro
    .to(heroChars[0], { yPercent: 0, duration: 1.4, ease: 'expo.out', stagger: 0.045 }, 0)
    .to(heroChars[0], { fontVariationSettings: '"wdth" 125', duration: 1.8, ease: 'expo.out', stagger: 0.045 }, 0.1)
    .to(heroChars[1], { yPercent: 0, duration: 1.4, ease: 'expo.out', stagger: 0.06 }, 0.25)
    .to(heroChars[1], { fontVariationSettings: '"wdth" 125', duration: 1.8, ease: 'expo.out', stagger: 0.06 }, 0.35)
    .to('.reveal-fade', { autoAlpha: 1, y: 0, duration: 1.2, ease: 'power3.out', stagger: 0.08 }, 0.6)
    .from('.nav', { top: -90, duration: 1.2, ease: 'expo.out' }, 0.5);

  const loader = $('.loader');
  const counter = { v: 0 };
  const lt = gsap.timeline({
    onComplete: () => {
      loader.remove();
      document.body.classList.remove('is-loading');
      if (lenis) lenis.start();
      ScrollTrigger.refresh();
    }
  });
  if (reduced) {
    lt.set(loader, { autoAlpha: 0 }).add(() => intro.progress(1));
  } else {
    lt.to('.loader__name span', { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.05 }, 0)
      .to('.loader__name span', { fontVariationSettings: '"wdth" 125', duration: 1.4, ease: 'expo.inOut', stagger: 0.04 }, 0.2)
      .to(counter, {
        v: 100, duration: 1.8, ease: 'power2.inOut',
        onUpdate: () => { $('.loader__num').textContent = Math.round(counter.v); }
      }, 0)
      .to('.loader__bar i', { scaleX: 1, duration: 1.8, ease: 'power2.inOut' }, 0)
      .to('.loader__name span', { yPercent: -120, opacity: 0, duration: 0.7, ease: 'power3.in', stagger: 0.02 }, 1.9)
      .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' }, 2.2)
      .add(() => intro.play(), 2.55);
  }

  if (reduced) { gsap.set(scrubWords, { opacity: 1 }); return; } // fără coregrafie de scroll

  /* ---------- Hero la scroll ---------- */
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
    .to('.hero__title', { yPercent: -18, ease: 'none' }, 0)
    .to('.hero__line--2', { xPercent: 12, ease: 'none' }, 0)
    .to('.hero__foot, .hero__role', { autoAlpha: 0, y: -40, ease: 'none' }, 0)
    .to(heroLiquid, { progress: 1, ease: 'none' }, 0);

  /* ---------- Drumul orizontal ---------- */
  const track = $('.track');
  const panels = $$('.panel');
  const prog = $('.hprogress');
  const progBar = $('.hprogress__track i');
  const progLabel = $('.hprogress__label');
  let hTween = null;

  if (!vertical) {
    const dist = () => track.scrollWidth - innerWidth;
    hTween = gsap.to(track, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: {
        id: 'h',
        trigger: '.hscroll',
        pin: true,
        scrub: 1,
        start: 'top top',
        end: () => '+=' + dist(),
        invalidateOnRefresh: true,
        onToggle: (s) => prog.classList.toggle('is-on', s.isActive),
        onUpdate: (s) => {
          progBar.style.transform = `scaleX(${s.progress})`;
          const x = s.progress * dist() + innerWidth * 0.5;
          const cur = panels.filter((p) => p.offsetLeft <= x).pop();
          if (cur && progLabel.textContent !== cur.dataset.chapter) {
            gsap.fromTo(progLabel, { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.5, ease: 'expo.out' });
            progLabel.textContent = cur.dataset.chapter;
          }
        },
        onRefresh: (s) => {
          // ancorele din meniu duc la poziția corectă în drumul orizontal
          panels.forEach((p) => { if (p.id) p.dataset.scrollTarget = s.start + p.offsetLeft; });
        }
      }
    });
  }

  // helper: trigger orizontal sau vertical
  const st = (trigger, extra = {}) => Object.assign(
    { trigger },
    hTween ? { containerAnimation: hTween, start: 'left 85%', end: 'left 25%' } : { start: 'top 85%', end: 'top 30%' },
    extra
  );

  // Despre — cuvinte care se aprind
  gsap.to(scrubWords, {
    opacity: 1, ease: 'none', stagger: 0.08,
    scrollTrigger: st('.about__statement', hTween ? { start: 'left 70%', end: 'right 60%', scrub: true } : { scrub: true, end: 'bottom 50%' })
  });

  // Fapte — plutesc
  $$('.fact').forEach((f, i) => {
    gsap.from(f, {
      y: 140 + i * 60, rotation: (i - 1) * 8, autoAlpha: 0, ease: 'power2.out',
      scrollTrigger: st(f, { scrub: 1 })
    });
  });

  // Expertiză — parallax diferențiat + doodle desenat
  $$('.skill').forEach((s) => {
    const k = parseFloat(s.dataset.parallax || 0);
    if (hTween) {
      gsap.fromTo(s, { y: k * -900 }, {
        y: k * 900, ease: 'none',
        scrollTrigger: { trigger: s, containerAnimation: hTween, start: 'left right', end: 'right left', scrub: true }
      });
    }
    const paths = $$('path, circle', s);
    paths.forEach((p) => {
      const len = p.getTotalLength ? p.getTotalLength() : 300;
      gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
    });
    gsap.to(paths, {
      strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', stagger: 0.12,
      scrollTrigger: st(s, { toggleActions: 'play none none reverse', end: undefined })
    });
  });

  // Parcurs — linia se desenează
  const pathEl = $('.path__line path');
  if (pathEl && hTween) {
    const len = pathEl.getTotalLength();
    gsap.set(pathEl, { strokeDasharray: len, strokeDashoffset: len });
    gsap.to(pathEl, {
      strokeDashoffset: 0, ease: 'none',
      scrollTrigger: { trigger: '.panel--path', containerAnimation: hTween, start: 'left 60%', end: 'right right', scrub: true }
    });
  }
  $$('.stop').forEach((s) => {
    gsap.from(s, {
      y: s.classList.contains('stop--feature') ? 120 : 60, autoAlpha: 0, scale: 0.94,
      duration: 1.2, ease: 'expo.out',
      scrollTrigger: st(s, { toggleActions: 'play none none reverse', end: undefined })
    });
  });
  $$('.ladder li, .roles li').forEach((li, i) => {
    gsap.from(li, {
      x: 40, autoAlpha: 0, duration: 0.9, ease: 'expo.out', delay: (i % 7) * 0.06,
      scrollTrigger: st(li.closest('.stop'), { toggleActions: 'play none none reverse', start: hTween ? 'left 60%' : 'top 70%', end: undefined })
    });
  });

  // Proiecte — dezvăluire cu clip-path + parallax interior
  $$('.work').forEach((w) => {
    const frame = $('.work__frame', w);
    gsap.fromTo(frame, { clipPath: 'inset(12% 12% 12% 12% round 22px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 22px)', ease: 'power2.out',
      scrollTrigger: st(w, { scrub: 1 })
    });
    gsap.fromTo($('.mock', w), { scale: 1.25 }, {
      scale: 1, ease: 'power2.out', scrollTrigger: st(w, { scrub: 1 })
    });
    gsap.from($('.work__meta', w), {
      y: 50, autoAlpha: 0, duration: 1.1, ease: 'expo.out',
      scrollTrigger: st(w, { toggleActions: 'play none none reverse', end: undefined, start: hTween ? 'left 65%' : 'top 70%' })
    });
  });

  // Hobby — pozele se răsfiră
  gsap.from('.ph', {
    rotation: 0, x: 0, y: 120, autoAlpha: 0, stagger: 0.12, duration: 1.4, ease: 'expo.out',
    scrollTrigger: st('.hobby', { toggleActions: 'play none none reverse', end: undefined })
  });

  /* ---------- Titluri mari (cuvinte din mască) ---------- */
  $$('.big-title').forEach((t) => {
    gsap.from($$('.w', t), {
      yPercent: 110, rotate: 4, duration: 1.3, ease: 'expo.out', stagger: 0.07,
      scrollTrigger: { trigger: t, start: 'top 85%', toggleActions: 'play none none reverse' }
    });
  });

  /* ---------- Servicii — acordeon + pată de culoare ---------- */
  const svcs = $$('.svc');
  svcs.forEach((li) => {
    const btn = $('button', li); const body = $('.svc__body', li);
    btn.addEventListener('click', () => {
      const open = !li.classList.contains('is-open');
      svcs.forEach((o) => {
        if (o !== li && o.classList.contains('is-open')) {
          o.classList.remove('is-open'); $('button', o).setAttribute('aria-expanded', 'false');
          gsap.to($('.svc__body', o), { height: 0, duration: 0.7, ease: 'expo.inOut' });
        }
      });
      li.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      gsap.to(body, { height: open ? 'auto' : 0, duration: 0.8, ease: 'expo.inOut', onComplete: () => ScrollTrigger.refresh() });
    });
  });
  const blob = $('.svc-blob'); const services = $('.services');
  if (CR.fine) {
    const bx = gsap.quickTo(blob, 'x', { duration: 1.2, ease: 'power3.out' });
    const by = gsap.quickTo(blob, 'y', { duration: 1.2, ease: 'power3.out' });
    services.addEventListener('pointermove', (e) => {
      const r = services.getBoundingClientRect();
      bx(e.clientX - r.left - 210); by(e.clientY - r.top - 210);
    });
    svcs.forEach((li) => li.addEventListener('pointerenter', () => {
      blob.style.background = li.dataset.color; blob.style.opacity = 0.75;
    }));
    $('.svc-list').addEventListener('pointerleave', () => { blob.style.opacity = 0; });
  }
  gsap.from(svcs, {
    y: 60, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.05,
    scrollTrigger: { trigger: '.svc-list', start: 'top 85%' }
  });

  /* ---------- Proces — cardurile se stivuiesc ---------- */
  const steps = $$('.step');
  steps.forEach((s, i) => {
    if (i === steps.length - 1) return;
    gsap.to(s, {
      scale: 0.9 + i * 0.01, filter: 'brightness(.92)', ease: 'none',
      scrollTrigger: { trigger: steps[i + 1], start: 'top 85%', end: 'top 16%', scrub: true }
    });
  });

  /* ---------- Marquee cu inerție la scroll ---------- */
  $$('.marquee').forEach((m) => {
    const row = $('.marquee__row', m);
    m.appendChild(row.cloneNode(true)).setAttribute('aria-hidden', 'true');
    const rows = $$('.marquee__row', m);
    const dir = parseFloat(m.dataset.speed);
    const tw = dir > 0
      ? gsap.fromTo(rows, { xPercent: 0 }, { xPercent: -100, duration: 38, ease: 'none', repeat: -1 })
      : gsap.fromTo(rows, { xPercent: -100 }, { xPercent: 0, duration: 38, ease: 'none', repeat: -1 });
    ScrollTrigger.create({
      trigger: m, start: 'top bottom', end: 'bottom top',
      onUpdate: (s) => {
        const v = Math.min(Math.abs(s.getVelocity()) / 300, 6);
        gsap.to(tw, { timeScale: 1 + v, duration: 0.2, overwrite: true });
        gsap.to(tw, { timeScale: 1, duration: 1.2, delay: 0.2 });
      }
    });
  });

  /* ---------- Formare ---------- */
  gsap.from('.edu__item', {
    y: 40, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.1,
    scrollTrigger: { trigger: '.edu', start: 'top 80%' }
  });

  /* ---------- Contact ---------- */
  gsap.set(contactChars, { yPercent: 110, fontVariationSettings: '"wdth" 75' });
  gsap.to(contactChars, {
    yPercent: 0, fontVariationSettings: '"wdth" 125', duration: 1.6, ease: 'expo.out', stagger: 0.04,
    scrollTrigger: { trigger: '.contact', start: 'top 60%', toggleActions: 'play none none reverse' }
  });

  const mailBtn = $('.contact__mail');
  mailBtn.addEventListener('click', async () => {
    const email = CR.mail(mailBtn);
    const note = $('.contact__note');
    try {
      await navigator.clipboard.writeText(email);
      note.textContent = `Am copiat adresa ${email}. Te aștept cu un mesaj.`;
    } catch (e) {
      window.location.href = 'mailto:' + email;
    }
  });

  /* ---------- Navigație activă ---------- */
  const navMap = { despre: '.panel--about', proiecte: '.panel--work', servicii: '.services' };
  Object.entries(navMap).forEach(([id, sel]) => {
    const link = $(`.nav__links a[href="#${id}"]`);
    ScrollTrigger.create(Object.assign(
      { trigger: sel, onToggle: (s) => link.classList.toggle('is-active', s.isActive) },
      hTween && sel.startsWith('.panel') ? { containerAnimation: hTween, start: 'left 50%', end: 'right 50%' } : { start: 'top 50%', end: 'bottom 50%' }
    ));
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
