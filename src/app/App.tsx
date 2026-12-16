import { lazy, useEffect, useMemo, useState } from 'react'
import { HomePage } from '../features/home/HomePage'
import { NotFoundPage } from '../features/not-found/NotFoundPage'
import { OpportunitiesPage } from '../features/opportunities/OpportunitiesPage'
import { PeoplePage } from '../features/people/PeoplePage'
import { PersonDetailPage } from '../features/people/PersonDetailPage'
import { getActiveSection, getRouteMeta, parseRoute } from '../routing/routes'
import { SiteFooter } from '../ui/layout/SiteFooter'
import { SiteHeader } from '../ui/layout/SiteHeader'
import { setDocumentMeta } from './documentMeta'
import '../styles/site.css'

// Let React wait for the whole page before it paints the header and footer.
const PhdPage = lazy(() => import('../features/opportunities/PhdPage'))

/** Share the header, navigation and footer across the public pages. */
function App() {
  // Each ordinary link starts a new document, so resolve the path just once.
  const route = useMemo(() => parseRoute(window.location.pathname), [])
  const isHomeRoute = route.name === 'home'
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isHomeHeroLogoVisible, setIsHomeHeroLogoVisible] =
    useState(isHomeRoute)

  useEffect(() => {
    setDocumentMeta(getRouteMeta(route))
  }, [route])

  const showBrandLogo = !isHomeRoute || !isHomeHeroLogoVisible

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <SiteHeader
        activeSection={getActiveSection(route)}
        showBrandLogo={showBrandLogo}
        isMenuOpen={isMenuOpen}
        onMenuToggle={() => setIsMenuOpen((open) => !open)}
      />
      <main id="main-content">
        {route.name === 'home' && (
          <HomePage onHeroLogoVisibilityChange={setIsHomeHeroLogoVisible} />
        )}
        {route.name === 'people' && !route.slug && <PeoplePage />}
        {route.name === 'people' && route.slug && (
          <PersonDetailPage slug={route.slug} />
        )}
        {route.name === 'opportunities' &&
          (route.advert ? <PhdPage /> : <OpportunitiesPage />)}
        {route.name === 'not-found' && <NotFoundPage />}
      </main>
      <SiteFooter isBrandLinkEnabled={!isHomeRoute} />
    </div>
  )
}

export default App
