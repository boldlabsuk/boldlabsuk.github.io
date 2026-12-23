'use client'

import { type ReactNode, useEffect, useRef } from 'react'

/**
 * Marks the chapter crossing the reading line without changing focus or history.
 *
 * @param props Native links supplied by the server in chapter order.
 * @returns A navigation landmark that works even before hydration.
 */
export function ChapterNavigation({ children }: { children: ReactNode }) {
  const menu = useRef<HTMLElement>(null)

  // Leave the headings and article on the server. Only the underline changes.
  useEffect(() => {
    if (menu.current && window.IntersectionObserver) {
      return observeChapters(menu.current)
    }
  }, [])

  return (
    <nav ref={menu} className="chapters" aria-label="On this page">
      {children}
    </nav>
  )
}

/**
 * Watches the five fixed chapter boundaries without measuring the article.
 *
 * @param menu The chapter links rendered on this page.
 * @returns Cleanup for the observer and viewport listener.
 */
function observeChapters(menu: HTMLElement) {
  const visible = new Set<string>()
  let current: HTMLElement | null = null
  let observer: IntersectionObserver | undefined
  let height = 0

  /**
   * Keeps the remaining chapter selected after reversing at a shared edge.
   *
   * @param entries Sections that entered or left the reading line together.
   */
  function markChapter(entries: IntersectionObserverEntry[]) {
    // Two neighbouring chapters can briefly share the same pixel.
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target.id)
      else visible.delete(entry.target.id)
    }

    const id = visible.values().next().value
    const next = id ? document.getElementById(`contents-${id}`) : null
    if (next === current) return
    current?.removeAttribute('aria-current')
    next?.setAttribute('aria-current', 'location')
    current = next
  }

  /** Place the reading line below the menus when the viewport height changes. */
  function alignReader() {
    if (height === window.innerHeight) return
    height = window.innerHeight
    const line = Math.min(420, Math.max(150, Math.round(height * 0.45)))

    // The browser observes one horizontal pixel instead of measuring every scroll.
    observer?.disconnect()
    visible.clear()
    observer = new IntersectionObserver(markChapter, {
      rootMargin: `-${line}px 0px ${line + 1 - height}px 0px`,
    })
    for (const link of menu.getElementsByTagName('a')) {
      const section = document.getElementById(link.hash.slice(1))
      if (section) observer.observe(section)
    }
  }

  alignReader()
  window.addEventListener('resize', alignReader)
  return () => {
    observer?.disconnect()
    window.removeEventListener('resize', alignReader)
  }
}
