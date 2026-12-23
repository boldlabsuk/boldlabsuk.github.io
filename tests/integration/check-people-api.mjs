import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { JSDOM } from 'jsdom'
import { readPage, withNextServer } from './with-next-server.mjs'

// Mutate the upstream response without restarting or rebuilding Next.js.
const person = {
  slug: 'example-researcher',
  name: 'Élodie Researcher',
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

/**
 * Checks that metadata and page rendering share the same API request.
 * @param {string} origin Loopback website origin.
 * @param {string} route Directory, profile or sitemap path.
 * @param {number} status Expected status, including withdrawal and failure.
 * @return {Promise<string>} Response text free of private and fallback data.
 */
async function page(origin, route, status = 200) {
  const body = await readPage(origin, route, status)
  assert.deepEqual(requests.splice(0), ['GET /api/public/v1/people'], route)
  assert.ok(!body.includes(sentinel), `Leaked upstream data in ${route}`)
  // Synthetic portraits are hosted externally, unlike the local snapshot.
  assert.ok(!body.includes('/profile-assets/'), `Mock fallback in ${route}`)
  return body
}

/** Checks that the published profile is discoverable before hydration. */
async function checkPublication(origin) {
  const html = await page(origin, '/people')
  assert.ok(!html.includes(person.bio), 'Unexpected biography in the directory')
  const directory = new JSDOM(html).window.document
  assert.equal(directory.querySelectorAll('.person-listing').length, 1)
  assert.equal(
    directory.querySelector(`a[href="${path}"]`)?.textContent,
    person.name,
  )

  const sitemap = await page(origin, '/sitemap.xml')
  assert.ok(sitemap.includes(path))
  assert.equal(sitemap.match(/\/people\//g)?.length, 1)

  // An unknown slug must remain absent even with a nonempty directory.
  await page(origin, '/people/no-such-profile', 404)
  const profile = new JSDOM(await page(origin, path)).window.document
  assert.equal(profile.title, `${person.name} | BOLD Lab`)
  assert.equal(
    profile.querySelector('meta[property="og:image"]')?.content,
    person.image,
  )
  assert.equal(profile.querySelector('.detail-lede')?.textContent, person.bio)
}

/** Verifies accent-insensitive search with a second, nonmatching listing. */
async function checkSearch(origin) {
  const html = await page(origin, '/people?q=Elodie')
  const filtered = new JSDOM(html).window.document
  const matches = filtered.querySelectorAll('.person-listing')
  assert.equal(matches.length, 1)
  assert.equal(
    matches[0].querySelector(`a[href="${path}"]`)?.textContent,
    person.name,
  )
}

/** Exercises publication, edits, withdrawal and failure on one running site. */
async function checkChanges(origin) {
  // Editorial thumbnails remain usable even when the directory is empty.
  const homepage = new JSDOM(await readPage(origin, '/')).window.document
  assert.deepEqual(requests, [], 'Home must not request the People roster')
  assert.equal(
    homepage.querySelectorAll('#team img[src^="/faculty/"]').length,
    7,
  )

  await page(origin, path, 404)
  people = [person]
  await checkPublication(origin)

  people = [{ ...person, name: 'Alex Example', slug: 'alex-example' }, person]
  await checkSearch(origin)

  const edited = { ...person, bio: 'Revised public biography.' }
  people = [edited]
  const revision = new JSDOM(await page(origin, path)).window.document
  assert.equal(
    revision.querySelector('meta[name="description"]')?.content,
    edited.bio,
  )
  assert.equal(revision.querySelector('.detail-lede')?.textContent, edited.bio)

  people = []
  await page(origin, path, 404)
  assert.ok(!(await page(origin, '/people')).includes(person.name))
  assert.ok(!(await page(origin, '/sitemap.xml')).includes('/people/'))

  // Reject a malformed success and an error with an otherwise valid body.
  people = [{ ...person, internalId: sentinel }]
  await page(origin, '/people', 500)
  status = 503
  people = [{ ...person, bio: sentinel }]
  await page(origin, path, 500)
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
