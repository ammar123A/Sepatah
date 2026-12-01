// Cloudflare Pages: serve the Vue app (app.html) for every page route, same split as appShell in vite.config.js.
// Files (anything with a dot), the landing at / and the static /credits page pass through untouched.
// Pages serves app.html at /app (it strips .html), so that is the asset we fetch.
const STATIC_PAGES = new Set(['/', '/credits'])

export const onRequest = ({ request, next, env }) => {
  const url = new URL(request.url)
  if (STATIC_PAGES.has(url.pathname) || url.pathname.includes('.')) return next()
  return env.ASSETS.fetch(new URL('/app', url))
}
