import type { MetadataRoute } from 'next'
import { contentEnvironment } from '@/server/config'
import { publicSiteUrl } from '@/shared/site'

export const dynamic = 'force-dynamic'

/** Allows crawling and advertises the sitemap only for production content. */
export default function robots(): MetadataRoute.Robots {
  if (contentEnvironment(process.env) !== 'production') {
    return { rules: { userAgent: '*', disallow: '/' } }
  }
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${publicSiteUrl}/sitemap.xml`,
  }
}
