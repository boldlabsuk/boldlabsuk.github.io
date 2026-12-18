import { readFile } from 'node:fs/promises'
import { isDeepStrictEqual } from 'node:util'
import snapshot from '../mocks/people.json' with { type: 'json' }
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

if (import.meta.main) {
  const [mode, origin] = process.argv.slice(2)
  if (mode === 'preview' && origin) {
    await verifyProtectedPreview(origin)
    console.log('Preview protection confirmed')
  } else if (mode === 'mock' && origin) {
    const count = await verifyHostedMock(origin)
    console.log(`Verified ${count} profiles and portraits`)
  } else {
    throw new Error(
      'Usage: node scripts/verify-deployment.mjs <preview|mock> <url>',
    )
  }
}
