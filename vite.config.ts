import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // Root of andershyattmusic.com. Do not deploy this until DNS points here.
  base: '/',
  plugins: [
    react(),
    {
      name: 'inquiry-review-copy',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url === '/inquiry' || req.url === '/inquiry/') req.url = '/inquiry/index.html'
          if (req.url === '/inquiry-review' || req.url === '/inquiry-review/') req.url = '/inquiry-review/index.html'
          if (req.url === '/contact-form' || req.url === '/contact-form/') req.url = '/contact-form/index.html'
          if (req.url === '/pay' || req.url?.startsWith('/pay/?')) req.url = '/pay/index.html' + (req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '')
          next()
        })
      },
    },
  ],
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        planner: 'planner/index.html',
        pipeline: 'pipeline/index.html',
        pay: 'pay/index.html',
      },
    },
  },
})
