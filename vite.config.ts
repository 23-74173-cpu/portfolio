import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import deployment from './vercel.json' with { type: 'json' }

// Vercel only rewrites the client routes, so requests for certificate originals
// (PDF/JPG/PNG) fall through to a 404. `vite preview` normally serves the SPA
// shell for unknown paths; mirror the hosting policy so local verification is
// meaningful instead of reporting a shell response as a 200.
function certificateOriginalsNotFound(): Plugin {
  const original = /^\/certs\/.+\.(?:pdf|jpe?g|png)$/i
  return {
    name: 'certificate-originals-not-found',
    configurePreviewServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = (request.url ?? '').split('?')[0] ?? ''
        if (original.test(pathname)) {
          response.statusCode = 404
          response.setHeader('Content-Type', 'text/plain; charset=utf-8')
          response.end('Not found')
          return
        }
        next()
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), certificateOriginalsNotFound()],
  build: { sourcemap: false },
  // Exercise the exact hosting policy locally; Vite development still needs HMR.
  preview: {
    headers: Object.fromEntries(deployment.headers.flatMap(({ headers }) => headers.map(({ key, value }) => [key, value]))),
  },
})
