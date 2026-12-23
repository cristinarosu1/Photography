/* Două adrese, un singur proiect:
   photography.cristinarosu.com -> index.html (site-ul foto)
   cristinarosu.com             -> work.html  (pagina profesională)
   Rulează doar pentru adresele din run_worker_first (wrangler.jsonc); restul fișierelor merg direct. */
const MAIN = 'cristinarosu.com';
const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const main = url.hostname === MAIN;
    // /work e adresa veche a paginii profesionale
    if (url.hostname === `www.${MAIN}` || url.pathname !== '/') {
      return Response.redirect(`https://${MAIN}/`, 301);
    }
    const page = main ? new Request(new URL('/work', url), request) : request;
    const found = await env.ASSETS.fetch(page);
    const response = new Response(found.body, found);
    for (const [name, value] of Object.entries(SECURITY)) response.headers.set(name, value);
    return response;
  },
};
