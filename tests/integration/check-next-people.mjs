import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readdir, readFile } from 'node:fs/promises'
import { get } from 'node:http'
import { JSDOM } from 'jsdom'
import snapshot from '../../mocks/people.json' with { type: 'json' }
import { startPeopleStub } from '../../mocks/people-api.mjs'
import { readPage, sourceFields, withNextServer } from './with-next-server.mjs'

const publicOrigin = 'https://bold-lab.ai'

/** Checks crawler headers and cached trailing-slash URLs on both hosts. */
async function checkHosts(origin, profilePath) {
  // Reversing a cached redirect to a trailing slash can trap visitors in a loop.
  const paths = ['/', '/people/', '/opportunities/', '/opportunities/phd/']
  if (profilePath) paths.push(profilePath, `${profilePath}/`)

  // Set the host header while connecting only to the loopback server.
  for (const [host, expected] of [
    ['staging.bold-lab.ai', 'noindex'],
    ['bold-lab.ai', undefined],
  ]) {
    for (const path of paths) {
      const request = get(origin + path, {
        headers: { host },
        signal: AbortSignal.timeout(15000),
      })
      const [response] = await once(request, 'response')
      response.resume()
      assert.equal(response.statusCode, 200, host + path)
      assert.equal(response.headers['x-robots-tag'], expected, host + path)
    }
  }
}

/** Checks that a local image can be loaded directly from its intended host. */
async function checkImage(origin, path) {
  const response = await fetch(origin + path, {
    method: 'HEAD',
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  })
  assert.equal(response.status, 200, path)
  assert.match(response.headers.get('content-type'), /^image\//, path)
}

/**
 * Parses server-rendered HTML without executing scripts or loading resources.
 * @param {string} origin Loopback website origin.
 * @param {string} path Public route to inspect.
 * @return {Promise<Document>} Document checked for links to inactive routes.
 */
async function page(origin, path) {
  const document = new JSDOM(await readPage(origin, path)).window.document
  // Inspect both shared navigation and links within the page itself.
  for (const link of document.querySelectorAll('a[href]')) {
    const url = new URL(link.getAttribute('href'), publicOrigin + path)
    if (url.origin === publicOrigin) {
      assert.doesNotMatch(
        url.pathname,
        /^\/(news|papers|publications)(\/|$)/,
        path,
      )
    }
  }
  return document
}

/** Checks homepage copy, actions and high-priority image delivery. */
async function checkHome(origin) {
  const home = await page(origin, '/')
  // The header returns to the top. The footer repeats the logo without a second link.
  assert.ok(home.querySelector('header a.brand[href="#top"]'))
  assert.ok(home.querySelector('footer span.footer-brand img'))
  assert.equal(home.querySelectorAll('.chapters a').length, 5)
  assert.equal(
    home.querySelector('h1')?.textContent,
    'Building the next AI paradigm.',
  )
  assert.ok(home.querySelector('.hero-lede')?.textContent)
  assert.equal(
    home.querySelector('meta[name="description"]')?.content,
    home.querySelector('.hero-lede')?.textContent,
  )
  assert.ok(home.querySelector('.hero-actions a[href="/people"]'))
  assert.ok(
    home.querySelector(
      '.hero-actions a[href="/opportunities#express-interest"]',
    ),
  )
  for (const path of ['/bold_full_vector_logo.svg', '/butterfly_swam.png']) {
    assert.ok(
      home.querySelector(
        `link[rel="preload"][as="image"][href="${path}"][fetchpriority="high"]`,
      ),
      path,
    )
    await checkImage(origin, path)
  }
}

/** Checks the Expression of Interest and PhD advert before hydration. */
async function checkOpportunities(origin) {
  const opportunities = await page(origin, '/opportunities')
  // Interior pages offer a way back to Home in both navigation landmarks.
  assert.ok(opportunities.querySelector('header a.brand[href="/"]'))
  assert.ok(opportunities.querySelector('footer a.footer-brand[href="/"] img'))
  assert.equal(opportunities.querySelector('.chapters'), null)
  assert.equal(opportunities.title, 'Opportunities | BOLD Lab')
  assert.match(
    opportunities.querySelector('meta[name="description"]')?.content,
    /express your interest/i,
  )
  // The shared URL should tell prospective students why to open the index.
  assert.match(
    opportunities.querySelector('meta[property="og:description"]')?.content,
    /PhD .*Oxford, Imperial and UCL/,
  )
  assert.ok(opportunities.querySelector('#express-interest'))

  const advert = await page(origin, '/opportunities/phd')
  assert.equal(advert.title, 'BOLD PhD studentships | BOLD Lab')
  assert.equal(
    advert.querySelector('meta[property="og:title"]')?.content,
    advert.title,
  )
  assert.match(
    advert.querySelector('meta[property="og:description"]')?.content,
    /October 2027/,
  )
  assert.match(
    advert.querySelector('main h1')?.textContent,
    /BOLD PhD studentships/,
  )
  assert.equal(advert.querySelectorAll('main h2').length, 9)
  assert.ok(advert.querySelector('main #how-to-apply'))
  assert.ok(
    advert.querySelector('a[aria-current="page"][href="/opportunities"]'),
  )
  // Only the homepage needs to preload the hero illustration.
  for (const document of [opportunities, advert]) {
    assert.equal(
      document.querySelector('link[rel="preload"][href="/butterfly_swam.png"]'),
      null,
    )
  }
}

/** Requires exactly one named profile link for each approved listing. */
async function checkDirectory(origin) {
  const directory = await page(origin, '/people')
  assert.equal(directory.title, 'Our People | BOLD Lab')
  assert.ok(directory.querySelector('form[action="/people"] input[name="q"]'))
  const expected = new Map()
  for (const { slug, name } of snapshot) expected.set(`/people/${slug}`, name)

  // Removing each matched entry also rejects duplicates and withheld profiles.
  for (const listing of directory.querySelectorAll('.person-listing')) {
    const link = listing.querySelector('a[href^="/people/"]')
    assert.ok(link, 'Missing profile link')
    const path = link.getAttribute('href')
    assert.equal(link.textContent, expected.get(path), path)
    expected.delete(path)
  }
  assert.equal(expected.size, 0, 'Incomplete People directory')
}

/** Requires the sitemap to contain only active pages and approved profiles. */
async function checkSitemap(origin) {
  const xml = await readPage(origin, '/sitemap.xml')
  const sitemap = new JSDOM(xml, { contentType: 'application/xml' }).window
    .document
  const expected = new Set()
  for (const path of ['/', '/people', '/opportunities', '/opportunities/phd']) {
    expected.add(publicOrigin + path)
  }
  for (const { slug } of snapshot)
    expected.add(`${publicOrigin}/people/${slug}`)
  for (const location of sitemap.querySelectorAll('url > loc')) {
    assert.ok(expected.delete(location.textContent), location.textContent)
  }
  assert.equal(expected.size, 0, 'Incomplete sitemap')
}

/** Verifies the profile's identity, canonical metadata and portrait origin. */
async function checkProfile(origin, profilePath, person) {
  const profile = await page(origin, profilePath)
  assert.equal(profile.querySelector('h1')?.textContent, person.name)
  assert.equal(profile.title, `${person.name} | BOLD Lab`)
  assert.equal(
    profile.querySelector('link[rel="canonical"]')?.href,
    publicOrigin + profilePath,
  )
  assert.equal(
    profile.querySelector('meta[property="og:title"]')?.content,
    profile.title,
  )
  const portrait = new URL(person.image, stub.baseUrl)
  assert.equal(
    profile.querySelector('meta[property="og:image"]')?.content,
    portrait.href,
  )
  assert.equal(profile.querySelector('.profile-panel img')?.src, portrait.href)
  // Never contact an external asset host from this local integration check.
  if (portrait.origin === stub.baseUrl) {
    await checkImage(stub.baseUrl, portrait.pathname)
    await readPage(origin, portrait.pathname, 404)
  }
}

/** Checks the public snapshot and unavailable routes against the same build. */
async function checkPages(origin) {
  const person =
    snapshot.find(({ image }) => image.startsWith('/')) ?? snapshot[0]
  const profilePath = person && `/people/${person.slug}`
  await checkHosts(origin, profilePath)
  await checkHome(origin)
  await checkOpportunities(origin)
  await checkDirectory(origin)
  await checkSitemap(origin)
  if (person) await checkProfile(origin, profilePath, person)

  // Retired routes and source files must be inaccessible to visitors.
  for (const path of [
    '/news',
    '/news/example',
    '/papers',
    '/publications',
    '/opportunities/phd-students',
    '/opportunities/phd/unknown',
    '/our_people.json',
    '/mocks/people.json',
    '/api/public/v1/people',
  ]) {
    await readPage(origin, path, 404)
  }
}

/** Rejects inactive archives and source data in the production JS and CSS. */
async function checkBrowserBundles() {
  // Look for routes, archive markup and sample content identifiers.
  const archives =
    /\/(news|papers|publications)\b|featured-news-layout|paper-card-grid|bold-lab-launch|autocurricula-tool-using-agents/
  const files = await readdir('.next/static', { recursive: true })
  assert.ok(
    files.some((file) => file.endsWith('.js')),
    'Expected browser JS',
  )
  assert.ok(
    files.some((file) => file.endsWith('.css')),
    'Expected browser CSS',
  )
  for (const file of files) {
    if (!file.endsWith('.js') && !file.endsWith('.css')) continue
    const code = await readFile(`.next/static/${file}`, 'utf8')
    assert.ok(!archives.test(code), `Inactive News or Papers in ${file}`)
    assert.ok(!sourceFields.test(code), `Source data in ${file}`)
    // Only public page responses can carry the mock portraits.
    assert.ok(
      !code.includes('/profile-assets/'),
      `People mock bundled into ${file}`,
    )
  }
}

await checkBrowserBundles()
const stub = await startPeopleStub()
try {
  process.env.BOLD_CONTENT_ENV = 'local'
  process.env.BOLD_OS_LOCAL_API_BASE_URL = stub.baseUrl
  await withNextServer(checkPages)
  console.log(
    'Next.js pages, metadata, image assets and browser bundles passed.',
  )
} catch (error) {
  console.error(error)
  process.exitCode = 1
} finally {
  await stub.close()
}
