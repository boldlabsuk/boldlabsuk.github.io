'use client'

import { createContext, useContext, useEffect, useRef } from 'react'

const stickyHeaderOffsetPx = 67
const siteHeaderSelector = '.site-header'
// Increase this to make the navbar logo fade in earlier.
const navbarLogoRevealOffsetPx = 20
// The logo SVG has transparent space below the visible BOLD lettering.
const boldLogoTextVisualBottomRatio = 619 / 788

export const HeroLogoVisibility = createContext<
  ((visible: boolean) => void) | undefined
>(undefined)

/** Displays the homepage logo and reports its visibility to the site shell. */
export function HeroLogo() {
  const heroLogoRef = useHeroLogoVisibility(useContext(HeroLogoVisibility))
  return (
    // biome-ignore lint/performance/noImgElement: The SVG is preloaded directly and measured by the scroll handler.
    <img
      ref={heroLogoRef}
      className="home-hero-logo"
      src="/bold_full_vector_logo.svg"
      width="1995"
      height="788"
      loading="eager"
      decoding="sync"
      fetchPriority="high"
      alt=""
    />
  )
}

/** Returns an image ref that tracks the logo as the viewport changes. */
function useHeroLogoVisibility(
  onLogoVisibilityChange?: (isVisible: boolean) => void,
) {
  const heroLogoRef = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const heroLogo = heroLogoRef.current

    if (!heroLogo || !onLogoVisibilityChange) {
      return
    }

    let animationFrameId: number | null = null

    /** Clears the pending frame and reports the logo's current visibility. */
    const updateLogoVisibilityFromRect = () => {
      animationFrameId = null
      onLogoVisibilityChange(isHeroLogoVisible(heroLogo))
    }

    /** Limits load, resize and scroll events to one measurement per frame. */
    const scheduleLogoVisibilityUpdate = () => {
      if (animationFrameId !== null) {
        return
      }

      animationFrameId = window.requestAnimationFrame(
        updateLogoVisibilityFromRect,
      )
    }

    // The browser may have loaded the logo before the listeners were attached.
    scheduleLogoVisibilityUpdate()

    heroLogo.addEventListener('load', scheduleLogoVisibilityUpdate)
    window.addEventListener('scroll', scheduleLogoVisibilityUpdate, {
      passive: true,
    })
    window.addEventListener('resize', scheduleLogoVisibilityUpdate)

    return () => {
      if (animationFrameId !== null) {
        window.cancelAnimationFrame(animationFrameId)
      }

      heroLogo.removeEventListener('load', scheduleLogoVisibilityUpdate)
      window.removeEventListener('scroll', scheduleLogoVisibilityUpdate)
      window.removeEventListener('resize', scheduleLogoVisibilityUpdate)
    }
  }, [onLogoVisibilityChange])

  return heroLogoRef
}

/** Checks whether the lettering remains in view below the header threshold. */
function isHeroLogoVisible(heroLogo: HTMLImageElement) {
  const rect = heroLogo.getBoundingClientRect()
  const siteHeader = document.querySelector(siteHeaderSelector)
  const headerBottom =
    siteHeader?.getBoundingClientRect().bottom ?? stickyHeaderOffsetPx
  const visibleTextBottom =
    rect.top + rect.height * boldLogoTextVisualBottomRatio

  return (
    visibleTextBottom > headerBottom + navbarLogoRevealOffsetPx &&
    rect.top < window.innerHeight &&
    rect.right > 0 &&
    rect.left < window.innerWidth
  )
}
