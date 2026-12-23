import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { SiteFooter } from '@/client/components/SiteFooter'
import { PrimaryNavigation } from '@/client/components/SiteNavigation'
import { publicSiteUrl, siteMeta } from '@/shared/site'
import '@fortawesome/fontawesome-svg-core/styles.css'
import '../client/styles/globals.css'
import '../client/styles/components.css'
import '../client/styles/layout.css'
import '../client/home/home.css'
import '../client/people/people.css'
import '../client/opportunities/opportunities.css'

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

/** Wraps every route in the English document and shared site navigation. */
export default function RootLayout({ children }: { children: ReactNode }) {
  // Keep the static footer and its social icons out of the navigation bundle.
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <div className="app-shell" id="top">
          <PrimaryNavigation />
          <main id="main-content">{children}</main>
          <SiteFooter />
        </div>
      </body>
    </html>
  )
}
