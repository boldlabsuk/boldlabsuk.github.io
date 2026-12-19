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

async function hostedSite(t, handler) {
  const server = createServer(handler)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  return `http://127.0.0.1:${server.address().port}`
}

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

test('A working API with an exposed source file fails verification', async (t) => {
  const api = await startPeopleStub()
  t.after(api.close)
  const origin = await hostedSite(t, async (req, res) => {
    if (req.url === '/our_people.json') return res.end('unexpected source file')
    const response = await fetch(api.baseUrl + req.url)
    res.writeHead(response.status, {
      'Content-Type': response.headers.get('content-type') ?? 'text/plain',
    })
    res.end(Buffer.from(await response.arrayBuffer()))
  })
  await assert.rejects(verifyHostedMock(origin), /unexpected public path/i)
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

const runStaging = (origin) =>
  promisify(execFile)(process.execPath, [
    'scripts/verify-deployment.mjs',
    'staging',
    origin,
  ])

test('Staging rejects a redirect to sign-in instead of following it', async (t) => {
  const origin = await hostedSite(t, (_, res) =>
    res.writeHead(302, { location: '/login' }).end(),
  )
  await assert.rejects(runStaging(origin), /HTTP 302 on \//)
})

const productionMock = 'https://production-mock.example.org'
const stagingMock = 'https://bold-content-mock.vercel.app'

function stagingSite(t, overrides, roster) {
  return publicSite(t, { overrides, roster, mock: stagingMock })
}

function publicSite(
  t,
  { overrides = {}, roster = snapshot, mock = productionMock } = {},
) {
  const staging = mock === stagingMock
  const img = (person) => `<img src="${mock}${person.image}">`
  const portrait = `${mock}/profile-assets/joao-henriques.webp`
  const listing = (p) =>
    `<article class="person-listing"><a href="/people/${p.slug}">${p.name}</a>${img(p)}</article>`
  const search = roster
    .filter((p) => p.slug === 'joao-henriques')
    .map(listing)
    .join('')
  const paths = [
    '/',
    '/people',
    '/opportunities',
    '/opportunities/phd',
    ...snapshot.map((p) => `/people/${p.slug}`),
  ]
  const routes = {
    '/': '<h1>Building the next AI paradigm.</h1><a href="/people">People</a>',
    '/people': roster.map(listing).join(''),
    '/people?q=Joao': search,
    '/people/?q=Joao': search,
    '/people/joao-henriques': `<h1>João Henriques</h1><img src="${portrait}"><meta property="og:image" content="${portrait}">`,
    '/opportunities': '<section id="express-interest"></section>',
    '/opportunities/phd': '<section id="how-to-apply"></section>',
    '/robots.txt': staging
      ? 'User-agent: *\nDisallow: /\n'
      : 'User-agent: *\nAllow: /\n\nSitemap: https://bold-lab.ai/sitemap.xml\n',
    '/sitemap.xml': `<urlset>${paths.map((path) => `<url><loc>https://bold-lab.ai${path}</loc></url>`).join('')}</urlset>`,
    ...overrides,
  }
  const seen = new Set()
  const origin = hostedSite(t, (req, res) => {
    seen.add(req.url)
    if (req.headers.authorization || req.headers.cookie)
      return res.writeHead(403).end()
    const body = routes[req.url] ?? routes[req.url.replace(/\/$/, '')]
    if (typeof body === 'function') return body(res)
    if (body === undefined) return res.writeHead(404).end()
    if (staging) res.setHeader('X-Robots-Tag', 'noindex')
    const canonical =
      new URL(req.url, 'https://bold-lab.ai').pathname.replace(/\/$/, '') || '/'
    if (staging || req.url === '/robots.txt' || req.url === '/sitemap.xml')
      return res.end(body)
    res.end(
      `<link rel="canonical" href="https://bold-lab.ai${canonical}">${body}`,
    )
  })
  return { origin, seen }
}

test('Production verifies an independent mock on public pages, legacy URLs and blocked paths', async (t) => {
  const { origin, seen } = publicSite(t)
  const { stdout } = await promisify(execFile)(process.execPath, [
    'scripts/verify-deployment.mjs',
    'production',
    await origin,
    productionMock,
  ])
  assert.match(stdout, /Public production verified/)
  for (const path of [
    '/',
    '/people',
    '/people/',
    '/people/joao-henriques/',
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

test('Production requires a separate HTTPS mock and rejects staging portraits', async (t) => {
  const { origin } = stagingSite(t)
  for (const base of [
    stagingMock,
    'https://BOLD-content-mock.vercel.app:443/',
    'http://mock.example.org',
    'https://mock.example.org/path',
  ]) {
    await assert.rejects(
      verifyProduction(await origin, base),
      /independent HTTPS/,
    )
  }
  const { origin: prod } = publicSite(t)
  await assert.rejects(
    verifyProduction(await prod, 'https://other.example.org'),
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
    const { origin } = publicSite(t, { overrides: { '/': homepage } })
    await assert.rejects(verifyProduction(await origin, productionMock), error)
  }
})

test('Production requires open robots and a complete sitemap on the canonical host', async (t) => {
  const foreignSitemap = `<urlset>${snapshot.map((p) => `<url><loc>https://other.example.org/people/${p.slug}</loc></url>`).join('')}</urlset>`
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
    const { origin } = publicSite(t, { overrides })
    await assert.rejects(
      verifyProduction(await origin, productionMock),
      /robots\.txt|sitemap\.xml/,
    )
  }
})

test('Production profile link previews must use the production portrait', async (t) => {
  const { origin } = publicSite(t, {
    overrides: {
      '/people/joao-henriques': `<h1>João Henriques</h1><img src="${productionMock}/profile-assets/joao-henriques.webp"><meta property="og:image" content="${stagingMock}/profile-assets/joao-henriques.webp">`,
    },
  })
  await assert.rejects(
    verifyProduction(await origin, productionMock),
    /production content on \/people\/joao-henriques/,
  )
})

test('Production People search returns the named profile on both URL forms', async (t) => {
  for (const path of ['/people?q=Joao', '/people/?q=Joao']) {
    const { origin } = publicSite(t, { overrides: { [path]: '<p>Empty</p>' } })
    await assert.rejects(
      verifyProduction(await origin, productionMock),
      /directory/,
    )
  }
})

test('Staging verifies public pages and blocked source paths anonymously', async (t) => {
  const { origin, seen } = stagingSite(t)
  const { stdout } = await runStaging(await origin)
  assert.match(stdout, /Public staging verified/)
  for (const path of [
    '/',
    '/people',
    '/people/',
    '/people/joao-henriques',
    '/people/joao-henriques/',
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
  const { origin } = stagingSite(t, {
    '/people/': (res) => res.writeHead(308, { location: '/people' }).end(),
  })
  await assert.rejects(verifyStaging(await origin), /HTTP 308 on \/people\//)
})

test('Staging rejects the Vercel Toolbar in HTML or a loaded Next.js script', async (t) => {
  const toolbar = 'https://vercel.live/_next-live/feedback/feedback.js'
  const chunk = '/_next/static/chunks/app.js'
  for (const src of [toolbar, chunk]) {
    const { origin } = stagingSite(t, {
      '/': `<h1>BOLD</h1><a href="/people">People</a><script src="${src}"></script>`,
      [chunk]: `document.createElement("script").src = "${toolbar}"`,
    })
    await assert.rejects(verifyStaging(await origin), /Vercel Toolbar/)
  }
})

test('Staging blocks indexing on every public HTML page', async (t) => {
  const { origin } = stagingSite(t, {
    '/opportunities/phd': (res) =>
      res.end('<section id="how-to-apply"></section>'),
  })
  await assert.rejects(
    verifyStaging(await origin),
    /noindex.*opportunities\/phd/,
  )
})

test('Staging must disallow crawlers across the whole site', async (t) => {
  const { origin } = stagingSite(t, {
    '/robots.txt': 'User-agent: *\nDisallow: /people\n',
  })
  await assert.rejects(verifyStaging(await origin), /robots.txt/)
})

test('Staging rejects a directory with an unapproved portrait address', async (t) => {
  const { origin } = stagingSite(t, {}, [
    { ...snapshot[0], image: '/unapproved.webp' },
    ...snapshot.slice(1),
  ])
  await assert.rejects(verifyStaging(await origin), /directory/)
})

test('Staging checks the actual public page when a route returns a 200 login shell', async (t) => {
  for (const path of [
    '/',
    '/opportunities',
    '/opportunities/phd',
    '/people/joao-henriques',
    '/sitemap.xml',
  ]) {
    const { origin } = stagingSite(t, { [path]: '<h1>Sign in</h1>' })
    await assert.rejects(
      verifyStaging(await origin),
      /Unexpected staging content/,
      path,
    )
  }
})
