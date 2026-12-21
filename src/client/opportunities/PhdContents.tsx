'use client'

import { useEffect } from 'react'
import { useInitialFragment } from './useInitialFragment'

type SectionLink = { id: string; title: string }

/** Link to each advert section and mark the one currently in view. */
export function PhdContents({ sections }: { sections: SectionLink[] }) {
  // Restore a bookmarked heading before tracking subsequent movement.
  useInitialFragment()
  useEffect(() => trackReadingPosition(sections), [sections])

  return (
    <nav className="phd-contents" aria-label="On this page">
      <strong>On this page</strong>
      {sections.map(({ id, title }) => (
        <a key={id} id={`contents-${id}`} href={`#${id}`}>
          {title}
        </a>
      ))}
    </nav>
  )
}

/**
 * Observe the sections in reading order and return the observer cleanup.
 * Browsers without observers still have working links to each heading.
 */
function trackReadingPosition(sections: SectionLink[]) {
  if (!window.IntersectionObserver) return

  const overview = document.getElementById('phd-overview')
  const footer = document.getElementById('site-footer')
  let readingId = sections[0].id
  let currentLink: HTMLElement | null = null
  let atEnd = false

  /** Follow the section at the top of the reading area in either direction. */
  function updateContents(entries: IntersectionObserverEntry[]) {
    for (const entry of entries) {
      // Home can take a reader all the way above the first section.
      if (entry.target === overview) {
        if (entry.isIntersecting) readingId = sections[0].id
      } else if (entry.target === footer) {
        // On tall screens the final heading may never reach the header.
        // On short screens the footer may be taller than the reading area.
        atEnd =
          entry.isIntersecting &&
          (entry.intersectionRatio === 1 ||
            entry.boundingClientRect.height >= (entry.rootBounds?.height ?? 0))
      } else {
        readingId = getReadingSectionId(entry) ?? readingId
      }
    }

    // Update just the affected links, leaving keyboard focus and history alone.
    const id = atEnd ? sections.at(-1)?.id : readingId
    const link = document.getElementById(`contents-${id}`)
    if (link === currentLink) return
    currentLink?.removeAttribute('aria-current')
    link?.setAttribute('aria-current', 'location')
    currentLink = link
  }

  // Clear the expanded mobile header and allow a pixel for footer rounding.
  const observer = new IntersectionObserver(updateContents, {
    rootMargin: '-176px 0px 1px',
    threshold: [0, 1],
  })
  if (overview) observer.observe(overview)
  for (const { id } of sections) {
    const section = document.getElementById(id)?.parentElement
    if (section) observer.observe(section)
  }
  if (footer) observer.observe(footer)
  return () => observer.disconnect()
}

/** Identify the section crossing the top of the reading area, if any. */
function getReadingSectionId(entry: IntersectionObserverEntry) {
  const { target, isIntersecting, boundingClientRect, rootBounds } = entry
  const top = rootBounds?.top ?? 0

  // A jump can skip whole headings and land halfway through a section.
  if (
    isIntersecting &&
    (!target.previousElementSibling || boundingClientRect.top <= top)
  ) {
    return target.getAttribute('aria-labelledby')
  }

  // When a section scrolls out above us, its successor may already be visible.
  if (!isIntersecting && boundingClientRect.bottom < top) {
    return target.nextElementSibling?.getAttribute('aria-labelledby')
  }
}
