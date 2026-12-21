'use client'

import {
  type ApplicationStatus,
  getApplicationStatus,
} from '@/shared/opportunities/opportunities'
import { PhdContents } from './PhdContents'
import { phdSections } from './PhdSections'
import { PhdSummary } from './PhdSummary'

import './phd.css'

const allOpportunities = (
  <a className="text-link" href="/opportunities">
    ← All opportunities
  </a>
)

/** Keep the full PhD advert available to visitors following a shared link. */
export default function PhdPage({
  status = getApplicationStatus(),
}: {
  status?: ApplicationStatus
} = {}) {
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
          <PhdContents sections={phdSections} />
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
