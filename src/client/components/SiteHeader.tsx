import { navigation, siteMeta } from '@/shared/site'

const headerNavigation = [{ label: 'Home', href: '/' }, ...navigation]

/** Marks the active section and announces menu state to screen readers. */
export function SiteHeader({
  activeSection,
  showBrandLogo,
  isMenuOpen,
  onMenuToggle,
}: {
  activeSection: string
  showBrandLogo: boolean
  isMenuOpen: boolean
  onMenuToggle: () => void
}) {
  return (
    <header className="site-header">
      <HeaderBrand showBrandLogo={showBrandLogo} />

      <button
        className="menu-toggle"
        type="button"
        aria-controls="primary-navigation"
        aria-expanded={isMenuOpen}
        aria-label="Toggle navigation menu"
        onClick={onMenuToggle}
      >
        <span />
        <span />
        <span />
      </button>

      <nav
        className={isMenuOpen ? 'nav-links nav-links-open' : 'nav-links'}
        id="primary-navigation"
        aria-label="Primary navigation"
      >
        {headerNavigation.map((item) => (
          <a
            aria-current={activeSection === item.href ? 'page' : undefined}
            key={item.href}
            href={item.href}
          >
            {item.label}
          </a>
        ))}
      </nav>
    </header>
  )
}

/** Reserves space for the logo while the homepage hero is in view. */
function HeaderBrand({ showBrandLogo }: { showBrandLogo: boolean }) {
  const brandLogo = (
    // biome-ignore lint/performance/noImgElement: The vector logo needs no raster optimisation.
    <img
      className="brand-logo"
      src="/bold_full_vector_logo.svg"
      width="1995"
      height="788"
      loading="eager"
      decoding="sync"
      fetchPriority="high"
      alt=""
    />
  )

  // Remove the home link from keyboard navigation while the logo is hidden.
  return showBrandLogo ? (
    <a aria-label={`${siteMeta.name} home`} className="brand" href="/">
      {brandLogo}
    </a>
  ) : (
    <span aria-hidden="true" className="brand brand-hidden" tabIndex={-1}>
      {brandLogo}
    </span>
  )
}
