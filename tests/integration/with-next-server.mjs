import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'

// These source-only keys must stay out of HTML, component data and scripts.
export const sourceFields =
  /our_people\.json|listOnBoldWebsite|profilePicture|researchInterestKeywords|phdStartYearStatus|cdtStudent|cdtStartYear|phdSortSurname/

/**
 * Reads a complete response including the React Server Component payload.
 * @param {string} origin Loopback server origin.
 * @param {string} path Website route including any query.
 * @param {number} status Required HTTP status.
 * @return {Promise<string>} Response text after checking status and privacy.
 */
export async function readPage(origin, path, status = 200) {
  const response = await fetch(origin + path, {
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  })
  assert.equal(response.status, status, path)
  const body = await response.text()
  // A failed comparison must never print the potentially sensitive response.
  assert.ok(!sourceFields.test(body), `Source data in ${path}`)
  return body
}

/**
 * Runs a check against the production build on a temporary loopback port.
 * Callers configure the content source before Next reads the environment.
 * @param {(origin: string) => Promise<void>} checkPages Checks to run.
 * @return {Promise<void>} Settles after shutdown, propagating check failures.
 */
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
    // Release both listeners and framework resources even on assertion failure.
    server.close()
    await app.close()
  }
}
