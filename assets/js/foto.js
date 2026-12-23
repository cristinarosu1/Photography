/* =========================================================
   Fotografie — planșă orizontală + galerie cu focus pe centru
   Fără biblioteci. Pozele și textele lor: assets/js/photos.js
   ========================================================= */
(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const NAMES = window.CATS;
  const ROWS = 3;          // poze pe coloană
  const EDGE = 0.3;        // cât de mici sunt pozele de la margine
  const LENS = 1.5;        // cât de lată e zona mărită (în coloane)
  const STEP = 170;        // px de scroll pentru o coloană
  const GAP = 0.45;        // spațiu în plus între categorii (în coloane)

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const short = matchMedia('(max-height: 520px)');
  const TINY = window.TINY || {};

  const photos = Object.keys(NAMES).flatMap((c) => PHOTOS.filter((p) => p.cat === c && p.recent));
  const total = (c) => PHOTOS.filter((p) => p.cat === c).length;

  /* ---------- Construiește coloanele ---------- */
  const board = $('.board'), boardStage = $('.board__stage'), track = $('.board__track'), next = $('.board__next');
  const gal = $('.gal'), stage = $('.gal__stage'), sheet = $('.gal__sheet');
  const cols = [];
  let pos = 0;
  Object.keys(NAMES).forEach((cat) => {
    const list = photos.filter((p) => p.cat === cat);
    if (cols.length && list.length) pos += GAP;
    for (let i = 0; i < list.length; i += ROWS) {
      const el = document.createElement('div');
      el.className = 'col';
      const items = list.slice(i, i + ROWS).map((ph) => {
        const cell = document.createElement('div'); cell.className = 'cell';
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'shot'; b.dataset.i = photos.indexOf(ph);
        b.style.backgroundColor = ph.color;
        if (TINY[ph.id]) b.style.backgroundImage = `url(data:image/webp;base64,${TINY[ph.id]})`;
        const img = new Image(); img.alt = photoAlt(ph); img.draggable = false; img.decoding = 'async';
        img.style.visibility = 'hidden'; // până vine poza se vede previzualizarea
        img.onload = () => { img.style.visibility = ''; };
        b.append(img); cell.append(b); el.append(cell);
        return { ph, cell, b, img };
      });
      sheet.append(el);
      cols.push({ el, cat, pos: pos++, items });
    }
  });
  const last = cols.length ? cols[cols.length - 1].pos : 0;

  let loaded = false;
  function loadAll() {
    if (loaded) return; loaded = true;
    cols.forEach((c) => c.items.forEach(({ ph, img }) => { img.src = photoFile(ph, 640); }));
  }

  /* ---------- Măsurători ---------- */
  let pan, travel = 0, soft = 1, colW = 300, W = innerWidth, galTop = 0, galTravel = 1;
  const top = (el) => el.getBoundingClientRect().top + scrollY;
  function measure() {
    W = document.documentElement.clientWidth;
    pan = !reduced.matches && !short.matches;
    document.documentElement.classList.toggle('pan', pan);
    if (pan) {
      travel = track.scrollWidth - W;
      // rezerva de la capăt: aici planșa încetinește lin până la oprire (vezi glide)
      soft = boardStage.offsetHeight * 0.3;
      board.style.height = `${travel + soft + boardStage.offsetHeight}px`;
    } else { travel = 0; board.style.height = ''; track.style.transform = ''; }

    const H = sheet.clientHeight, cellH = H / ROWS;
    colW = Math.min(cellH * 1.36, W * 0.62);
    cols.forEach((c) => {
      c.el.style.width = `${colW}px`;
      c.items.forEach(({ ph, cell, b }) => {
        const w = Math.min(colW * 0.95, (cellH - 12) * ph.ratio);
        cell.style.height = `${cellH}px`;
        b.style.width = `${w}px`; b.style.height = `${w / ph.ratio}px`;
      });
    });
    galTravel = Math.max(1, last * STEP);
    gal.style.height = `${galTravel + stage.offsetHeight}px`;
    galTop = top(gal);
    if (gate) setGate(pan);
  }

  /* ---------- Opritor la capătul planșei ----------
     Cât e închis, pagina se termină la ultimul panou, deci inerția scroll-ului se oprește acolo.
     Se deschide după ce gestul s-a încheiat; abia următorul scroll coboară spre galerie. */
  const main = $('#top');
  const QUIET = 220;       // ms fără mișcare = gestul s-a încheiat
  let gate = false, held = false, quiet = 0, since = 0, low = Infinity;
  const atEnd = () => scrollY + innerHeight >= galTop - 2;
  function setGate(on) {
    gate = on; since = 0; low = Infinity;
    clearTimeout(quiet);
    main.style.overflow = on ? 'clip' : '';
    document.documentElement.style.overscrollBehaviorY = on ? 'none' : ''; // fără efect elastic la capăt
    main.style.height = on ? `${board.offsetHeight}px` : '';
  }
  function busy() {
    if (!gate) return;
    if (atEnd()) since = since || performance.now(); else { since = 0; low = Infinity; }
    clearTimeout(quiet);
    quiet = setTimeout(() => { if (gate && !held && atEnd()) setGate(false); }, QUIET);
  }
  addEventListener('scroll', () => {
    if (!gate && pan && scrollY + innerHeight < galTop - innerHeight * 0.5) setGate(true);
    busy();
  }, { passive: true });
  addEventListener('wheel', (e) => {
    if (!gate) return;
    if (!e.buttons) held = false; // butonul a fost eliberat în afara planșei
    busy();
    // un gest nou peste coada inerției: viteza crește brusc, în loc să scadă
    const d = Math.max(e.deltaY, e.deltaX);
    if (!since || d <= 0) return;
    if (performance.now() - since > 400 && d > 12 && d > low * 2.5) setGate(false);
    else low = Math.min(low, d);
  }, { passive: true });
  addEventListener('touchstart', () => { if (gate && since && atEnd()) setGate(false); else held = true; }, { passive: true });
  ['touchend', 'touchcancel'].forEach((n) => addEventListener(n, (e) => { held = e.touches.length > 0; busy(); }, { passive: true }));
  addEventListener('keydown', busy);

  /* ---------- Desenare: urmărește scroll-ul cu puțină inerție ---------- */
  let bx = 0, gx = 0, raf = 0, then = 0, current = '';
  function draw() {
    if (pan) track.style.transform = `translate3d(${-bx}px,0,0)`;
    next.classList.toggle('is-on', pan && travel - bx < 40);
    if (scrollY + innerHeight > galTop - 200) {
      const size = (u) => EDGE + (1 - EDGE) / (1 + (u / LENS) ** 2);
      // integrala mărimii: coloanele rămân lipite oricât s-ar mări cea din centru
      const place = (u) => EDGE * u + (1 - EDGE) * LENS * Math.atan(u / LENS);
      let near = null, best = 1e9;
      cols.forEach((c) => {
        const u = c.pos - gx, x = place(u) * colW, s = size(u);
        const seen = Math.abs(x) - (colW * s) / 2 < W / 2;
        c.el.style.visibility = seen ? '' : 'hidden';
        if (seen) c.el.style.transform = `translate3d(${x - colW / 2}px,0,0) scale(${s})`;
        if (Math.abs(u) < best) { best = Math.abs(u); near = c; }
      });
      if (near) setCurrent(near.cat);
    }
    const inGal = scrollY > galTop - innerHeight / 2;
    $$('.top__cats a').forEach((a) => {
      const on = inGal && a.dataset.cat === current;
      a.classList.toggle('is-on', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  function setCurrent(cat) {
    if (cat === current) return;
    current = cat;
    $('.gal__name').textContent = NAMES[cat];
    const all = $('.gal__all');
    all.textContent = `See all ${total(cat)}`;
    all.setAttribute('aria-label', `See all ${total(cat)} photos in ${NAMES[cat]}`);
    all.href = `${cat}.html`;
    cols.forEach((c) => c.el.classList.toggle('is-off', c.cat !== cat));
  }
  // scroll -> poziția planșei: 1 la 1, apoi viteza scade treptat la zero pe ultimii 2 × soft px
  function glide(s) {
    const left = travel + soft - s;
    if (left >= 2 * soft) return clamp(s, 0, travel);
    return Math.max(0, travel - Math.max(0, left) ** 2 / (4 * soft));
  }
  const goals = () => [pan ? glide(scrollY - top(board)) : 0, clamp((scrollY - galTop) / STEP, 0, last)];
  function frame(now) {
    const k = reduced.matches ? 1 : 1 - Math.exp(-clamp(now - then, 0, 64) / 75);
    then = now;
    const [b, g] = goals();
    bx += (b - bx) * k; gx += (g - gx) * k;
    const done = Math.abs(b - bx) < 0.3 && Math.abs(g - gx) < 0.002;
    if (done) { bx = b; gx = g; }
    draw();
    raf = done ? 0 : requestAnimationFrame(frame);
  }
  function wake() { if (!raf) { then = performance.now(); raf = requestAnimationFrame(frame); } }
  function snap() { [bx, gx] = goals(); draw(); }

  addEventListener('scroll', wake, { passive: true });
  function relayout() {
    // păstrează locul din galerie când se schimbă dimensiunea ferestrei
    const at = scrollY >= galTop && galTop ? (scrollY - galTop) / STEP : null;
    measure();
    if (at !== null) scrollTo({ top: galTop + at * STEP, behavior: 'instant' });
    snap();
  }
  let rw = innerWidth, rh = stage.offsetHeight;
  addEventListener('resize', () => {
    if (innerWidth === rw && stage.offsetHeight === rh) return; // bara de adrese de pe telefon
    rw = innerWidth; rh = stage.offsetHeight; relayout();
  });
  reduced.addEventListener('change', relayout);

  /* ---------- Categorii: mereu în header ---------- */
  function toPos(p, smooth) {
    setGate(false);
    const y = galTop + p * STEP;
    if (smooth && !reduced.matches) scrollTo({ top: y, behavior: 'smooth' });
    else { scrollTo({ top: y, behavior: 'instant' }); snap(); }
  }
  function toCat(cat) {
    const own = cols.filter((c) => c.cat === cat);
    if (!own.length) return;
    loadAll();
    toPos(own[Math.min(1, own.length - 1)].pos, scrollY >= galTop - 10); // din planșă sare direct, fără să o deruleze
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-cat]');
    if (a) { e.preventDefault(); history.replaceState(null, '', `#${a.dataset.cat}`); toCat(a.dataset.cat); return; }
    if (e.target.closest('.top a[href="#top"]')) { e.preventDefault(); history.replaceState(null, '', location.pathname); scrollTo({ top: 0, behavior: 'instant' }); snap(); }
  });
  addEventListener('hashchange', () => toCat(location.hash.slice(1)));

  /* ---------- Stânga-dreapta: trackpad, tras cu mouse-ul, deget, săgeți ---------- */
  let dragged = false;
  [boardStage, stage].forEach((el) => {
    el.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || (el === boardStage && !pan)) return;
      e.preventDefault(); scrollBy({ top: e.deltaX, behavior: 'instant' });
    }, { passive: false });
    let id = null, x0 = 0, x = 0, v = 0, t = 0, fling = 0;
    const gain = () => (el === stage ? STEP / (colW * 0.8) : 1);
    el.addEventListener('pointerdown', (e) => {
      cancelAnimationFrame(fling); dragged = false;
      if (e.button || (el === boardStage && !pan)) return;
      held = true; id = e.pointerId; x0 = x = e.clientX; v = 0; t = e.timeStamp;
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      if (!dragged) {
        if (Math.abs(e.clientX - x0) < 7) return;
        dragged = true; el.setPointerCapture(id); el.classList.add('is-drag');
      }
      const d = (x - e.clientX) * gain();
      v = 0.7 * v + 0.3 * (d / Math.max(1, e.timeStamp - t));
      x = e.clientX; t = e.timeStamp;
      scrollBy({ top: d, behavior: 'instant' });
    });
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null; held = false; busy(); el.classList.remove('is-drag');
      if (!dragged || reduced.matches || e.type === 'pointercancel' || e.timeStamp - t > 80) return;
      let prev = performance.now();
      const run = (now) => {
        if (gate && atEnd()) return;
        const dt = Math.min(40, now - prev); prev = now;
        scrollBy({ top: v * dt, behavior: 'instant' }); v *= Math.exp(-dt / 260);
        if (Math.abs(v) > 0.03) fling = requestAnimationFrame(run);
      };
      fling = requestAnimationFrame(run);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('dragstart', (e) => e.preventDefault());
    addEventListener('wheel', () => cancelAnimationFrame(fling), { passive: true });
  });

  /* ---------- Tastatură: elementul focalizat ajunge în cadru ---------- */
  track.addEventListener('focusin', (e) => {
    const p = e.target.closest('.panel');
    if (!pan || !p || !e.target.matches(':focus-visible')) return;
    scrollTo({ top: top(board) + (p.offsetLeft > travel - soft ? travel + soft : p.offsetLeft), behavior: 'instant' }); snap();
  });
  sheet.addEventListener('focusin', (e) => {
    if (!e.target.matches(':focus-visible')) return;
    const c = cols.find((k) => k.el.contains(e.target));
    if (c) toPos(c.pos, false);
  });
  next.addEventListener('click', (e) => { e.preventDefault(); if (!dragged) toPos(0, true); });
  $('.gal__all').addEventListener('focus', () => { if (gate) toPos(0, false); });

  /* ---------- Vizualizare mare: trece prin toată categoria, nu doar prin carusel ---------- */
  sheet.addEventListener('click', (e) => {
    const b = e.target.closest('.shot');
    if (!b || dragged) return;
    const ph = photos[+b.dataset.i], all = PHOTOS.filter((p) => p.cat === ph.cat);
    View.open(all, all.indexOf(ph), (last) => {
      const i = photos.indexOf(last), c = cols.find((k) => k.items.some((it) => it.ph === last));
      if (c) toPos(c.pos, false);
      (c ? $(`.shot[data-i="${i}"]`) : b).focus({ preventScroll: true });
    }, e);
  });
  document.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d || View.isOpen) return;
    e.preventDefault();
    scrollBy({ top: d * (scrollY >= galTop - 10 ? STEP : innerWidth * 0.5), behavior: reduced.matches ? 'instant' : 'smooth' });
  });

  /* ---------- Titlul și subtitlul: clar sub mouse, neclar în rest, ca la un obiectiv deschis ----------
     Intrarea (din neclar în clar) e doar în CSS: .focus */
  $$('.focus').forEach((el) => {
    const parts = $$('span', el);
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || reduced.matches || dragged) return;
      const em = parseFloat(getComputedStyle(el).fontSize);
      const far = parts.map((s) => {
        const r = s.getBoundingClientRect();
        return Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)) / em;
      });
      parts.forEach((s, i) => s.style.setProperty('--blur', `${clamp((far[i] - 0.3) * 0.03, 0, 0.07).toFixed(3)}em`));
    });
    el.addEventListener('pointerleave', () => parts.forEach((s) => s.style.removeProperty('--blur')));
  });

  /* ---------- Pornire ---------- */
  measure(); snap();
  if (NAMES[location.hash.slice(1)]) toCat(location.hash.slice(1));
  // întâi primul ecran, apoi imediat toată galeria, cât timp vizitatorul e pe planșă
  const hero = $('.p-intro__img');
  if (hero.complete) loadAll();
  else { hero.addEventListener('load', loadAll); hero.addEventListener('error', loadAll); }
  document.fonts.ready.then(relayout);
})();
