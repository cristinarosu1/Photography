/* =========================================================
   Full-screen photo view, shared by foto.html and the category pages
   Left third = previous, right third = next, X in the top right corner
   View.open(list, index, onClose)
   ========================================================= */
window.CATS = { flora: 'Flora', landscapes: 'Landscapes', animals: 'Animals', places: 'Places', film: 'Film' };
window.photoFile = (ph, size) => `assets/photos/${size}/${ph.id}.webp`;
window.photoAlt = (ph) => ph.alt || [ph.title, ph.place].filter(Boolean).join(', ');

/* Photos cannot be saved with right click, long press or drag.
   This stops casual copying only: anything a browser shows can still be captured. */
['contextmenu', 'dragstart'].forEach((ev) => document.addEventListener(ev, (e) => {
  if (e.target.closest('img, .shot, .tile, .view')) e.preventDefault();
}));

// Focus outline only while moving with the Tab key
const tabbing = (on) => document.documentElement.classList.toggle('tabbing', on);
document.addEventListener('keydown', (e) => { if (e.key === 'Tab') tabbing(true); }, true);
document.addEventListener('pointerdown', () => tabbing(false), true);

window.View = (function () {
  const chevron = (d) => `<svg viewBox="0 0 48 96" aria-hidden="true"><path d="${d < 0 ? 'M40 8 L10 48 L40 88' : 'M8 8 L38 48 L8 88'}"/></svg>`;
  const view = document.createElement('dialog');
  view.className = 'view';
  view.setAttribute('aria-label', 'Photo');
  view.innerHTML = `
    <img class="view__img" alt="">
    <button type="button" class="view__side is-prev" data-step="-1" aria-label="Previous photo">${chevron(-1)}</button>
    <button type="button" class="view__side is-next" data-step="1" aria-label="Next photo">${chevron(1)}</button>
    <button type="button" class="view__close">Close <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4 L20 20 M20 4 L4 20"/></svg></button>
    <p class="view__cap"><b></b> <span></span></p><p class="view__n"></p>
    <div class="view__cur" aria-hidden="true"></div>`;
  document.body.append(view);
  const $ = (s) => view.querySelector(s);
  const img = $('.view__img'), cursor = $('.view__cur');
  let list = [], cur = 0, done = null;

  function show(i) {
    cur = (i + list.length) % list.length;
    const ph = list[cur];
    img.style.setProperty('--ar', ph.ratio);
    img.style.backgroundColor = ph.color;
    img.style.backgroundImage = `url("${photoFile(ph, 640)}")`; // small one until the large one arrives
    img.removeAttribute('src');
    img.alt = photoAlt(ph);
    img.src = photoFile(ph, 1600);
    $('.view__cap b').textContent = ph.title;
    $('.view__cap span').textContent = ph.place;
    $('.view__n').textContent = `${cur + 1} / ${list.length}`;
    [1, -1].forEach((d) => { new Image().src = photoFile(list[(cur + d + list.length) % list.length], 1600); });
  }

  /* The pointer turns into a chevron over the left and right thirds */
  let side = 0;
  function point(e) {
    if (e.pointerType === 'touch') { cursor.classList.remove('is-on'); return; }
    const z = document.elementFromPoint(e.clientX, e.clientY);
    const b = z && z.closest('.view__side');
    const d = b ? +b.dataset.step : 0;
    if (d && d !== side) cursor.innerHTML = chevron(d);
    side = d;
    cursor.classList.toggle('is-on', !!d);
    cursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  }
  view.addEventListener('pointermove', point);
  view.addEventListener('pointerleave', () => cursor.classList.remove('is-on'));

  view.addEventListener('click', (e) => {
    const s = e.target.closest('[data-step]');
    if (s) { if (!swiped) show(cur + +s.dataset.step); } else if (e.target.closest('.view__close')) view.close();
  });
  let t0 = null, swiped = false;
  view.addEventListener('pointerdown', () => { swiped = false; });
  view.addEventListener('touchstart', (e) => { t0 = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  view.addEventListener('touchend', (e) => {
    if (!t0) return;
    const dx = e.changedTouches[0].clientX - t0.clientX, dy = e.changedTouches[0].clientY - t0.clientY;
    t0 = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped = true; show(cur + (dx < 0 ? 1 : -1)); }
  });
  document.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d && view.open) { e.preventDefault(); show(cur + d); }
  });
  view.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
    cursor.classList.remove('is-on');
    if (done) done(list[cur]);
  });
  return {
    get isOpen() { return view.open; },
    open(photos, i, onClose, e) {
      list = photos; done = onClose;
      show(i); view.showModal();
      $('.view__close').focus({ preventScroll: true });
      document.documentElement.style.overflow = 'hidden';
      if (e && e.clientX && e.pointerType !== 'touch') point(e);
    }
  };
})();
