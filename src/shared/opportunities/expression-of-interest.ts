import type { OpportunityRoute } from './opportunities.ts'
export type ExpressionOfInterestFormConfig = {
  formUrl?: string
  formId?: string
  routeParameterName: string
}

export const expressionOfInterestFormConfig: ExpressionOfInterestFormConfig = {
  formUrl: 'https://tally.so/r/A7aa0W',
  routeParameterName: 'route',
}

const tallyHostnames = new Set(['tally.so', 'www.tally.so'])

/**
 * Builds the shared Tally embed URL with the selected route prefilled.
 * Returns undefined if the form or hidden route field is missing.
 */
export function getExpressionOfInterestEmbedUrl(
  route: Pick<OpportunityRoute, 'prefillValue'>,
  config:
    | ExpressionOfInterestFormConfig
    | null
    | undefined = expressionOfInterestFormConfig,
) {
  if (!config) {
    return undefined
  }

  const routeParameterName = config.routeParameterName.trim()
  if (!routeParameterName) {
    return undefined
  }

  const formId = getTallyFormId(config)
  if (!formId) {
    return undefined
  }

  // Use the canonical embed host even when given a public form link.
  const embedUrl = new URL(
    `https://tally.so/embed/${encodeURIComponent(formId)}`,
  )
  embedUrl.searchParams.set(routeParameterName, route.prefillValue)

  return embedUrl.toString()
}

/**
 * Prefers an explicit form ID, then tries a public or embedded Tally URL.
 * Returns undefined when neither source provides a usable ID.
 */
function getTallyFormId(config: ExpressionOfInterestFormConfig) {
  const configuredFormId = normalizeTallyFormId(config.formId)
  if (configuredFormId) {
    return configuredFormId
  }

  if (!config.formUrl) {
    return undefined
  }

  let formUrl: URL
  try {
    formUrl = new URL(config.formUrl)
  } catch {
    return undefined
  }

  if (!tallyHostnames.has(formUrl.hostname)) {
    return undefined
  }

  const [pathKind, formId] = formUrl.pathname.split('/').filter(Boolean)

  if (pathKind !== 'r' && pathKind !== 'embed') {
    return undefined
  }

  return normalizeTallyFormId(formId)
}

/** Trims the ID and rejects blank values or URL delimiters. */
function normalizeTallyFormId(formId: string | undefined) {
  const normalizedFormId = formId?.trim()

  return normalizedFormId && !/[/?#]/.test(normalizedFormId)
    ? normalizedFormId
    : undefined
}
