'use client'

import { useEffect } from 'react'
import {
  type ApplicationStatus,
  getApplicationStatus,
} from '@/shared/content/opportunities'
import { phdSections } from './PhdSections'
import { PhdSummary } from './PhdSummary'
import { useInitialFragment } from './useInitialFragment'

import '../../styles/phd.css'

const allOpportunities = (
  <a className="text-link" href="/opportunities">
    ← All opportunities
  </a>
)

/** Let visitors read the full PhD advert even when they arrive from a shared link. */
export default function PhdPage({
  status = getApplicationStatus(),
}: {
  status?: ApplicationStatus
} = {}) {
  useInitialFragment()
  useEffect(trackReadingPosition, [])

  // A link at each end works even when the browser has no earlier BOLD page.
  return (
    <article className="phd-advert">
      <header id="phd-overview" className="home-section opportunities-hero">
        <div className="home-section-inner opportunities-index-intro">
          {allOpportunities}
          <h1>BOLD PhD studentships in Artificial Intelligence</h1>
          <PhdSummary status={status} />
          {status.phdApplicationsOpen && (
            <a className="button button-primary" href="#how-to-apply">
              How to apply ↓
            </a>
          )}
        </div>
      </header>
      <div className="home-section phd-programme">
        <div className="detail-layout">
          <nav className="phd-contents" aria-label="On this page">
            <strong>On this page</strong>
            {phdSections.map(({ id, title }) => (
              <a key={id} id={`contents-${id}`} href={`#${id}`}>
                {title}
              </a>
            ))}
          </nav>
          <div className="detail-main">
            {phdSections.map(({ id, title, body }) => (
              <section key={id} aria-labelledby={id}>
                <h2 id={id} tabIndex={-1}>
                  {title}
                </h2>
                {typeof body === 'function' ? body(status) : body}
              </section>
            ))}
            {allOpportunities}
          </div>
        </div>
      </div>
    </article>
  )
}

/** Keep the contents in sync as entire sections pass the sticky header. */
function trackReadingPosition() {
  if (!window.IntersectionObserver) return

  const overview = document.getElementById('phd-overview')
  const footer = document.getElementById('site-footer')
  let readingId = phdSections[0].id
  let currentLink: HTMLElement | null = null
  let atEnd = false

  /** Follow the section at the top of the reading area in either direction. */
  function updateContents(entries: IntersectionObserverEntry[]) {
    for (const entry of entries) {
      // Home can take a reader all the way above the first section.
      if (entry.target === overview) {
        if (entry.isIntersecting) readingId = phdSections[0].id
      } else if (entry.target === footer) {
        // On tall screens the final heading can't always reach the reading position.
        // On short screens the footer itself may be taller than the reading area.
        atEnd =
          entry.isIntersecting &&
          (entry.intersectionRatio === 1 ||
            entry.boundingClientRect.height >= (entry.rootBounds?.height ?? 0))
      } else {
        readingId = getReadingSectionId(entry) ?? readingId
      }
    }

    // Update just the affected links, leaving keyboard focus and history alone.
    const id = atEnd ? phdSections.at(-1)?.id : readingId
    const link = document.getElementById(`contents-${id}`)
    if (link === currentLink) return
    currentLink?.removeAttribute('aria-current')
    link?.setAttribute('aria-current', 'location')
    currentLink = link
  }

  // Start below even the expanded mobile header. Allow a pixel for footer rounding.
  const observer = new IntersectionObserver(updateContents, {
    rootMargin: '-176px 0px 1px',
    threshold: [0, 1],
  })
  if (overview) observer.observe(overview)
  for (const { id } of phdSections) {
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
