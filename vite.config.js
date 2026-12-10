import vue from '@vitejs/plugin-vue'

// Pages: index.html is the static landing (the taste-skill kit in public/assets), contoh.html the sample invitations, app.html the Vue app
// for every other route (/:slug, /admin, /g/:token). Cloudflare does the same split in worker.js.
const appShell = {
  name: 'app-shell',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const path = req.url.split('?')[0]
      if (path === '/contoh') req.url = req.url.replace('/contoh', '/contoh.html') // Cloudflare serves it extensionless too
      else if (req.headers.accept?.includes('text/html') && path !== '/' && path !== '/index.html' && !path.includes('.')) req.url = '/app.html'
      next()
    })
  },
}

export default {
  appType: 'mpa',
  plugins: [vue(), appShell],
  build: {
    assetsDir: '_app', // public/assets holds the landing's kit; keep the app's bundles apart
    rollupOptions: { input: { index: 'index.html', contoh: 'contoh.html', app: 'app.html' } },
  },
}
