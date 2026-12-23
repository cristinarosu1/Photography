# Site portofoliu — Cristina Roșu

Site static (HTML + CSS + JS), fără build. Animații: GSAP + ScrollTrigger, smooth scroll: Lenis, fundal lichid: WebGL propriu (`assets/js/liquid.js`).

## Pagini
| Fișier | Ce este |
|---|---|
| `index.html` | Varianta principală: hero cu sticlă lichidă, drum orizontal (Despre → Expertiză → Parcurs → Proiecte → Hobby), servicii, proces, contact |
| `atelier.html` | Varianta „Atelier”: masă de desen cu obiecte mutabile, fiecare proiect e o planșă care trece din schiță în lucrare |
| `foto.html` | Portofoliul foto (hobby): rolă orizontală pe serii, grilă la „Toate”, filtre, lightbox |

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
2. **Fotografii**: 99 de cadre sunt deja în `assets/foto/` (redimensionate la 1800 px, fără EXIF/GPS). Titlurile, locurile, categoriile și ce apare în „Selecție” se editează în `assets/js/foto-data.js`.
   Galeria încarcă variantele mici din `assets/foto/mici/` (același nume de fișier). Când adaugi sau înlocuiești o poză, refă-le:
   `sips -Z 1100 -s format jpeg -s formatOptions 70 assets/foto/*.jpg --out assets/foto/mici`
3. Verifică textul „Acum — Independent” din secțiunea Parcurs (`index.html`) dacă descrie corect situația ta actuală.

## Accesibilitate
Pe mobil și când sistemul cere „mișcare redusă”, drumul orizontal devine vertical și animațiile de scroll se opresc.
# Photography
