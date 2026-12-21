import { useLayoutEffect } from 'react'

/** Focus and scroll to the bookmarked section if it exists on this page. */
export function useInitialFragment() {
  useLayoutEffect(() => {
    // A reload can restore a partial scroll while the full advert is loading.
    if (!window.location.hash) return

    const target = document.getElementById(window.location.hash.slice(1))
    if (!target) return

    // Start keyboard navigation at the same heading the visitor can see.
    target.focus({ preventScroll: true })
    target.scrollIntoView({ behavior: 'instant' })
  }, [])
}
