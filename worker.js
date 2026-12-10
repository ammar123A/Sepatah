// Runs only when no file in dist matches (/, /contoh and /credits are real files, so they never get here).
// Page routes (/:slug, /admin, /g/:token) get the Vue app, same split as appShell in vite.config.js.
// Missing files (anything with a dot) stay 404 so a stale chunk never comes back as HTML.
export default {
  fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname.includes('.')) return new Response('Not found', { status: 404 })
    return env.ASSETS.fetch(new URL('/app', url)) // Cloudflare serves app.html at /app
  },
}
