import { useEffect, useRef, useState } from 'react'
import { navigation, siteMeta } from '@/shared/site'
import { SiteLogo } from './SiteLogo'

const headerNavigation = [{ label: 'Home', href: '/' }, ...navigation]

/**
 * Manages the compact menu and returns focus after keyboard dismissal.
 *
 * @returns The toggle reference, open state and actions for the header.
 */
function useMobileMenu() {
  const toggleButton = useRef<HTMLButtonElement>(null)
  const [isMenuOpen, setMenuOpen] = useState(false)

  // A closed menu leaves Escape available to other controls on the page.
  useEffect(() => {
    if (!isMenuOpen) return

    /** Restore keyboard focus before hiding the expanded links. */
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return

      // Move focus while the selected link is still visible.
      toggleButton.current?.focus()
      setMenuOpen(false)
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isMenuOpen])

  /** Switch between the compact and expanded navigation. */
  function toggleMenu() {
    // Apply each tap to the latest state, even when taps arrive together.
    setMenuOpen((open) => !open)
  }

  /** Collapse the menu even when the link stays on the same page. */
  function closeMenu() {
    // An in-page jump leaves this header mounted.
    setMenuOpen(false)
  }

  return { toggleButton, isMenuOpen, toggleMenu, closeMenu }
}

/**
 * Displays the main links and marks the visitor's current section.
 *
 * @param props The root path of the current section.
 * @returns The shared header for wide and compact screens.
 */
export function SiteHeader({ activeSection }: { activeSection: string }) {
  const { toggleButton, isMenuOpen, toggleMenu, closeMenu } = useMobileMenu()

  // Both Home links return to the opening without reloading the article.
  const homeHref = activeSection === '/' ? '#top' : '/'

  return (
    <header className="site-header">
      <a
        aria-label={`${siteMeta.name} home`}
        className="brand"
        href={homeHref}
        onClick={closeMenu}
      >
        <SiteLogo className="brand-logo" />
      </a>

      <button
        ref={toggleButton}
        className="menu-toggle"
        type="button"
        aria-controls="primary-navigation"
        aria-expanded={isMenuOpen}
        aria-label="Toggle navigation menu"
        onClick={toggleMenu}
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
            href={item.href === '/' ? homeHref : item.href}
            onClick={closeMenu}
          >
            {item.label}
          </a>
        ))}
      </nav>
    </header>
  )
}
