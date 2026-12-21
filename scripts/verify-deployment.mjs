import { readFile } from 'node:fs/promises'
import { isDeepStrictEqual } from 'node:util'
import { publicApiBaseUrl } from '../src/server/config.ts'
import {
  peoplePath,
  publicPeopleSchema,
} from '../src/shared/people/contract.ts'
import { normalizePeopleText } from '../src/shared/people/sections.ts'
import { publicSiteUrl } from '../src/shared/site.ts'

/** Requests one route anonymously without following sign-in redirects. */
function request(url, headers) {
  return fetch(url, {
    headers,
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
  })
}

/** Reads the unmodified JSON to allow an exact publication comparison. */
async function readPeople(apiBase) {
  // The base can include a function path, so append the versioned endpoint.
  const endpoint = apiBase.replace(/\/+$/, '') + peoplePath
  const response = await request(endpoint, { Accept: 'application/json' })
  if (
    response.status !== 200 ||
    !/^application\/json(?:\s*;|$)/i.test(
      response.headers.get('content-type') ?? '',
    )
  ) {
    await response.body?.cancel()
    throw new Error(
      `Expected a JSON People response, received HTTP ${response.status}`,
    )
  }
  try {
    return await response.json()
  } catch {
    // Parser errors can quote unpublished fields from a malformed response.
    throw new Error('Invalid JSON People response')
  }
}

/** Reads one validated publication for all website comparisons. */
async function publishedPeople(base) {
  const result = publicPeopleSchema.safeParse(await readPeople(base))
  if (!result.success) throw new Error('Invalid public People response')
  const profiles = new Map()
  for (const person of result.data) {
    // Root-relative images belong to the host, independently of the function path.
    person.image = new URL(person.image, base).href
    profiles.set(`/people/${person.slug}`, person)
  }
  return profiles
}

/** Fails if any path responds with something other than a genuine 404. */
async function checkMissingPaths(origin, paths) {
  for (const path of paths) {
    const response = await request(new URL(path, origin))
    await response.body?.cancel()
    if (response.status !== 404)
      throw new Error(`Unexpected public path ${path}`)
  }
}

/** Checks the approved JSON, every portrait and blocked mock source paths. */
export async function verifyHostedMock(origin) {
  const { default: snapshot } = await import('../mocks/people.json', {
    with: { type: 'json' },
  })
  // The contract trims labels, so compare the original JSON for publication.
  const payload = await readPeople(origin)
  if (
    !isDeepStrictEqual(payload, snapshot) ||
    !publicPeopleSchema.safeParse(payload).success
  ) {
    throw new Error('Hosted profiles differ from the approved fixture')
  }

  // Bound the number of concurrent downloads while checking every image.
  for (let i = 0; i < snapshot.length; i += 6) {
    await Promise.all(
      snapshot.slice(i, i + 6).map(async ({ image }) => {
        const portrait = await request(new URL(image, origin))
        const bytes = await readFile(
          new URL(`../mocks${image}`, import.meta.url),
        )
        if (
          portrait.status !== 200 ||
          !portrait.headers.get('content-type')?.startsWith('image/') ||
          !bytes.equals(Buffer.from(await portrait.arrayBuffer()))
        ) {
          throw new Error(`Missing or changed portrait at ${image}`)
        }
      }),
    )
  }
  await checkMissingPaths(origin, [
    '/',
    '/profile-assets',
    '/our_people.json',
    '/incoming',
    '/mocks/people.json',
  ])
  return snapshot.length
}

/** Requires an anonymous challenge on each representative preview route. */
export async function verifyProtectedPreview(origin) {
  for (const path of [
    '/',
    '/people',
    '/people/preview-probe',
    '/opportunities',
    '/opportunities/phd',
    '/sitemap.xml',
  ]) {
    const expectedUrl = new URL(path, origin)
    const response = await request(expectedUrl)
    await response.body?.cancel()
    if (response.status === 401 || response.status === 403) continue
    const login = URL.parse(response.headers.get('location') ?? '')
    if (
      response.status !== 302 ||
      login?.origin !== 'https://vercel.com' ||
      login.pathname !== '/sso-api' ||
      !login.searchParams.get('nonce') ||
      login.searchParams.get('url') !== expectedUrl.href
    ) {
      throw new Error(`Preview protection was not confirmed on ${path}`)
    }
  }
}

/** Compares every listing with the expected slug, name and portrait. */
function checkDirectory(document, profiles) {
  const seen = new Set()
  for (const card of document.querySelectorAll('.person-listing')) {
    const link = card.querySelector('a[href^="/people/"]')
    const path = link?.getAttribute('href')
    const person = profiles.get(path)
    if (
      !person ||
      seen.has(path) ||
      person.name !== link.textContent ||
      card.querySelector('img')?.src !== person.image
    ) {
      throw new Error('Unexpected directory listing or portrait')
    }
    seen.add(path)
  }
  if (seen.size !== profiles.size)
    throw new Error('Incomplete People directory')
  // An HTTP 200 sign-in page also has no listings.
  return (
    profiles.size > 0 ||
    document.querySelector('#people-results[role="status"]')
  )
}

/** Rejects the feedback loader in either HTML or a shared client chunk. */
function checkNoToolbar(body, path) {
  if (body.includes('vercel.live/_next-live/feedback/')) {
    throw new Error(`Vercel Toolbar detected in ${path}`)
  }
}

/** Requires an indexable page with a single canonical production URL. */
function checkProductionMetadata(doc, path) {
  const robots = doc.querySelectorAll(
    'meta[name="robots" i], meta[name="googlebot" i]',
  )
  for (const tag of robots) {
    if (/\b(noindex|none)\b/i.test(tag.content))
      throw new Error(`Unexpected noindex on ${path}`)
  }
  const route = new URL(path, publicSiteUrl).pathname.replace(/\/$/, '') || '/'
  const links = doc.querySelectorAll('link[rel="canonical"]')
  if (
    links.length !== 1 ||
    URL.parse(links[0].href)?.href !== publicSiteUrl + route
  ) {
    throw new Error(`Incorrect production canonical URL on ${path}`)
  }
}

/** Checks the public review site, including its indexing restrictions. */
export async function verifyStaging(
  origin,
  base = process.env.BOLD_OS_STAGING_API_BASE_URL,
) {
  const api = publicApiBaseUrl({
    BOLD_CONTENT_ENV: 'staging',
    BOLD_OS_STAGING_API_BASE_URL: base,
    BOLD_OS_PRODUCTION_API_BASE_URL:
      process.env.BOLD_OS_PRODUCTION_API_BASE_URL,
  })
  await verifyWebsite(origin, 'staging', await publishedPeople(api))
}

/** Requires a separate production API before checking public content. */
export async function verifyProduction(
  origin,
  base = process.env.BOLD_OS_PRODUCTION_API_BASE_URL,
) {
  const api = publicApiBaseUrl({
    BOLD_CONTENT_ENV: 'production',
    BOLD_OS_PRODUCTION_API_BASE_URL: base,
  })
  const staging = publicApiBaseUrl({
    BOLD_CONTENT_ENV: 'staging',
    BOLD_OS_STAGING_API_BASE_URL: process.env.BOLD_OS_STAGING_API_BASE_URL,
  })
  const host = new URL(api).hostname
  if (
    host.endsWith('.') ||
    host === new URL(staging).hostname.replace(/\.$/, '') ||
    host === new URL(origin).hostname
  )
    throw new Error('Production requires an independent HTTPS API')
  await verifyWebsite(origin, 'production', await publishedPeople(api))
}

/** Lists the pages and checks shared by clean and trailing-slash URLs. */
function websitePages(staging, profiles) {
  // Exercise one representative profile so request volume stays bounded.
  const profile = profiles.values().next().value
  const pages = {
    '/': (doc) =>
      doc.querySelector('h1') && doc.querySelector('a[href="/people"]'),
    '/people': (doc) => checkDirectory(doc, profiles),
    '/opportunities': (doc) => doc.querySelector('#express-interest'),
    '/opportunities/phd': (doc) => doc.querySelector('#how-to-apply'),
  }
  if (profile) {
    pages[`/people/${profile.slug}`] = (doc) =>
      doc.querySelector('h1')?.textContent === profile.name &&
      Array.prototype.some.call(
        doc.images,
        (img) => img.src === profile.image,
      ) &&
      (staging ||
        doc.querySelector('meta[property="og:image"]')?.content ===
          profile.image)
  }
  // Browsers may still have the former host's permanent redirects to /path/.
  for (const [path, check] of Object.entries(pages)) {
    if (path !== '/') pages[`${path}/`] = check
  }
  // A name may match several profiles, including accent variants.
  if (!staging && profile) {
    const query = new URLSearchParams({ q: profile.name })
    const needle = normalizePeopleText(profile.name)
    const matches = new Map()
    for (const [path, person] of profiles) {
      if (normalizePeopleText(person.name).includes(needle))
        matches.set(path, person)
    }
    for (const path of ['/people', '/people/']) {
      pages[`${path}?${query}`] = (doc) => checkDirectory(doc, matches)
    }
  }
  return pages
}

/** Reads a public route and enforces the expected crawler response headers. */
async function readPage(origin, path, staging, html) {
  const response = await request(new URL(path, origin))
  if (response.status !== 200)
    throw new Error(`HTTP ${response.status} on ${path}`)
  const robots = response.headers.get('x-robots-tag') ?? ''
  if (staging && html && !/\bnoindex\b/i.test(robots)) {
    throw new Error(`Missing noindex on ${path}`)
  }
  if (!staging && /\b(noindex|none)\b/i.test(robots)) {
    throw new Error(`Unexpected noindex on ${path}`)
  }
  return response.text()
}

/** Checks the sitemap against the required canonical locations. */
function checkSitemap(JSDOM, body, environment, profiles) {
  const xml = new JSDOM(body, { contentType: 'application/xml' }).window
    .document
  const expected = new Set()
  for (const path of ['/', '/people', '/opportunities', '/opportunities/phd']) {
    expected.add(publicSiteUrl + path)
  }
  for (const path of profiles.keys()) expected.add(publicSiteUrl + path)

  // Deletion detects withdrawn profiles and duplicate entries in one pass.
  const message = `Unexpected ${environment} content on /sitemap.xml`
  for (const location of xml.querySelectorAll('url > loc')) {
    if (!expected.delete(location.textContent)) throw new Error(message)
  }
  if (expected.size) throw new Error(message)
}

/** Requires the environment's crawl policy and production sitemap link. */
function checkRobots(body, staging) {
  if (staging && !/^User-agent:\s*\*\s+Disallow:\s*\/\s*$/im.test(body)) {
    throw new Error('Staging robots.txt must disallow all crawlers')
  }
  if (
    !staging &&
    (!/^User-agent:\s*\*\s+Allow:\s*\/\s*$/im.test(body) ||
      /^Disallow:/im.test(body) ||
      !body
        .trim()
        .split(/\r?\n/)
        .includes(`Sitemap: ${publicSiteUrl}/sitemap.xml`))
  )
    throw new Error(
      'Production robots.txt must allow crawling and advertise the sitemap',
    )
}

/** Checks each shared script once, even if every route loads the same one. */
async function checkScripts(origin, scripts) {
  // Vercel can inject the feedback loader into a shared client chunk.
  await Promise.all(
    Array.from(scripts, async (path) => {
      const response = await request(new URL(path, origin))
      if (response.status !== 200)
        throw new Error(`HTTP ${response.status} on ${path}`)
      checkNoToolbar(await response.text(), path)
    }),
  )
}

/** Picks a valid unpublished slug even when the usual probe is now published. */
function missingProfilePath(profiles) {
  let index = 0
  while (profiles.has(`/people/missing-profile-${index}`)) index++
  return `/people/missing-profile-${index}`
}

/** Checks public pages, discovery files and inaccessible source material. */
async function verifyWebsite(origin, environment, profiles) {
  const staging = environment === 'staging'
  const { JSDOM } = await import('jsdom')
  const pages = websitePages(staging, profiles)
  const scripts = new Set()
  for (const [path, check] of Object.entries(pages)) {
    const body = await readPage(origin, path, staging, true)
    checkNoToolbar(body, path)
    const doc = new JSDOM(body).window.document
    if (!staging) checkProductionMetadata(doc, path)
    if (!check(doc)) {
      throw new Error(`Unexpected ${environment} content on ${path}`)
    }
    for (const script of doc.querySelectorAll(
      'script[src^="/_next/static/"]',
    )) {
      scripts.add(script.getAttribute('src'))
    }
  }
  checkSitemap(
    JSDOM,
    await readPage(origin, '/sitemap.xml', staging),
    environment,
    profiles,
  )
  checkRobots(await readPage(origin, '/robots.txt', staging), staging)
  await checkScripts(origin, scripts)
  await checkMissingPaths(origin, [
    missingProfilePath(profiles),
    '/our_people.json',
    '/mocks/people.json',
    '/incoming',
  ])
}

if (import.meta.main) {
  const [mode, origin, apiBase] = process.argv.slice(2)
  if (mode === 'preview' && origin) {
    await verifyProtectedPreview(origin)
    console.log('Preview protection confirmed')
  } else if (mode === 'staging' && origin) {
    await verifyStaging(origin, apiBase)
    console.log('Public staging verified')
  } else if (mode === 'production' && origin) {
    await verifyProduction(origin, apiBase)
    console.log('Public production verified')
  } else if (mode === 'mock' && origin) {
    const count = await verifyHostedMock(origin)
    console.log(`Verified ${count} profiles and portraits`)
  } else {
    throw new Error(
      'Usage: node scripts/verify-deployment.mjs <preview|mock> <url> or <staging|production> <url> [api-base-url]',
    )
  }
}
