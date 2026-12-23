# Site portofoliu — Cristina Roșu

Site static (HTML + CSS + JS), fără build. Animații: GSAP + ScrollTrigger, smooth scroll: Lenis, fundal lichid: WebGL propriu (`assets/js/liquid.js`).

## Pagini
| Fișier | Ce este |
|---|---|
| `work.html` | `cristinarosu.com`, pagina profesională („My work”): hero cu sticlă lichidă, drum orizontal (Despre → Expertiză → Parcurs → Proiecte → Hobby), servicii, proces, contact |
| `atelier.html` | Varianta „Atelier”: masă de desen cu obiecte mutabile, fiecare proiect e o planșă care trece din schiță în lucrare |
| `index.html` | `photography.cristinarosu.com`, site-ul foto (engleză): titlu → planșă orizontală → carusel cu cele mai recente 15 poze pe categorie |
| `flora.html`, `fauna.html`, `landscapes.html`, `places.html`, `film.html` | Toate pozele din categorie. Generate, nu se editează de mână |

## Cum îl vezi local
Deschide un terminal în folder și rulează:
```
python3 -m http.server 8000
```
apoi intră pe http://localhost:8000 (merge și cu dublu-click pe `index.html`, dar serverul local e mai fidel).

## De completat
1. **Capturi proiecte** → pune în `assets/proiecte/`:
   `mihaela-argesanu.jpg`, `fantana-de-sanatate.jpg`, `ba-da-putem.jpg`, `sarciomed.jpg`
   (captură de homepage, ~1600 px lățime). Până atunci se afișează machete stilizate.
2. **Fotografii**: 270 de cadre în `assets/photos/640` și `assets/photos/1600` (WebP, fără EXIF/GPS). Titlurile, locurile, categoriile și ce apare în carusel (`recent`) se editează în `assets/js/photos.js`.
   `assets/foto/`, `assets/js/foto-data.js` și `assets/js/foto-previz.js` sunt din versiunea veche și nu mai sunt folosite.
3. Verifică textul „Acum — Independent” din secțiunea Parcurs (`work.html`) dacă descrie corect situația ta actuală.
4. **Domeniul** este `photography.cristinarosu.com`. Dacă se schimbă, scrie-l în `tools/build-seo.py` (linia `DOMAIN`) și rulează `python3 tools/build-seo.py`. Actualizează `sitemap.xml`, `robots.txt`, paginile de categorie și etichetele SEO. Rulează-l și după ce modifici `assets/js/photos.js`.

## Accesibilitate
Pe mobil și când sistemul cere „mișcare redusă”, drumul orizontal devine vertical și animațiile de scroll se opresc.

## Publicare
- **Cloudflare Workers** publică singur site-ul la fiecare push în `main`. Setările sunt în `wrangler.jsonc`, `_redirects` și `_headers`, iar ce nu se publică e în `.assetsignore`; `.htaccess` nu are efect aici. Punctele de mai jos sunt pentru Apache.
- Urcă tot folderul în rădăcina domeniului, inclusiv fișierul ascuns `.htaccess` (merge pe Apache și LiteSpeed; pe Nginx, Netlify sau Vercel nu are efect).
- **Nu îl pune peste un WordPress instalat pe același domeniu**: `.htaccess` blochează `wp-admin`, `wp-login.php` și orice fișier PHP.
- Nu e nevoie să urci `assets/foto/`, `tools/` și `README.md`.
