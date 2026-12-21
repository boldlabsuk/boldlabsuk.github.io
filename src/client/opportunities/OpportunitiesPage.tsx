'use client'

import { ExternalLink } from '@/client/components/ExternalLink'
import type { ExpressionOfInterestFormConfig } from '@/shared/opportunities/expression-of-interest'
import {
  type ApplicationStatus,
  getApplicationStatus,
  getVisibleOpportunityRoutes,
  phdAdvertPath,
} from '@/shared/opportunities/opportunities'
import { InterestForm } from './InterestForm'
import { PhdSummary, uclStudentships } from './PhdSummary'

/** Present the formal call first and keep informal enquiries on this page. */
export function OpportunitiesPage({
  status = getApplicationStatus(),
  formConfig,
}: {
  status?: ApplicationStatus
  formConfig?: ExpressionOfInterestFormConfig | null
} = {}) {
  // Switch the heading and the informal PhD route at the same deadline.
  const { phdApplicationsOpen } = status
  const InterestHeading = phdApplicationsOpen ? 'h2' : 'h1'

  return (
    <>
      {phdApplicationsOpen && <OpportunitiesHero status={status} />}
      <section
        tabIndex={-1}
        id="express-interest"
        aria-labelledby="interest-title"
        className="home-section opportunities-intake"
      >
        <div className="home-section-inner expression-interest-section">
          <div>
            <InterestHeading id="interest-title">
              Express your interest in BOLD.
            </InterestHeading>
            <p>We may be in touch if a relevant opportunity arises.</p>
          </div>
          <InterestForm
            formConfig={formConfig}
            routes={getVisibleOpportunityRoutes(status)}
          />
        </div>
      </section>
    </>
  )
}

/** Present the BOLD PhD and related funding routes above the informal form. */
function OpportunitiesHero({ status }: { status: ApplicationStatus }) {
  // The same-tab link leaves the index in the visitor’s browser history.
  return (
    <section
      className="home-section opportunities-hero"
      aria-labelledby="opportunities-title"
    >
      <div className="home-section-inner opportunities-index-intro">
        <h1 id="opportunities-title">Apply for a BOLD PhD</h1>
        <PhdSummary status={status} />
        <a className="button button-primary" href={phdAdvertPath}>
          View programme and how to apply →
        </a>
        <h2>Additional Paths to a PhD with BOLD</h2>
        <p className="phd-funding-routes">
          Oxford’s{' '}
          <ExternalLink href="https://www.ox.ac.uk/admissions/graduate/courses/cdt-foundations-of-artificial-intelligence-sci-disc">
            Foundations of AI for Scientific Discovery CDT
          </ExternalLink>{' '}
          and{' '}
          <ExternalLink href="https://www.ox.ac.uk/admissions/graduate/courses/cdt-autonomous-intelligent-machines-and-systems">
            AIMS CDT
          </ExternalLink>{' '}
          are also viable routes for a funded PhD with BOLD. To maximise
          opportunities, we recommend submitting those applications in parallel.{' '}
          <br />
          The deadlines are <strong>6 January</strong> and{' '}
          <strong>27th of January 2027</strong> at noon UK respectively.
        </p>
        {status.uelaApplicationsOpen && uclStudentships}
      </div>
    </section>
  )
}
