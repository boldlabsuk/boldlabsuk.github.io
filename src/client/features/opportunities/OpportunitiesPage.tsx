'use client'

import { useEffect, useState } from 'react'
import { ExternalLink } from '@/client/components/primitives/ExternalLink'
import {
  expressionOfInterestFormConfig,
  getExpressionOfInterestEmbedUrl,
} from '@/shared/content/expressionOfInterest'
import {
  type ApplicationStatus,
  getApplicationStatus,
  getVisibleOpportunityRoutes,
  phdAdvertPath,
} from '@/shared/content/opportunities'
import type {
  ExpressionOfInterestFormConfig,
  OpportunityRoute,
} from '@/shared/content/types'
import { PhdSummary, uclStudentships } from './PhdSummary'
import { useInitialFragment } from './useInitialFragment'

const tallyEmbedScriptId = 'tally-embed-script'
const tallyEmbedScriptSrc = 'https://tally.so/widgets/embed.js'

type TallyWindow = Window & {
  Tally?: {
    loadEmbeds?: () => void
  }
}

type OpportunitiesPageProps = {
  formConfig?: ExpressionOfInterestFormConfig | null
  status?: ApplicationStatus
}

/** Present the formal call first and keep informal enquiries on this page. */
export function OpportunitiesPage({
  formConfig = expressionOfInterestFormConfig,
  status = getApplicationStatus(),
}: OpportunitiesPageProps = {}) {
  useInitialFragment()

  // When the call ends, the informal invitation becomes the page heading again.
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

/** Keep the selected route in step with the options visitors can see. */
function InterestForm({
  formConfig,
  routes,
}: {
  formConfig: ExpressionOfInterestFormConfig | null
  routes: OpportunityRoute[]
}) {
  // Hold the chosen route itself so re-renders never scan the options.
  const [selectedRoute, setSelectedRoute] = useState<OpportunityRoute>()

  /** Resolve the selection directly, including a return to the placeholder. */
  function selectInterest(event: React.ChangeEvent<HTMLSelectElement>) {
    // The first option is the prompt, one place before the first real route.
    setSelectedRoute(routes[event.currentTarget.selectedIndex - 1])
  }

  const embedUrl = selectedRoute
    ? getExpressionOfInterestEmbedUrl(selectedRoute, formConfig)
    : undefined

  return (
    <div className="expression-interest-panel">
      <label
        className="select-filter opportunity-route-selector"
        htmlFor="opportunity-route-select"
      >
        <span>I’m interested in…</span>
        <select
          id="opportunity-route-select"
          required
          value={selectedRoute?.slug ?? ''}
          onChange={selectInterest}
        >
          <option value="">Choose an area of interest</option>
          {routes.map((route) => (
            <option key={route.slug} value={route.slug}>
              {route.title}
            </option>
          ))}
        </select>
      </label>

      {selectedRoute ? (
        <SelectedRouteForm embedUrl={embedUrl} route={selectedRoute} />
      ) : null}
    </div>
  )
}

/** Show the guidance and embedded form for one informal enquiry. */
function SelectedRouteForm({
  embedUrl,
  route,
}: {
  embedUrl: string | undefined
  route: OpportunityRoute
}) {
  // Keep the guidance visible even if the form has not been configured.
  const autoResizeEmbedUrl = embedUrl
    ? getAutoResizeEmbedUrl(embedUrl)
    : undefined

  useTallyEmbedResizer(autoResizeEmbedUrl)

  return (
    <div className="selected-route-form">
      <div className="selected-route-guidance">
        <p>{route.description}</p>
      </div>

      {autoResizeEmbedUrl ? (
        <iframe
          key={autoResizeEmbedUrl}
          src={autoResizeEmbedUrl}
          title={`${route.title} Expression of Interest form`}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <div className="empty-state">
          <h3>Form coming soon</h3>
          <p>Please check back later to express your interest in BOLD.</p>
        </div>
      )}
    </div>
  )
}

/** Ask Tally to fit the height of its questions. */
function getAutoResizeEmbedUrl(embedUrl: string) {
  // Keep the route parameter so the submission reaches the right category.
  const autoResizeEmbedUrl = new URL(embedUrl)
  autoResizeEmbedUrl.searchParams.set('dynamicHeight', '1')
  return autoResizeEmbedUrl.toString()
}

/** Connect the selected iframe to Tally’s shared resizing script. */
function useTallyEmbedResizer(embedUrl: string | undefined) {
  useEffect(() => {
    if (!embedUrl) return

    const tallyWindow = window as TallyWindow

    /** Resize the iframe once the external script is available. */
    function loadEmbeds() {
      // Tally may be unavailable when a visitor blocks external scripts.
      tallyWindow.Tally?.loadEmbeds?.()
    }

    // Later selections can use the widget already loaded for the first one.
    if (tallyWindow.Tally?.loadEmbeds) {
      loadEmbeds()
      return
    }

    let script = document.getElementById(tallyEmbedScriptId)
    if (!script) {
      const widget = document.createElement('script')
      widget.id = tallyEmbedScriptId
      widget.src = tallyEmbedScriptSrc
      widget.async = true
      script = document.body.appendChild(widget)
    }

    // A quick change of interest must detach the previous load listener.
    script.addEventListener('load', loadEmbeds)
    return () => script.removeEventListener('load', loadEmbeds)
  }, [embedUrl])
}
