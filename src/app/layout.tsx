import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { SiteShell } from '@/client/components/layout/SiteShell'
import { publicSiteUrl, siteMeta } from '@/shared/content/site'
import '@fortawesome/fontawesome-svg-core/styles.css'
import '../client/styles/globals.css'
import '../client/styles/site.css'

export const metadata: Metadata = {
  metadataBase: new URL(publicSiteUrl),
  alternates: { canonical: '/' },
  title: `Home | ${siteMeta.name}`,
  description: siteMeta.mission,
  icons: { icon: '/logo_only_b_no_background_white_outline.svg' },
  openGraph: {
    type: 'website',
    title: siteMeta.name,
    description: siteMeta.mission,
  },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  )
}
