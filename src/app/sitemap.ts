import type { MetadataRoute } from 'next'
import { getPublicPeople } from '@/server/people'
import { publicSiteUrl } from '@/shared/site'

export const dynamic = 'force-dynamic'

/** Lists public pages and the profiles still published at request time. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const people = await getPublicPeople()
  const paths = [
    '/',
    '/people',
    '/opportunities',
    '/opportunities/phd',
    ...people.map(({ slug }) => `/people/${slug}`),
  ]
  return paths.map((path) => ({ url: new URL(path, publicSiteUrl).href }))
}
