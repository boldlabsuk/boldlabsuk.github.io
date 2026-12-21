import assert from 'node:assert/strict'
import { withNextServer } from './with-next-server.mjs'

// Intercept the HTTPS boundary before Next wraps fetch. No request in this
// check may leave the process, including one sent to the wrong environment.
const localFetch = globalThis.fetch
const requests = []
globalThis.fetch = async (input) => {
  requests.push(String(input.url ?? input))
  return Response.json([])
}

/** Checks crawler policy and API isolation for both Vercel environments. */
async function checkEnvironments(origin) {
  delete process.env.BOLD_CONTENT_ENV
  process.env.BOLD_OS_STAGING_API_BASE_URL =
    'https://staging.example.org/publicContent'
  process.env.BOLD_OS_PRODUCTION_API_BASE_URL =
    'https://production.example.org/publicContent'

  /**
   * Requires the exact list of requests, including none for missing settings.
   * @param {number} status Expected directory status.
   * @param {string[]} expected Public API destinations in request order.
   * @return {Promise<void>} Rejects if the directory selects another source.
   */
  async function checkDirectory(status, expected = []) {
    const response = await localFetch(`${origin}/people`)
    await response.text()
    assert.equal(response.status, status)
    assert.deepEqual(requests.splice(0), expected)
  }

  process.env.VERCEL_ENV = 'preview'
  await checkDirectory(200, [
    'https://staging.example.org/publicContent/api/public/v1/people',
  ])
  assert.match(
    await (await localFetch(`${origin}/robots.txt`)).text(),
    /Disallow: \//,
  )
  delete process.env.BOLD_OS_STAGING_API_BASE_URL
  await checkDirectory(500)

  process.env.VERCEL_ENV = 'production'
  await checkDirectory(200, [
    'https://production.example.org/publicContent/api/public/v1/people',
  ])
  assert.match(
    await (await localFetch(`${origin}/robots.txt`)).text(),
    /Sitemap: https:\/\/bold-lab.ai\/sitemap.xml/,
  )
  delete process.env.BOLD_OS_PRODUCTION_API_BASE_URL
  await checkDirectory(500)
}

try {
  await withNextServer(checkEnvironments)
  console.log(
    'Staging and production API selection and missing settings passed.',
  )
} catch (error) {
  console.error(error)
  process.exitCode = 1
} finally {
  globalThis.fetch = localFetch
}
