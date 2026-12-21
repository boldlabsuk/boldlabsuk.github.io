'use client'

import { useEffect, useState } from 'react'
import {
  type ExpressionOfInterestFormConfig,
  getExpressionOfInterestEmbedUrl,
} from '@/shared/opportunities/expression-of-interest'
import type { OpportunityRoute } from '@/shared/opportunities/opportunities'
import { useInitialFragment } from './useInitialFragment'

const tallyEmbedScriptId = 'tally-embed-script'
const tallyEmbedScriptSrc = 'https://tally.so/widgets/embed.js'

type TallyWindow = Window & {
  Tally?: {
    loadEmbeds?: () => void
  }
}

/** Keep the selected route in step with the options visitors can see. */
export function InterestForm({
  formConfig,
  routes,
}: {
  formConfig?: ExpressionOfInterestFormConfig | null
  routes: OpportunityRoute[]
}) {
  // The homepage links directly to the invitation around this selector.
  useInitialFragment()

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
