/* =========================================================
   Atelier — masă cu obiecte mutabile, planșe care se
   transformă din schiță în lucrare, unelte care se leagănă
   ========================================================= */
(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const vertical = document.documentElement.classList.contains('vertical');
  const hasG = typeof gsap !== 'undefined';

  CR.initCursor();
  CR.initMagnetic();

  /* ---------- Obiecte de pe masă (drag) ---------- */
  if (!vertical) {
    let z = 5;
    $$('[data-drag]').forEach((el) => {
      const base = parseFloat(getComputedStyle(el).getPropertyValue('--r')) || 0;
      if (hasG) { el.style.transform = 'none'; gsap.set(el, { xPercent: -50, yPercent: -50, rotation: base }); }
      let sx, sy, ox = 0, oy = 0, lastX = 0, vx = 0;
      el.addEventListener('pointerdown', (e) => {
        el.setPointerCapture(e.pointerId);
        el.classList.add('is-dragging'); el.style.zIndex = ++z;
        sx = e.clientX - ox; sy = e.clientY - oy; lastX = e.clientX;
        hasG && gsap.to(el, { scale: 1.05, duration: 0.3, ease: 'power3.out' });
      });
      el.addEventListener('pointermove', (e) => {
        if (!el.hasPointerCapture(e.pointerId)) return;
        ox = e.clientX - sx; oy = e.clientY - sy;
        vx = e.clientX - lastX; lastX = e.clientX;
        const tilt = Math.max(-14, Math.min(14, vx * 0.8));
        if (hasG) gsap.to(el, { x: ox, y: oy, rotation: base + tilt, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
        else el.style.translate = `${ox}px ${oy}px`;
      });
      const up = (e) => {
        if (!el.hasPointerCapture(e.pointerId)) return;
        el.releasePointerCapture(e.pointerId);
        el.classList.remove('is-dragging');
        hasG && gsap.to(el, { scale: 1, rotation: base, duration: 1.2, ease: 'elastic.out(1, 0.35)' });
      };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    });
  }

  if (!hasG) return;
  CR.initLenis();
  if (CR.reduced) return;

  /* ---------- Intrare ---------- */
  const words = CR.split($('.desk h1'), 'words');
  gsap.timeline()
    .from(words, { yPercent: 110, duration: 1.3, ease: 'expo.out', stagger: 0.05 }, 0.1)
    .from('.desk__kicker, .desk__lede', { y: 30, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.1 }, 0.4)
    .from('.item', { top: '-=' + Math.round(innerHeight * 0.8), autoAlpha: 0, duration: 1.6, ease: 'bounce.out', stagger: 0.12 }, 0.6)
    .from('.desk__hint', { autoAlpha: 0, duration: 1 }, 2)
    .from('.nav', { top: -90, duration: 1.2, ease: 'expo.out' }, 0.3);

  // obiectele se depărtează la scroll
  if (!vertical) {
    $$('.item').forEach((it, i) => {
      gsap.to(it, {
        marginTop: -(140 + i * 70), ease: 'none',
        scrollTrigger: { trigger: '.desk', start: 'top top', end: 'bottom top', scrub: true }
      });
    });
  }

  /* ---------- Planșe: schiță → lucrare ---------- */
  const track = $('.plates__track');
  const plates = $$('.plate');
  const stages = $$('.stages li');
  let hTween = null;
  if (!vertical) {
    const dist = () => track.scrollWidth - innerWidth;
    hTween = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: '.plates', pin: true, scrub: 1, start: 'top top',
        end: () => '+=' + dist(), invalidateOnRefresh: true
      }
    });

    plates.forEach((p) => {
      const paths = $$('.sketch path', p);
      paths.forEach((pa) => {
        const l = pa.getTotalLength();
        gsap.set(pa, { strokeDasharray: l, strokeDashoffset: l });
      });
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: p, containerAnimation: hTween, start: 'left 95%', end: 'center 45%', scrub: true,
          onUpdate: (s) => {
            const k = s.progress < .15 ? 0 : s.progress < .5 ? 1 : s.progress < .9 ? 2 : 3;
            stages.forEach((li, i) => li.classList.toggle('is-on', i <= k));
          }
        }
      });
      tl.to(paths, { strokeDashoffset: 0, ease: 'none', stagger: 0.04, duration: 0.5 })
        .to($$('.final, .final__shot', p), { clipPath: 'circle(75% at 50% 50%)', ease: 'power2.inOut', duration: 0.45 }, 0.45)
        .to($('.sketch', p), { opacity: 0, duration: 0.2 }, 0.75)
        .from($('.plate__block', p), { y: 60, autoAlpha: 0, duration: 0.3 }, 0.6);
    });
  }

  /* ---------- Meșteșuguri ---------- */
  const cw = CR.split($('.crafts__title'), 'words');
  gsap.from(cw, { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: '.crafts', start: 'top 75%' } });
  gsap.from('.craft', { y: 50, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: '.crafts__list', start: 'top 85%' } });

  /* ---------- Unelte: leagăn la hover ---------- */
  $$('.tag').forEach((t, i) => {
    gsap.set(t, { rotation: gsap.utils.random(-4, 4) });
    t.addEventListener('pointerenter', (e) => {
      const r = t.getBoundingClientRect();
      const dir = e.clientX < r.left + r.width / 2 ? 1 : -1;
      gsap.fromTo(t, { rotation: dir * 22 }, { rotation: 0, duration: 2.2, ease: 'elastic.out(1.2, 0.18)', overwrite: true });
    });
  });
  gsap.from('.tag', {
    y: -60, rotation: () => gsap.utils.random(-30, 30), autoAlpha: 0, duration: 1.4, ease: 'elastic.out(1, 0.4)',
    stagger: { each: 0.04, from: 'random' },
    scrollTrigger: { trigger: '.pegs', start: 'top 80%' }
  });

  /* ---------- Fișa tehnologică ---------- */
  gsap.from('.recipe__steps li', {
    x: 60, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.08,
    scrollTrigger: { trigger: '.recipe__steps', start: 'top 80%' }
  });

  /* ---------- Comandă ---------- */
  const oc = CR.split($('.order__title'), 'chars');
  gsap.from(oc, {
    yPercent: 110, fontVariationSettings: '"wdth" 75', duration: 1.5, ease: 'expo.out', stagger: 0.035,
    scrollTrigger: { trigger: '.order', start: 'top 65%' }
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
