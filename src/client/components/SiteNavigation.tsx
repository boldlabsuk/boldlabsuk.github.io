'use client'

import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { siteMeta } from '@/shared/site'
import { SiteHeader } from './SiteHeader'

/** Selects the parent page for nested profile and opportunity routes. */
export function PrimaryNavigation() {
  // Only the first path segment determines which primary link is current.
  const section = usePathname().split('/', 2)[1]
  return <SiteHeader activeSection={`/${section}`} />
}

/**
 * Offers a link back to Home only when the visitor is on another page.
 *
 * @param props The white footer wordmark rendered by the server.
 * @returns The same artwork with a route-appropriate keyboard target.
 */
export function FooterBrand({ children }: { children: ReactNode }) {
  // Only this link depends on the current route. The footer stays static.
  return usePathname() === '/' ? (
    <span className="footer-brand">{children}</span>
  ) : (
    <a className="footer-brand" aria-label={`${siteMeta.name} home`} href="/">
      {children}
    </a>
  )
}
