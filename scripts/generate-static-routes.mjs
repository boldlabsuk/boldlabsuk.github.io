import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import {
  opportunitiesMeta,
  phdAdvertMeta,
  phdAdvertPath,
} from '../src/content/opportunities.ts'

export const staticAppRoutes = ['/people', '/opportunities', phdAdvertPath]

const defaultPeopleSourcePath = new URL('../our_people.json', import.meta.url)
const profileAssetOverrides = {
  'ani-calinescu': '/profile-assets/ani-calinescu-new.jpg',
  'antoine-cully': '/profile-assets/Antoine-Cully-new.png',
  'jakob-foerster': '/profile-assets/jakob-foerster-new.png',
  'ravi-hammond': '/profile-assets/ravi-hammond.png',
  'shimon-whiteson': '/profile-assets/shimon-whiteson-new.jpg',
}

/** Return public profile addresses from the Website Roster. */
export function getWebsiteRosterRoutes(sourcePeople) {
  // Keep direct profiles available for alumni who have left the directory.
  return sourcePeople
    .filter(isWebsiteRosterSourcePerson)
    .map((person) => `/people/${slugify(person.name)}`)
}

/** Write an entry document for each public route on the static host. */
export async function generateStaticRouteEntries({
  distDir = 'dist',
  sourcePeople,
  sourcePeoplePath = defaultPeopleSourcePath,
  routes,
} = {}) {
  // Read the built document and roster once for the entire set of routes.
  const indexPath = join(distDir, 'index.html')
  const resolvedSourcePeople =
    sourcePeople ?? JSON.parse(await readFile(sourcePeoplePath, 'utf8'))
  const allRoutes = routes ?? [
    ...staticAppRoutes,
    ...getWebsiteRosterRoutes(resolvedSourcePeople),
  ]
  const indexHtml = await readFile(indexPath, 'utf8')
  const manifest = JSON.parse(
    await readFile(join(distDir, '.vite/manifest.json'), 'utf8'),
  )
  const advert = manifest['src/features/opportunities/PhdPage.tsx']
  const peopleRouteProfileImageHrefs =
    getPeopleRouteProfileImageHrefs(resolvedSourcePeople)

  await copyFile(indexPath, join(distDir, '404.html'))

  for (const route of allRoutes) {
    const targetDir = join(distDir, route.replace(/^\/+|\/+$/g, ''))
    await mkdir(targetDir, { recursive: true })
    await writeFile(
      join(targetDir, 'index.html'),
      getStaticRouteHtml({
        advert,
        indexHtml,
        peopleRouteProfileImageHrefs,
        route,
      }),
    )
  }

  return { fallbackPath: join(distDir, '404.html'), routes: allRoutes }
}

/** Prepare the metadata and downloads for a direct visit to each page. */
function getStaticRouteHtml({
  advert,
  indexHtml,
  peopleRouteProfileImageHrefs,
  route,
}) {
  const path = route.replace(/\/+$/g, '')
  if (path === '/opportunities' || path === phdAdvertPath) {
    // Share the same titles and descriptions with visitors who don't run React.
    const meta = path === phdAdvertPath ? phdAdvertMeta : opportunitiesMeta
    // Only the homepage needs to download the large hero illustration.
    const html = indexHtml
      .replace(/<link[^>]*href="\/butterfly_swam\.png"[^>]*>/, '')
      .replace(/<title>[^<]*<\/title>/, `<title>${meta.title}</title>`)
      .replace(/(property="og:title"\s+content=")[^"]*/, `$1${meta.title}`)
      .replace(
        /((?:name="description"|property="og:description")\s+content=")[^"]*/g,
        `$1${meta.description}`,
      )
    if (path !== phdAdvertPath) return html

    // Fetch the advert in parallel with the site script on this page alone.
    return injectHeadLinks(html, [
      `<link rel="modulepreload" crossorigin href="/${advert.file}" />`,
      ...advert.css.map(
        (file) => `<link rel="stylesheet" crossorigin href="/${file}" />`,
      ),
    ])
  }

  if (path !== '/people') {
    return indexHtml
  }

  return injectHeadLinks(
    indexHtml,
    peopleRouteProfileImageHrefs.map(createImagePreloadLink),
  )
}

/** List the portraits displayed on the People directory. */
function getPeopleRouteProfileImageHrefs(sourcePeople) {
  // Only preload a portrait once if several listings share it.
  return unique(
    sourcePeople
      .filter(isPeopleDirectorySourcePerson)
      .map((person) => buildProfileAssetUrl(slugify(person.name))),
  )
}

/** Return the published asset for a person. */
function buildProfileAssetUrl(personSlug) {
  // Some newer portraits still use their original file formats.
  return (
    profileAssetOverrides[personSlug] ?? `/profile-assets/${personSlug}.webp`
  )
}

/** Let the browser discover each page's files as it reads the document. */
function injectHeadLinks(indexHtml, links) {
  // Pages with no extra downloads can use the built document as it stands.
  if (links.length === 0) {
    return indexHtml
  }

  const headLinks = links.join('\n')

  if (!indexHtml.includes('</head>')) {
    return `${headLinks}\n${indexHtml}`
  }

  return indexHtml.replace('</head>', `${headLinks}\n</head>`)
}

/** Describe one portrait for the browser preload scanner. */
function createImagePreloadLink(href) {
  // Keep the site logo ahead of portraits in the download queue.
  return `<link rel="preload" as="image" href="${href}" type="${getImageMimeType(href)}" fetchpriority="low" />`
}

/** Identify the media type of a profile image. */
function getImageMimeType(href) {
  // Generated portraits use WebP unless a supplied asset overrides it.
  const extension = href.split('.').pop()?.toLowerCase()

  if (extension === 'jpg' || extension === 'jpeg') {
    return 'image/jpeg'
  }

  if (extension === 'png') {
    return 'image/png'
  }

  if (extension === 'svg') {
    return 'image/svg+xml'
  }

  return 'image/webp'
}

/** Check whether a roster entry is ready for a public profile. */
function isWebsiteRosterSourcePerson(sourcePerson) {
  // Respect opt-outs even when a profile has all its other fields.
  return (
    sourcePerson.source?.trim().toLowerCase() === 'main' &&
    Boolean(sourcePerson.name?.trim()) &&
    Boolean(sourcePerson.role?.trim()) &&
    Boolean(sourcePerson.profilePicture?.trim()) &&
    sourcePerson.listOnBoldWebsite?.trim().toLowerCase() !== 'no'
  )
}

/** Check whether a public profile belongs in the current directory. */
function isPeopleDirectorySourcePerson(sourcePerson) {
  // Alumni retain their own URLs after they leave the listing.
  return (
    isWebsiteRosterSourcePerson(sourcePerson) && sourcePerson.alumni !== true
  )
}

/** Keep the first occurrence of each asset URL. */
function unique(values) {
  // Preserve the directory order when several entries point to one file.
  return [...new Set(values)]
}

/** Convert a name into its public URL segment. */
function slugify(value) {
  // Normalise accents before joining the words with hyphens.
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

const currentFilePath = fileURLToPath(import.meta.url)
const invokedFilePath = process.argv[1]
  ? fileURLToPath(pathToFileURL(process.argv[1]))
  : ''

if (currentFilePath === invokedFilePath) {
  const { routes } = await generateStaticRouteEntries({
    distDir: process.argv[2] ?? 'dist',
  })

  console.log(`Generated static entries for ${routes.length} routes.`)
}
