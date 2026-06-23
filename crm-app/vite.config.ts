import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import type { Plugin, Connect } from 'vite'
import type { ServerResponse } from 'http'

function ocrApiPlugin(): Plugin {
  return {
    name: 'ocr-api-dev',
    configureServer(server) {
      server.middlewares.use('/api/state', async (req: Connect.IncomingMessage, res: ServerResponse) => {
        try {
          const chunks: Buffer[] = []
          for await (const chunk of req as AsyncIterable<Buffer>) chunks.push(chunk)
          const body = chunks.length ? Buffer.concat(chunks) : undefined

          const headers: Record<string, string> = {}
          for (const [key, val] of Object.entries(req.headers)) {
            if (typeof val === 'string') headers[key] = val
            else if (Array.isArray(val)) headers[key] = val.join(', ')
          }

          const request = new Request('http://localhost/api/state', {
            method: req.method ?? 'GET',
            headers,
            ...(body?.length ? { body } : {}),
          })

          const { default: handler } = await import('./api/state.ts')
          const response = await handler(request)

          res.statusCode = response.status
          response.headers.forEach((value: string, key: string) => res.setHeader(key, value))
          res.end(await response.text())
        } catch (err) {
          console.error('[State API]', err)
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'State server error' }))
        }
      })

      server.middlewares.use('/api/ocr', async (req: Connect.IncomingMessage, res: ServerResponse) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end('Method not allowed')
          return
        }
        try {
          const chunks: Buffer[] = []
          for await (const chunk of req as AsyncIterable<Buffer>) {
            chunks.push(chunk)
          }
          const body = Buffer.concat(chunks)

          const headers: Record<string, string> = {}
          for (const [key, val] of Object.entries(req.headers)) {
            if (typeof val === 'string') headers[key] = val
            else if (Array.isArray(val)) headers[key] = val.join(', ')
          }

          const request = new Request('http://localhost/api/ocr', {
            method: 'POST',
            headers,
            body,
          })

          const { default: handler } = await import('./api/ocr.ts')
          const response = await handler(request)

          res.statusCode = response.status
          response.headers.forEach((value: string, key: string) => res.setHeader(key, value))
          res.end(await response.text())
        } catch (err) {
          console.error('[OCR API]', err)
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'OCR server error' }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  Object.assign(process.env, env)

  return {
    plugins: [react(), ocrApiPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: parseInt(process.env.PORT || '5174'),
      strictPort: false,
    },
  }
})
