import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { JSDOM } from 'jsdom'
import { withNextServer } from './with-next-server.mjs'

// Mutate the upstream response without restarting or rebuilding Next.js.
const person = {
  slug: 'example-researcher',
  name: 'Example Researcher',
  role: 'Postdoc',
  section: 'Postdoc',
  bio: 'Initial public biography.',
  image: 'https://example.org/researcher.webp',
  researchAreas: [],
}
const path = `/people/${person.slug}`
const sentinel = 'private-sentinel-do-not-serialize'
const requests = []
let people = []
let status = 200
const api = createServer((request, response) => {
  requests.push(`${request.method} ${request.url}`)
  response.writeHead(status, { 'Content-Type': 'application/json' })
  response.end(JSON.stringify(people))
})

async function checkChanges(origin) {
  async function page(route, expectedStatus = 200) {
    const response = await fetch(origin + route, {
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    })
    const body = await response.text()
    // Metadata and the page should share one validated response per request.
    assert.deepEqual(requests.splice(0), ['GET /api/public/v1/people'], route)
    assert.equal(response.status, expectedStatus, route)
    assert.ok(!body.includes(sentinel), `Leaked upstream data in ${route}`)
    assert.ok(!body.includes('joao-henriques'), `Mock fallback in ${route}`)
    return body
  }

  await page(path, 404)
  people = [person]
  const html = await page('/people')
  assert.ok(!html.includes(person.bio), 'Unexpected biography in the directory')
  const directory = new JSDOM(html).window.document
  assert.equal(directory.querySelectorAll('.person-listing').length, 1)
  assert.equal(
    directory.querySelector(`a[href="${path}"]`)?.textContent,
    person.name,
  )
  assert.ok((await page('/sitemap.xml')).includes(path))
  const profile = new JSDOM(await page(path)).window.document
  assert.equal(profile.title, `${person.name} | BOLD Lab`)
  assert.equal(
    profile.querySelector('meta[property="og:image"]')?.content,
    person.image,
  )
  assert.equal(profile.querySelector('.detail-lede')?.textContent, person.bio)

  const edited = { ...person, bio: 'Revised public biography.' }
  people = [edited]
  const revision = new JSDOM(await page(path)).window.document
  assert.equal(
    revision.querySelector('meta[name="description"]')?.content,
    edited.bio,
  )
  assert.equal(revision.querySelector('.detail-lede')?.textContent, edited.bio)

  people = []
  await page(path, 404)
  assert.ok(!(await page('/people')).includes(person.name))
  assert.ok(!(await page('/sitemap.xml')).includes(path))

  // Reject a malformed success and an error with an otherwise valid body.
  people = [{ ...person, internalId: sentinel }]
  await page('/people', 500)
  status = 503
  people = [{ ...person, bio: sentinel }]
  await page(path, 500)
}

try {
  api.listen(0, '127.0.0.1')
  await once(api, 'listening')
  process.env.BOLD_CONTENT_ENV = 'local'
  process.env.BOLD_OS_LOCAL_API_BASE_URL = `http://127.0.0.1:${api.address().port}`
  await withNextServer(checkChanges)
  console.log('People API publication, edits, withdrawal and failures passed.')
} catch (error) {
  console.error(error)
  process.exitCode = 1
} finally {
  api.close()
}
