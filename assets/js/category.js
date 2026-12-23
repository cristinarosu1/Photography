/* Category pages (flora.html, film.html ...). The tiles are already in the HTML,
   written by tools/build-seo.py; this only opens the full-screen view. */
(function () {
  const tiles = [...document.querySelectorAll('.tile')];
  const byId = new Map(PHOTOS.map((p) => [p.id, p]));
  const list = tiles.map((t) => byId.get(t.dataset.id));
  document.querySelector('.cat__grid').addEventListener('click', (e) => {
    const t = e.target.closest('.tile');
    if (!t) return;
    View.open(list, tiles.indexOf(t), (last) => {
      const b = tiles[list.indexOf(last)];
      b.scrollIntoView({ block: 'nearest' }); b.focus({ preventScroll: true });
    }, e);
  });
})();
