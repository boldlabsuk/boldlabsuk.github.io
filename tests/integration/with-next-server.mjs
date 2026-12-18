import { once } from 'node:events'
import { createServer } from 'node:http'

// Callers configure their isolated content source before Next reads the environment.
export async function withNextServer(checkPages) {
  process.env.NODE_ENV = 'production'
  process.env.VERCEL_ENV = 'development'
  process.env.NEXT_TELEMETRY_DISABLED = '1'
  const { default: next } = await import('next')
  const app = next({ dev: false, quiet: true, hostname: '127.0.0.1' })
  const server = createServer()
  try {
    await app.prepare()
    server.on('request', app.getRequestHandler())
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    await checkPages(`http://127.0.0.1:${server.address().port}`)
  } finally {
    server.close()
    await app.close()
  }
}
