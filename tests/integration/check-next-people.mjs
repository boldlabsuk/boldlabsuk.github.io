import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readdir, readFile } from 'node:fs/promises'
import { get } from 'node:http'
import { JSDOM } from 'jsdom'
import snapshot from '../../mocks/people.json' with { type: 'json' }
import { startPeopleStub } from '../../mocks/people-api.mjs'
import { withNextServer } from './with-next-server.mjs'

// Check the complete response, including the React Server Component payload.
const sourceFields =
  /our_people\.json|listOnBoldWebsite|profilePicture|researchInterestKeywords|phdStartYearStatus|cdtStudent|cdtStartYear|phdSortSurname/
const profilePath = '/people/joao-henriques'
const portrait = '/profile-assets/joao-henriques.webp'

async function checkPages(origin) {
  // Set the host header while connecting only to the loopback server.
  for (const [host, expected] of [
    ['staging.bold-lab.ai', 'noindex'],
    ['bold-lab.ai', undefined],
  ]) {
    // Some browsers cached the old host's permanent redirects to these URLs.
    // A redirect back to the slashless path would trap those visitors in a loop.
    for (const path of [
      '/',
      profilePath,
      '/people/',
      `${profilePath}/`,
      '/opportunities/',
      '/opportunities/phd/',
    ]) {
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

  async function checkImage(path, base = origin) {
    const response = await fetch(base + path, {
      method: 'HEAD',
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    })
    assert.equal(response.status, 200, path)
    assert.match(response.headers.get('content-type'), /^image\//, path)
  }

  async function page(path, status = 200) {
    const response = await fetch(origin + path, {
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    })
    assert.equal(response.status, status, path)
    const html = await response.text()
    assert.ok(!sourceFields.test(html), `Source data in ${path}`)
    // Parse HTML without running scripts or loading external resources.
    return new JSDOM(html).window.document
  }

  const home = await page('/')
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
    await checkImage(path)
  }

  const opportunities = await page('/opportunities')
  assert.equal(opportunities.title, 'Opportunities | BOLD Lab')
  assert.match(
    opportunities.querySelector('meta[name="description"]')?.content,
    /express your interest/i,
  )
  assert.ok(opportunities.querySelector('#express-interest'))
  const advert = await page('/opportunities/phd')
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
  for (const document of [opportunities, advert]) {
    assert.equal(
      document.querySelector('link[rel="preload"][href="/butterfly_swam.png"]'),
      null,
    )
  }

  const directory = await page('/people')
  assert.equal(directory.title, 'Our People | BOLD Lab')
  assert.ok(directory.querySelector('form[action="/people"] input[name="q"]'))
  assert.equal(
    directory.querySelectorAll('.person-listing').length,
    snapshot.length,
  )
  const filtered = await page('/people?q=Joao')
  const matches = filtered.querySelectorAll('.person-listing')
  assert.equal(matches.length, 1)
  assert.equal(
    matches[0].querySelector(`a[href="${profilePath}"]`)?.textContent,
    'João Henriques',
  )

  const profile = await page(profilePath)
  assert.equal(profile.querySelector('h1')?.textContent, 'João Henriques')
  assert.equal(profile.title, 'João Henriques | BOLD Lab')
  assert.equal(
    profile.querySelector('link[rel="canonical"]')?.href,
    `https://bold-lab.ai${profilePath}`,
  )
  assert.equal(
    profile.querySelector('meta[property="og:title"]')?.content,
    profile.title,
  )
  assert.ok(
    profile
      .querySelector('meta[property="og:image"]')
      ?.content.endsWith(portrait),
  )
  assert.equal(
    profile.querySelector('.profile-panel img')?.src,
    stub.baseUrl + portrait,
  )
  await checkImage(portrait, stub.baseUrl)
  for (const path of [
    '/news',
    '/papers',
    '/opportunities/phd-students',
    '/opportunities/phd/unknown',
    '/people/no-such-profile',
    '/our_people.json',
    '/mocks/people.json',
    '/api/public/v1/people',
    portrait,
  ]) {
    await page(path, 404)
  }
}

// Directory data can travel as public props, but the mock must stay out of JS.
const files = await readdir('.next/static', { recursive: true })
const scripts = files.filter((file) => file.endsWith('.js'))
assert.ok(scripts.length, 'Expected a Next.js production build')
for (const file of scripts) {
  const code = await readFile(`.next/static/${file}`, 'utf8')
  assert.ok(!sourceFields.test(code), `Source data in ${file}`)
  assert.ok(!code.includes(portrait), `People mock bundled into ${file}`)
}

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
