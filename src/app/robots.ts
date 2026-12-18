import type { MetadataRoute } from 'next'
import { contentEnvironment } from '@/server/config'
import { publicSiteUrl } from '@/shared/content/site'

export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  if (contentEnvironment(process.env) !== 'production') {
    return { rules: { userAgent: '*', disallow: '/' } }
  }
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${publicSiteUrl}/sitemap.xml`,
  }
}
