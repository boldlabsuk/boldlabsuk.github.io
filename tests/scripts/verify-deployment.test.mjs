import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:http'
import test from 'node:test'
import { promisify } from 'node:util'
import snapshot from '../../mocks/people.json' with { type: 'json' }
import { startPeopleStub } from '../../mocks/people-api.mjs'
import {
  verifyHostedMock,
  verifyProduction,
  verifyProtectedPreview,
  verifyStaging,
} from '../../scripts/verify-deployment.mjs'

test('A hosted mock must match the published directory and serve its portrait data', async (t) => {
  const api = await startPeopleStub()
  t.after(api.close)
  assert.equal(await verifyHostedMock(api.baseUrl), 130)
})

/** Runs an anonymous local HTTP endpoint for one test's lifetime. */
async function hostedSite(t, handler) {
  const server = createServer(handler)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  return `http://127.0.0.1:${server.address().port}`
}

/** Serves the published mock with one changed response. */
async function changedMock(t, path, content, type) {
  const api = await startPeopleStub()
  t.after(api.close)
  return hostedSite(t, async (req, res) => {
    if (req.url === path) {
      res.setHeader('Content-Type', type)
      return res.end(content)
    }
    const response = await fetch(api.baseUrl + req.url)
    res.writeHead(response.status, {
      'Content-Type': response.headers.get('content-type') ?? 'text/plain',
    })
    res.end(Buffer.from(await response.arrayBuffer()))
  })
}

test('Mock publication rejects changes even when the contract trims them', async (t) => {
  const changed = structuredClone(snapshot)
  changed[0].name += ' '
  const origin = await changedMock(
    t,
    '/api/public/v1/people',
    JSON.stringify(changed),
    'application/json',
  )
  await assert.rejects(verifyHostedMock(origin), /approved fixture/)
})

test('Mock publication rejects changed portrait bytes even with an image header', async (t) => {
  const origin = await hostedSite(t, (req, res) => {
    if (req.url === '/api/public/v1/people') {
      return res
        .writeHead(200, { 'Content-Type': 'application/json' })
        .end(JSON.stringify(snapshot))
    }
    res.writeHead(200, { 'Content-Type': 'image/webp' }).end('edited')
  })
  await assert.rejects(verifyHostedMock(origin), /changed portrait/)
})

test('A working API with an exposed source file fails verification', async (t) => {
  const origin = await changedMock(
    t,
    '/our_people.json',
    '[]',
    'application/json',
  )
  await assert.rejects(verifyHostedMock(origin), /unexpected public path/i)
})

test('The preview check fails for anonymously accessible website content', async (t) => {
  const origin = await hostedSite(t, (_, res) => res.end('Welcome'))
  await assert.rejects(verifyProtectedPreview(origin), /protection/)
})

test('A protected homepage cannot hide an unprotected People directory', async (t) => {
  const origin = await hostedSite(t, (req, res) =>
    res.writeHead(req.url === '/people' ? 200 : 401).end(),
  )
  await assert.rejects(verifyProtectedPreview(origin), /protection/)
})

test('The preview command confirms protected routes without sending credentials', async (t) => {
  const origin = await hostedSite(t, (req, res) =>
    res.writeHead(req.headers.authorization ? 200 : 401).end(),
  )
  const { stdout } = await promisify(execFile)(process.execPath, [
    'scripts/verify-deployment.mjs',
    'preview',
    origin,
  ])
  assert.match(stdout, /Preview protection confirmed/)
})

test('The mock deployment command reports how many portraits it verified', async (t) => {
  const api = await startPeopleStub()
  t.after(api.close)
  const { stdout } = await promisify(execFile)(process.execPath, [
    'scripts/verify-deployment.mjs',
    'mock',
    api.baseUrl,
  ])
  assert.match(stdout, /130 profiles and portraits/)
})

test('A protected preview may redirect to Vercel sign-in for the exact requested route', async (t) => {
  const origin = await hostedSite(t, (req, res) => {
    const signIn = new URL('https://vercel.com/sso-api')
    signIn.searchParams.set('url', origin + req.url)
    signIn.searchParams.set('nonce', 'verification')
    res.writeHead(302, { location: signIn.href }).end()
  })
  await verifyProtectedPreview(origin)
})

const productionApi = 'https://production-mock.example.org'
const stagingApi = 'https://staging.example.org'
process.env.BOLD_OS_STAGING_API_BASE_URL = stagingApi
process.env.BOLD_OS_PRODUCTION_API_BASE_URL = productionApi
const researcher = {
  name: 'Réne Example',
  slug: 'rene-example',
  image: '/profile-assets/rene.webp',
  role: 'Postdoctoral researcher',
  section: 'Postdoc',
  bio: '',
  researchAreas: [],
}

test('An empty publication remains verifiable after the last profile is withdrawn', async (t) => {
  const { origin } = await publicSite(t, { roster: [] })
  await verifyProduction(origin)
})

test('An empty directory must show its public empty state', async (t) => {
  const { origin } = await publicSite(t, {
    roster: [],
    apiBase: stagingApi,
    overrides: { '/people': '<h1>Sign in</h1>' },
  })
  await assert.rejects(verifyStaging(origin), /directory|content on \/people/)
})

test('The website must return HTTP 404 for unpublished profile URLs', async (t) => {
  const { origin } = await publicSite(t, { missingProfileStatus: 200 })
  await assert.rejects(verifyProduction(origin), /\/people\//)
})

test('A sitemap must drop withdrawn profiles when the directory changes', async (t) => {
  const { origin } = await publicSite(t, {
    roster: [],
    overrides: {
      '/sitemap.xml': peopleRoutes([researcher], productionApi)['/sitemap.xml'],
    },
  })
  await assert.rejects(verifyProduction(origin), /sitemap\.xml/)
})

test('The deployment check rejects a misleading JSON content type', async (t) => {
  const { origin } = await stagingSite(t, {
    '/api/public/v1/people': (res) =>
      res
        .writeHead(200, { 'Content-Type': 'application/jsonp' })
        .end(JSON.stringify([researcher])),
  })
  await assert.rejects(verifyStaging(origin), /JSON People response/)
})

test('Invalid JSON stays out of deployment error messages', async (t) => {
  const { origin } = await stagingSite(t, {
    '/api/public/v1/people': (res) =>
      res
        .writeHead(200, { 'Content-Type': 'application/json' })
        .end('unpublished text'),
  })
  await assert.rejects(verifyStaging(origin), (error) => {
    assert.doesNotMatch(error.message, /unpublished text/)
    assert.match(error.message, /People response/)
    return true
  })
})

test('Website verification rejects unsafe fields, assets and non-unique slugs', async (t) => {
  for (const published of [
    [{ ...researcher, privateEmail: 'hidden@example.org' }],
    [{ ...researcher, image: 'http://cdn.example.org/photo.png' }],
    [{ ...researcher, slug: 'invalid/path' }],
    [researcher, researcher],
  ]) {
    const { origin } = await publicSite(t, { published })
    await assert.rejects(
      verifyProduction(origin),
      /Invalid public People response/,
    )
  }
})

test('One API read covers all listings while profile sampling stays bounded', async (t) => {
  const roster = Array.from({ length: 24 }, (_, i) => ({
    ...researcher,
    slug: `missing-profile-${i}`,
    name: `Researcher ${i}`,
  }))
  let requests = 0
  const { origin, seen } = await publicSite(t, {
    roster,
    apiBase: stagingApi,
    overrides: {
      '/api/public/v1/people': (res) => {
        requests++
        res
          .writeHead(200, { 'Content-Type': 'application/json' })
          .end(JSON.stringify(roster))
      },
    },
  })
  await verifyStaging(origin)
  assert.equal(requests, 1)
  const visits = [...seen].filter((path) => /^\/people\/[\w-]+\/?$/.test(path))
  // Two URL forms for the sample and one missing-profile request.
  assert.equal(visits.length, 3)
})

test('Staging follows a changed roster served under a function prefix', async (t) => {
  const base = 'https://review.example.org/europe-west2/publicContent'
  const { origin, seen } = await publicSite(t, {
    staging: true,
    apiBase: base,
  })
  await verifyStaging(origin, `${base}/`)
  assert.ok(seen.has('/api/public/v1/people'))
  assert.ok(seen.has('/people/rene-example'))
})

test('Production follows the published name and absolute portrait in profiles and search', async (t) => {
  const base = 'https://live.example.org/publicContent'
  const edited = {
    ...researcher,
    name: 'Álex + Lane',
    image: 'https://images.example.org/photo.webp?version=2&size=large',
  }
  const match = peopleRoutes([edited], base)['/people']
  const { origin, seen } = await publicSite(t, {
    apiBase: base,
    roster: [edited],
    overrides: {
      '/people?q=%C3%81lex+%2B+Lane': match,
      '/people/?q=%C3%81lex+%2B+Lane': match,
    },
  })
  await verifyProduction(origin, base)
  assert.ok(seen.has('/api/public/v1/people'))
  assert.ok(seen.has('/people?q=%C3%81lex+%2B+Lane'))
})

test('A public name search may legitimately match multiple profiles', async (t) => {
  const matches = [
    researcher,
    { ...researcher, slug: 'rene-example-jr', name: 'Rene Example Jr.' },
  ]
  const results = peopleRoutes(matches, productionApi)['/people']
  const { origin } = await publicSite(t, {
    roster: [...matches, { ...researcher, slug: 'sam', name: 'Sam' }],
    overrides: {
      '/people?q=R%C3%A9ne+Example': results,
      '/people/?q=R%C3%A9ne+Example': results,
    },
  })
  await verifyProduction(origin)
})

/** Redirects the single expected public API to a local HTTP test server. */
function localTransport(localFetch, origin, base) {
  return (input, init) => {
    const url = new URL(input)
    if (url.href === `${base}/api/public/v1/people`)
      return localFetch(`${origin}/api/public/v1/people`, init)
    // Refuse calls to the website's own API route and all unconfigured hosts.
    if (url.origin !== origin || url.pathname === '/api/public/v1/people')
      throw new Error('Unexpected request destination')
    return localFetch(input, init)
  }
}

/** Runs the CLI with the same offline HTTP boundary as in-process checks. */
function runWebsite(mode, origin, base) {
  const preload = `globalThis.fetch = (${localTransport})(fetch, ${JSON.stringify(origin)}, ${JSON.stringify(base)})`
  return promisify(execFile)(process.execPath, [
    '--import',
    `data:text/javascript,${encodeURIComponent(preload)}`,
    'scripts/verify-deployment.mjs',
    mode,
    origin,
    base,
  ])
}

test('Staging rejects a redirect to sign-in instead of following it', async (t) => {
  const { origin } = await stagingSite(t, {
    '/': (res) => res.writeHead(302, { location: '/login' }).end(),
  })
  await assert.rejects(
    runWebsite('staging', origin, stagingApi),
    /HTTP 302 on \//,
  )
})

/** Creates one non-indexed website using the staging API. */
function stagingSite(t, overrides, roster) {
  return publicSite(t, {
    overrides,
    roster: roster ?? [researcher],
    published: [researcher],
    apiBase: stagingApi,
  })
}

/** Renders the directory, individual profiles and sitemap independently of the verifier. */
function peopleRoutes(roster, apiBase) {
  const paths = ['/', '/people', '/opportunities', '/opportunities/phd']
  const routes = {}
  let listings = ''
  for (const { slug, name, image } of roster) {
    const path = `/people/${slug}`
    paths.push(path)
    const portrait = image.startsWith('/')
      ? new URL(apiBase).origin + image
      : image
    const img = `<img src="${portrait}">`
    const listing = `<article class="person-listing"><a href="${path}">${name}</a>${img}</article>`
    listings += listing
    routes[path] =
      `<h1>${name}</h1>${img}<meta property="og:image" content="${portrait}">`
  }
  routes['/people'] =
    listings ||
    '<div id="people-results" role="status">No people match the selected filters.</div>'
  routes['/people?q=R%C3%A9ne+Example'] = listings
  routes['/people/?q=R%C3%A9ne+Example'] = listings
  routes['/sitemap.xml'] =
    `<urlset>${paths.map((path) => `<url><loc>https://bold-lab.ai${path}</loc></url>`).join('')}</urlset>`
  return routes
}

const localFetch = globalThis.fetch

/** Sends environment-specific crawler headers and production canonical links. */
function sendPublicPage(res, path, body, staging) {
  if (staging) res.setHeader('X-Robots-Tag', 'noindex')
  if (staging || path === '/robots.txt' || path === '/sitemap.xml')
    return res.end(body)
  const canonical =
    new URL(path, 'https://bold-lab.ai').pathname.replace(/\/$/, '') || '/'
  res.end(
    `<link rel="canonical" href="https://bold-lab.ai${canonical}">${body}`,
  )
}

/** Serves pages anonymously and records which public URLs the verifier visits. */
async function publicSite(
  t,
  {
    overrides = {},
    roster = [researcher],
    apiBase = productionApi,
    published = roster,
    staging = apiBase === stagingApi,
    missingProfileStatus = 404,
  } = {},
) {
  const routes = {
    '/': '<h1>Building the next AI paradigm.</h1><a href="/people">People</a>',
    ...peopleRoutes(roster, apiBase),
    '/api/public/v1/people': (res) =>
      res
        .writeHead(200, { 'Content-Type': 'application/json' })
        .end(JSON.stringify(published)),
    '/opportunities': '<section id="express-interest"></section>',
    '/opportunities/phd': '<section id="how-to-apply"></section>',
    '/robots.txt': staging
      ? 'User-agent: *\nDisallow: /\n'
      : 'User-agent: *\nAllow: /\n\nSitemap: https://bold-lab.ai/sitemap.xml\n',
    ...overrides,
  }
  const seen = new Set()
  const origin = await hostedSite(t, (req, res) => {
    seen.add(req.url)
    if (req.headers.authorization || req.headers.cookie)
      return res.writeHead(403).end()
    const body = routes[req.url] ?? routes[req.url.replace(/\/$/, '')]
    if (typeof body === 'function') return body(res)
    if (body === undefined) {
      return res
        .writeHead(req.url.startsWith('/people/') ? missingProfileStatus : 404)
        .end()
    }
    sendPublicPage(res, req.url, body, staging)
  })
  t.mock.method(
    globalThis,
    'fetch',
    localTransport(localFetch, origin, apiBase),
  )
  return { origin, seen }
}

test('Production verifies an independent API on public pages, legacy URLs and blocked paths', async (t) => {
  const { origin, seen } = await publicSite(t)
  const { stdout } = await runWebsite('production', origin, productionApi)
  assert.match(stdout, /Public production verified/)
  for (const path of [
    '/',
    '/people',
    '/people/',
    '/people/rene-example/',
    '/opportunities/',
    '/opportunities/phd/',
    '/robots.txt',
    '/sitemap.xml',
    '/our_people.json',
    '/incoming',
    '/mocks/people.json',
  ]) {
    assert.ok(seen.has(path), path)
  }
})

test('Production requires a staging API address to confirm isolation', async (t) => {
  const { origin } = await publicSite(t)
  delete process.env.BOLD_OS_STAGING_API_BASE_URL
  t.after(() => {
    process.env.BOLD_OS_STAGING_API_BASE_URL = stagingApi
  })
  await assert.rejects(verifyProduction(origin), /BOLD_OS_STAGING_API_BASE_URL/)
})

test('Production requires a separate HTTPS API and rejects staging portraits', async (t) => {
  const { origin } = await stagingSite(t)
  for (const base of [
    stagingApi,
    'https://STAGING.example.org:443/',
    'http://mock.example.org',
    'https://mock.example.org/path?key=value',
  ]) {
    await assert.rejects(
      verifyProduction(origin, base),
      /independent HTTPS|separate public APIs|hosted HTTPS|Invalid BOLD_OS_/,
    )
  }
  const { origin: prod } = await publicSite(t, {
    apiBase: 'https://other.example.org',
    overrides: { '/people': peopleRoutes([researcher], stagingApi)['/people'] },
  })
  await assert.rejects(
    verifyProduction(prod, 'https://other.example.org'),
    /portrait/,
  )
})

test('Production rejects noindex or a canonical URL outside the live website', async (t) => {
  const html =
    '<link rel="canonical" href="https://bold-lab.ai/"><h1>BOLD</h1><a href="/people">People</a>'
  for (const [homepage, error] of [
    [
      (res) => res.writeHead(200, { 'X-Robots-Tag': 'noindex' }).end(html),
      /noindex/,
    ],
    [`<meta name="robots" content="noindex, nofollow">${html}`, /noindex/],
    [
      (res) => res.end(html.replace('bold-lab.ai', 'staging.bold-lab.ai')),
      /canonical/,
    ],
  ]) {
    const { origin } = await publicSite(t, { overrides: { '/': homepage } })
    await assert.rejects(verifyProduction(origin, productionApi), error)
  }
})

test('Production requires open robots and a complete sitemap on the canonical host', async (t) => {
  const foreignSitemap =
    '<urlset><url><loc>https://other.example.org/people/rene-example</loc></url></urlset>'
  for (const overrides of [
    { '/robots.txt': 'User-agent: *\nDisallow: /\n' },
    {
      '/robots.txt':
        'User-agent: *\nAllow: /\nSitemap: https://other.example.org/sitemap.xml\n',
    },
    { '/sitemap.xml': foreignSitemap },
    {
      '/sitemap.xml': foreignSitemap.replaceAll(
        'other.example.org',
        'bold-lab.ai',
      ),
    },
  ]) {
    const { origin } = await publicSite(t, { overrides })
    await assert.rejects(
      verifyProduction(origin, productionApi),
      /robots\.txt|sitemap\.xml/,
    )
  }
})

test('Production profile link previews must use the production portrait', async (t) => {
  const { origin } = await publicSite(t, {
    overrides: {
      '/people/rene-example': `<h1>Réne Example</h1><img src="${productionApi}/profile-assets/rene.webp"><meta property="og:image" content="${stagingApi}/profile-assets/rene.webp">`,
    },
  })
  await assert.rejects(
    verifyProduction(origin, productionApi),
    /production content on \/people\/rene-example/,
  )
})

test('Production People search returns the named profile on both URL forms', async (t) => {
  for (const path of [
    '/people?q=R%C3%A9ne+Example',
    '/people/?q=R%C3%A9ne+Example',
  ]) {
    const { origin } = await publicSite(t, {
      overrides: { [path]: '<p>Empty</p>' },
    })
    await assert.rejects(verifyProduction(origin, productionApi), /directory/)
  }
})

test('Staging verifies public pages and blocked source paths anonymously', async (t) => {
  const { origin, seen } = await stagingSite(t)
  const { stdout } = await runWebsite('staging', origin, stagingApi)
  assert.match(stdout, /Public staging verified/)
  for (const path of [
    '/',
    '/people',
    '/people/',
    '/people/rene-example',
    '/people/rene-example/',
    '/opportunities',
    '/opportunities/',
    '/opportunities/phd',
    '/opportunities/phd/',
    '/sitemap.xml',
    '/robots.txt',
    '/our_people.json',
    '/mocks/people.json',
    '/incoming',
  ]) {
    assert.ok(seen.has(path), path)
  }
})

test('Staging rejects a redirect that reverses a cached Pages redirect', async (t) => {
  const { origin } = await stagingSite(t, {
    '/people/': (res) => res.writeHead(308, { location: '/people' }).end(),
  })
  await assert.rejects(
    verifyStaging(origin, stagingApi),
    /HTTP 308 on \/people\//,
  )
})

test('Staging rejects the Vercel Toolbar in HTML or a loaded Next.js script', async (t) => {
  const toolbar = 'https://vercel.live/_next-live/feedback/feedback.js'
  const chunk = '/_next/static/chunks/app.js'
  for (const src of [toolbar, chunk]) {
    const { origin } = await stagingSite(t, {
      '/': `<h1>BOLD</h1><a href="/people">People</a><script src="${src}"></script>`,
      [chunk]: `document.createElement("script").src = "${toolbar}"`,
    })
    await assert.rejects(verifyStaging(origin, stagingApi), /Vercel Toolbar/)
  }
})

test('Staging blocks indexing on every public HTML page', async (t) => {
  const { origin } = await stagingSite(t, {
    '/opportunities/phd': (res) =>
      res.end('<section id="how-to-apply"></section>'),
  })
  await assert.rejects(
    verifyStaging(origin, stagingApi),
    /noindex.*opportunities\/phd/,
  )
})

test('Staging must disallow crawlers across the whole site', async (t) => {
  const { origin } = await stagingSite(t, {
    '/robots.txt': 'User-agent: *\nDisallow: /people\n',
  })
  await assert.rejects(verifyStaging(origin, stagingApi), /robots.txt/)
})

test('Staging rejects a directory with an unapproved portrait address', async (t) => {
  const { origin } = await stagingSite(t, {}, [
    { ...researcher, image: '/unapproved.webp' },
  ])
  await assert.rejects(verifyStaging(origin, stagingApi), /directory/)
})

test('Staging checks the actual public page when a route returns a 200 login shell', async (t) => {
  for (const path of [
    '/',
    '/opportunities',
    '/opportunities/phd',
    '/people/rene-example',
    '/sitemap.xml',
  ]) {
    const { origin } = await stagingSite(t, { [path]: '<h1>Sign in</h1>' })
    await assert.rejects(
      verifyStaging(origin, stagingApi),
      /Unexpected staging content/,
      path,
    )
  }
})
