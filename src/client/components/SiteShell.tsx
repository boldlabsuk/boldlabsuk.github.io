'use client'

import { usePathname } from 'next/navigation'
import { type ReactNode, useState } from 'react'
import { HeroLogoVisibility } from '@/client/home/HeroLogo'
import { SiteFooter } from './SiteFooter'
import { SiteHeader } from './SiteHeader'

/** Coordinates navigation, menu state and branding around the current page. */
export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const isHome = pathname === '/'
  const [menuOpen, setMenuOpen] = useState(false)

  // Start with the header logo hidden on Home until the hero can be measured.
  const [heroLogoVisible, setHeroLogoVisible] = useState(true)

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <SiteHeader
        activeSection={`/${pathname.split('/')[1]}`}
        showBrandLogo={!isHome || !heroLogoVisible}
        isMenuOpen={menuOpen}
        onMenuToggle={() => setMenuOpen((open) => !open)}
      />
      <main id="main-content">
        <HeroLogoVisibility value={setHeroLogoVisible}>
          {children}
        </HeroLogoVisibility>
      </main>
      <SiteFooter isBrandLinkEnabled={!isHome} />
    </div>
  )
}
