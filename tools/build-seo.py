#!/usr/bin/env python3
"""Generează paginile de categorie, sitemap.xml, robots.txt și etichetele SEO din foto.html.
Rulează din nou după ce schimbi domeniul sau assets/js/photos.js:  python3 tools/build-seo.py"""
import datetime, html, json, os, re

DOMAIN = 'https://photography.cristinarosu.com'   # fără / la final

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..') + os.sep
INSTAGRAM = 'https://www.instagram.com/cristinarosu1/'
NAME = 'Cristina Roșu'
CATS = {
    'flora': ('Flora', 'Flower & Macro Photography', 'Magnolias, cherry blossom, poppies, forget-me-nots, mushrooms and moss, photographed up close in natural light.'),
    'fauna': ('Fauna', 'Animal & Street Cat Photography', 'Street cats, swans, seagulls, bees and ladybugs, met along the way and never posed.'),
    'landscapes': ('Landscapes', 'Landscape & Nature Photography', 'Mountains, forests in fog, snow, the sea and the mud volcanoes of Buzău, from Romania to Scotland and Northern Ireland.'),
    'places': ('Places', 'Travel & Architecture Photography', 'Paris at night, Bucharest rooftops, monasteries in fog, lighthouses and quiet doorways.'),
    'film': ('Film', 'Film Photography', 'Photographs shot on film: piers, forests, garden paths and the Romanian Athenaeum in Bucharest.'),
}
HOME_TITLE = f'{NAME} Photography | Nature, Travel & Film'
HOME_DESC = 'Photography by Cristina Roșu, a Romanian visual storyteller: flowers, landscapes, animals, places and film, in quiet, natural light.'
# Roboți care adună conținut pentru antrenarea AI. Motoarele de căutare rămân libere.
AI = ['GPTBot', 'ClaudeBot', 'anthropic-ai', 'CCBot', 'Google-Extended', 'Applebot-Extended', 'Bytespider', 'Amazonbot', 'Meta-ExternalAgent',
      'FacebookBot', 'cohere-ai', 'cohere-training-data-crawler', 'Diffbot', 'ImagesiftBot', 'img2dataset', 'Omgilibot', 'Timpibot', 'AI2Bot', 'PanguBot', 'Scrapy']

esc = lambda s: html.escape(s, quote=True)
read = lambda p: open(ROOT + p, encoding='utf-8').read()
def write(p, s): open(ROOT + p, 'w', encoding='utf-8').write(s)
def ld(o): return '<script type="application/ld+json">' + json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + '</script>'
alt = lambda p: p.get('alt') or ', '.join(x for x in (p['title'], p['place']) if x)
img = lambda p, size: f"assets/photos/{size}/{p['id']}.webp"

src = read('assets/js/photos.js')
photos = json.loads(src[src.index('window.PHOTOS = [') + 16:src.rindex(']') + 1])
person = {'@type': 'Person', '@id': DOMAIN + '/#cristina', 'name': NAME, 'url': DOMAIN + '/foto.html', 'sameAs': [INSTAGRAM, 'https://www.linkedin.com/in/cristinarosu1']}


def meta(title, desc, page, share):
    url = f'{DOMAIN}/{page}'
    return f'''  <title>{esc(title)}</title>
  <meta name="description" content="{esc(desc)}">
  <meta name="author" content="{NAME}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <link rel="canonical" href="{url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="{NAME} Photography">
  <meta property="og:title" content="{esc(title)}">
  <meta property="og:description" content="{esc(desc)}">
  <meta property="og:url" content="{url}">
  <meta property="og:image" content="{DOMAIN}/assets/social/{share}.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
'''


# ---------- foto.html ----------
home = read('foto.html')
block = meta(HOME_TITLE, HOME_DESC, 'foto.html', 'home') + '  ' + ld({'@context': 'https://schema.org', '@graph': [
    {'@type': 'WebSite', '@id': DOMAIN + '/#site', 'name': f'{NAME} Photography', 'url': DOMAIN + '/foto.html', 'inLanguage': 'en', 'publisher': {'@id': person['@id']}}, person]}) + '\n'
home = re.sub(r'(<!-- seo:start -->\n).*?(  <!-- seo:end -->)', lambda m: m.group(1) + block + m.group(2), home, flags=re.S)
write('foto.html', home)
header = re.search(r'  <header class="top">.*?</header>\n', home, re.S).group(0).replace('href="#top"', 'href="foto.html"')

# ---------- paginile de categorie ----------
for cat, (name, title, desc) in CATS.items():
    own = [p for p in photos if p['cat'] == cat]
    tiles = []
    for i, p in enumerate(own):
        load = 'fetchpriority="high"' if i < 4 else ('' if i < 12 else 'loading="lazy"')
        tiles.append(f'''      <button type="button" class="tile" data-id="{p['id']}" style="--ar:{p['ratio']};background-color:{p['color']}"><img src="{img(p, 640)}" width="640" height="{round(640 / p['ratio'])}" alt="{esc(alt(p))}" {load} decoding="async"></button>''')
    data = {'@context': 'https://schema.org', '@graph': [
        {'@type': ['CollectionPage', 'ImageGallery'], 'name': f'{title} by {NAME}', 'description': desc, 'url': f'{DOMAIN}/{cat}.html', 'inLanguage': 'en', 'author': {'@id': person['@id']},
         'image': [{'@type': 'ImageObject', 'name': p['title'], 'caption': alt(p), 'contentUrl': f'{DOMAIN}/{img(p, 1600)}', 'creditText': NAME, 'creator': {'@type': 'Person', 'name': NAME}, 'copyrightNotice': f'© {NAME}'} for p in own]},
        {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': 'Photography', 'item': DOMAIN + '/foto.html'}, {'@type': 'ListItem', 'position': 2, 'name': name}]}, person]}
    head = header.replace(f'data-cat="{cat}"', f'data-cat="{cat}" class="is-on" aria-current="page"')
    # înapoi în galerie, chiar la categoria asta
    back = f'<a class="back" href="foto.html#{cat}"><svg viewBox="0 0 32 16" aria-hidden="true"><path d="M31 8 H1 M8 1 L1 8 L8 15"/></svg>Back to gallery</a>'
    write(f'{cat}.html', f'''<!doctype html>
<!-- Generat de tools/build-seo.py: nu edita aici -->
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
{meta(f'{title} | {NAME}', desc, cat + '.html', cat)}  <meta name="theme-color" content="#f2ede2">
  <link rel="preload" href="assets/fonts/mona.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="assets/css/foto.css">
  <script src="assets/js/photos.js" defer></script>
  <script src="assets/js/foto-view.js" defer></script>
  <script src="assets/js/category.js" defer></script>
  {ld(data)}
</head>
<body>
{head}
  <main class="cat">
    <div class="cat__head">
      {back}
      <h1 class="cat__name">{name}</h1>
      <p class="cat__text">{esc(desc)}</p>
    </div>
    <div class="cat__grid">
{chr(10).join(tiles)}
    </div>
    {back}
  </main>
</body>
</html>
''')

# ---------- sitemap.xml + robots.txt ----------
def entry(page, pics=()):
    f = ROOT + (page or 'index.html')
    day = datetime.date.fromtimestamp(os.path.getmtime(f)).isoformat()
    return f'  <url>\n    <loc>{DOMAIN}/{page}</loc>\n    <lastmod>{day}</lastmod>\n' + ''.join(f'    <image:image><image:loc>{DOMAIN}/{img(p, 1600)}</image:loc></image:image>\n' for p in pics) + '  </url>\n'
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'
      + entry('foto.html') + entry('index.html') + ''.join(entry(c + '.html', [p for p in photos if p['cat'] == c]) for c in CATS) + '</urlset>\n')
write('robots.txt', '# Search engines are welcome. AI training crawlers are not.\n' + ''.join(f'User-agent: {b}\n' for b in AI) + 'Disallow: /\n\nUser-agent: *\nDisallow: /tools/\nDisallow: /assets/foto/\n\n' + f'Sitemap: {DOMAIN}/sitemap.xml\n')
print(f'Gata: {len(photos)} poze, {len(CATS)} pagini de categorie, domeniu {DOMAIN}')
if 'example.com' in DOMAIN: print('ATENȚIE: schimbă DOMAIN din tools/build-seo.py înainte de publicare.')
