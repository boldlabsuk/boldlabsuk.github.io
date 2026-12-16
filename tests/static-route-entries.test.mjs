import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { generateStaticRouteEntries } from '../scripts/generate-static-routes.mjs'

const staticRouteSourcePeople = [
  {
    source: 'main',
    name: 'Ada Lovelace',
    role: 'PhD student',
    profilePicture: 'ada.jpg',
    listOnBoldWebsite: '',
  },
  {
    source: 'main',
    name: 'Jakob Foerster',
    role: 'Faculty',
    profilePicture: 'jakob.jpg',
    listOnBoldWebsite: '',
  },
  {
    source: 'main',
    name: 'Hidden Person',
    role: 'PhD student',
    profilePicture: 'hidden.jpg',
    listOnBoldWebsite: 'No',
  },
  {
    source: 'slack',
    name: 'Slack Only',
    role: 'Visitor',
    profilePicture: 'slack.jpg',
    listOnBoldWebsite: '',
  },
]

/** Reproduce the HTML and hashed filenames Vite hands to the route generator. */
async function createBuild(indexHtml) {
  const distDir = await mkdtemp(join(tmpdir(), 'bold-static-routes-'))
  await writeFile(join(distDir, 'index.html'), indexHtml)

  // The page should use these exact files even when a new build changes the hashes.
  await mkdir(join(distDir, '.vite'))
  await writeFile(
    join(distDir, '.vite/manifest.json'),
    JSON.stringify({
      'src/features/opportunities/PhdPage.tsx': {
        file: 'assets/PhdPage-entry.js',
        css: ['assets/PhdPage-style.css'],
      },
    }),
  )
  return distDir
}

test('static route generation creates deployable SPA entry files', async () => {
  const indexHtml =
    '<!doctype html><html><head></head><body><div id="root"></div></body></html>'
  const distDir = await createBuild(indexHtml)

  const { routes } = await generateStaticRouteEntries({
    distDir,
    sourcePeople: staticRouteSourcePeople,
  })

  assert.deepEqual(routes, [
    '/people',
    '/opportunities',
    '/opportunities/phd',
    '/people/ada-lovelace',
    '/people/jakob-foerster',
  ])
  assert.equal(await readFile(join(distDir, '404.html'), 'utf8'), indexHtml)
  const peopleIndexHtml = await readFile(
    join(distDir, 'people/index.html'),
    'utf8',
  )

  assert.match(
    peopleIndexHtml,
    /<link\s+rel="preload"\s+as="image"\s+href="\/profile-assets\/ada-lovelace\.webp"\s+type="image\/webp"\s+fetchpriority="low"\s*\/>/,
  )
  assert.match(
    peopleIndexHtml,
    /<link\s+rel="preload"\s+as="image"\s+href="\/profile-assets\/jakob-foerster-new\.png"\s+type="image\/png"\s+fetchpriority="low"\s*\/>/,
  )
  assert.doesNotMatch(peopleIndexHtml, /hidden-person/)
  assert.doesNotMatch(peopleIndexHtml, /fetchpriority="high"/)
  assert.equal(peopleIndexHtml.match(/\/profile-assets\//g)?.length, 2)

  // These pages should load directly without the directory's portrait preloads.
  for (const route of ['opportunities', 'people/ada-lovelace']) {
    assert.equal(
      await readFile(join(distDir, route, 'index.html'), 'utf8'),
      indexHtml,
    )
  }

  for (const missing of [
    'opportunities/phd-students',
    'people/hidden-person',
  ]) {
    await assert.rejects(stat(join(distDir, missing, 'index.html')), /ENOENT/)
  }
})

test('Only the PhD page starts loading the advert files from its HTML', async () => {
  // Start both downloads before the site script can request the advert.
  const distDir = await createBuild(await readFile('index.html', 'utf8'))
  await generateStaticRouteEntries({ distDir, sourcePeople: [] })
  const advert = await readFile(
    join(distDir, 'opportunities/phd/index.html'),
    'utf8',
  )
  assert.match(
    advert,
    /rel="modulepreload"[^>]+href="\/assets\/PhdPage-entry.js"/,
  )
  assert.match(
    advert,
    /rel="stylesheet"[^>]+href="\/assets\/PhdPage-style.css"/,
  )
  for (const route of ['', 'opportunities', 'people']) {
    assert.doesNotMatch(
      await readFile(join(distDir, route, 'index.html'), 'utf8'),
      /PhdPage/,
    )
  }
})

test('Shared Opportunities links describe their destination without JavaScript', async () => {
  // The static host must send meaningful titles even to a link preview client.
  const distDir = await createBuild(await readFile('index.html', 'utf8'))
  await generateStaticRouteEntries({ distDir, sourcePeople: [] })
  const advert = await readFile(
    join(distDir, 'opportunities/phd/index.html'),
    'utf8',
  )
  const index = await readFile(
    join(distDir, 'opportunities/index.html'),
    'utf8',
  )
  // Neither page uses the homepage illustration. Keep just the header logo preload.
  for (const html of [index, advert]) {
    assert.doesNotMatch(html, /butterfly_swam/)
    assert.match(html, /bold_full_vector_logo/)
  }
  assert.match(advert, /<title>BOLD PhD studentships \| BOLD Lab<\/title>/)
  assert.match(
    advert,
    /property="og:title" content="BOLD PhD studentships \| BOLD Lab"/,
  )
  assert.match(advert, /property="og:description"\s+content="[^"]*October 2027/)
  assert.match(index, /<title>Opportunities \| BOLD Lab<\/title>/)
  assert.match(
    index,
    /name="description"\s+content="[^"]*express your interest/i,
  )
})
