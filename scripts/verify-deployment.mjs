import { readFile } from 'node:fs/promises'
import { isDeepStrictEqual } from 'node:util'
import snapshot from '../mocks/people.json' with { type: 'json' }
import { publicSiteUrl } from '../src/shared/content/site.ts'
import {
  peoplePath,
  publicPeopleSchema,
} from '../src/shared/contracts/people.ts'

function request(origin, path) {
  return fetch(new URL(path, origin), {
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
  })
}

export async function verifyHostedMock(origin) {
  const response = await request(origin, peoplePath)
  if (
    response.status !== 200 ||
    !response.headers.get('content-type')?.startsWith('application/json')
  ) {
    throw new Error(
      `Expected a JSON People response, received HTTP ${response.status}`,
    )
  }
  const result = publicPeopleSchema.safeParse(await response.json())
  if (!result.success || !isDeepStrictEqual(result.data, snapshot)) {
    throw new Error('Hosted profiles differ from the approved fixture')
  }

  for (let i = 0; i < snapshot.length; i += 6) {
    await Promise.all(
      snapshot.slice(i, i + 6).map(async ({ image }) => {
        const portrait = await request(origin, image)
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
  for (const path of [
    '/',
    '/profile-assets',
    '/our_people.json',
    '/incoming',
    '/mocks/people.json',
  ]) {
    const result = await request(origin, path)
    await result.body?.cancel()
    if (result.status !== 404) throw new Error(`Unexpected public path ${path}`)
  }
  return snapshot.length
}

export async function verifyProtectedPreview(origin) {
  for (const path of [
    '/',
    '/people',
    '/people/joao-henriques',
    '/opportunities',
    '/opportunities/phd',
    '/sitemap.xml',
  ]) {
    const response = await request(origin, path)
    await response.body?.cancel()
    if (response.status === 401 || response.status === 403) continue
    const login = URL.parse(response.headers.get('location') ?? '')
    if (
      response.status !== 302 ||
      login?.origin !== 'https://vercel.com' ||
      login.pathname !== '/sso-api' ||
      !login.searchParams.get('nonce') ||
      login.searchParams.get('url') !== new URL(path, origin).href
    ) {
      throw new Error(`Preview protection was not confirmed on ${path}`)
    }
  }
}

const stagingMock = 'https://bold-content-mock.vercel.app'

function checkDirectory(document, mockOrigin, people) {
  const expected = new Map(
    people.map((person) => [`/people/${person.slug}`, person]),
  )
  for (const card of document.querySelectorAll('.person-listing')) {
    const link = card.querySelector('a[href^="/people/"]')
    const path = link?.getAttribute('href')
    const person = expected.get(path)
    if (
      !person ||
      person.name !== link.textContent ||
      card.querySelector('img')?.src !== mockOrigin + person.image
    ) {
      throw new Error('Unexpected directory listing or portrait')
    }
    expected.delete(path)
  }
  if (expected.size) throw new Error('Incomplete People directory')
  return true
}

function checkNoToolbar(body, path) {
  if (body.includes('vercel.live/_next-live/feedback/')) {
    throw new Error(`Vercel Toolbar detected in ${path}`)
  }
}

function checkProductionMetadata(doc, path) {
  const robots = doc.querySelectorAll(
    'meta[name="robots" i], meta[name="googlebot" i]',
  )
  if (
    Array.from(robots).some((tag) => /\b(noindex|none)\b/i.test(tag.content))
  ) {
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

export async function verifyStaging(origin) {
  await verifyWebsite(origin, 'staging', stagingMock)
}

export async function verifyProduction(origin, mockOrigin) {
  const mock = URL.parse(mockOrigin)
  if (
    mock?.protocol !== 'https:' ||
    mock.href !== `${mock.origin}/` ||
    mock.hostname.endsWith('.') ||
    mock.hostname === new URL(stagingMock).hostname ||
    mock.hostname === new URL(origin).hostname
  )
    throw new Error('Production requires an independent HTTPS mock origin')
  await verifyWebsite(origin, 'production', mock.origin)
}

async function verifyWebsite(origin, environment, mockOrigin) {
  const staging = environment === 'staging'
  const { JSDOM } = await import('jsdom')
  const profile = snapshot.find((p) => p.slug === 'joao-henriques')
  const portrait = mockOrigin + profile.image
  const pages = {
    '/': (doc) =>
      doc.querySelector('h1') && doc.querySelector('a[href="/people"]'),
    '/people': (doc) => checkDirectory(doc, mockOrigin, snapshot),
    [`/people/${profile.slug}`]: (doc) =>
      doc.querySelector('h1')?.textContent === profile.name &&
      doc.querySelector(`img[src="${portrait}"]`) &&
      (staging ||
        doc.querySelector('meta[property="og:image"]')?.content === portrait),
    '/opportunities': (doc) => doc.querySelector('#express-interest'),
    '/opportunities/phd': (doc) => doc.querySelector('#how-to-apply'),
  }
  // Browsers may still have the former host's permanent redirects to /path/.
  for (const [path, check] of Object.entries(pages)) {
    if (path !== '/') pages[`${path}/`] = check
  }
  if (!staging) {
    for (const path of ['/people?q=Joao', '/people/?q=Joao']) {
      pages[path] = (doc) => checkDirectory(doc, mockOrigin, [profile])
    }
  }
  const scripts = new Set()
  for (const path of [...Object.keys(pages), '/sitemap.xml', '/robots.txt']) {
    const response = await request(origin, path)
    if (response.status !== 200)
      throw new Error(`HTTP ${response.status} on ${path}`)
    const robots = response.headers.get('x-robots-tag') ?? ''
    if (staging && pages[path] && !/\bnoindex\b/i.test(robots)) {
      throw new Error(`Missing noindex on ${path}`)
    }
    if (!staging && /\b(noindex|none)\b/i.test(robots)) {
      throw new Error(`Unexpected noindex on ${path}`)
    }
    const body = await response.text()
    if (pages[path]) {
      checkNoToolbar(body, path)
      const doc = new JSDOM(body).window.document
      if (!staging) checkProductionMetadata(doc, path)
      if (!pages[path](doc)) {
        throw new Error(`Unexpected ${environment} content on ${path}`)
      }
      for (const script of doc.querySelectorAll(
        'script[src^="/_next/static/"]',
      )) {
        scripts.add(script.getAttribute('src'))
      }
    }
    if (path === '/sitemap.xml') {
      const xml = new JSDOM(body, { contentType: 'application/xml' }).window
        .document
      const locations = new Set(
        Array.from(xml.querySelectorAll('url > loc'), (loc) => loc.textContent),
      )
      const paths = snapshot.map((p) => `/people/${p.slug}`)
      if (!staging)
        paths.push('/', '/people', '/opportunities', '/opportunities/phd')
      if (!paths.every((route) => locations.has(publicSiteUrl + route))) {
        throw new Error(`Unexpected ${environment} content on ${path}`)
      }
    }
    if (path === '/robots.txt') {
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
  }
  // Vercel can inject the feedback loader into a shared client chunk.
  await Promise.all(
    Array.from(scripts, async (path) => {
      const response = await request(origin, path)
      if (response.status !== 200)
        throw new Error(`HTTP ${response.status} on ${path}`)
      checkNoToolbar(await response.text(), path)
    }),
  )
  for (const path of ['/our_people.json', '/mocks/people.json', '/incoming']) {
    const response = await request(origin, path)
    await response.body?.cancel()
    if (response.status !== 404)
      throw new Error(`Unexpected public path ${path}`)
  }
}

if (import.meta.main) {
  const [mode, origin, mockOrigin] = process.argv.slice(2)
  if (mode === 'preview' && origin) {
    await verifyProtectedPreview(origin)
    console.log('Preview protection confirmed')
  } else if (mode === 'staging' && origin) {
    await verifyStaging(origin)
    console.log('Public staging verified')
  } else if (mode === 'production' && origin && mockOrigin) {
    await verifyProduction(origin, mockOrigin)
    console.log('Public production verified')
  } else if (mode === 'mock' && origin) {
    const count = await verifyHostedMock(origin)
    console.log(`Verified ${count} profiles and portraits`)
  } else {
    throw new Error(
      'Usage: node scripts/verify-deployment.mjs <preview|staging|mock> <url> or production <url> <mock-origin>',
    )
  }
}
