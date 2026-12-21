import { siteMeta } from '../site.ts'
export type OpportunityRoute = {
  slug: string
  title: string
  description: string
  prefillValue: string
}

export const phdAdvertPath = '/opportunities/phd'
export const phdEntry = 'October 2027'
export const phdPlaces = 10
export const phdDuration = '3–4 years'

// Static link previews must still describe the pages after the deadline.
export const opportunitiesMeta = {
  title: `Opportunities | ${siteMeta.name}`,
  description:
    'Explore PhD study with BOLD at Oxford, Imperial and UCL, or express your interest in joining the lab.',
}

export const phdAdvertMeta = {
  title: `BOLD PhD studentships | ${siteMeta.name}`,
  description: `Fully funded doctoral research in AI across Oxford, Imperial College London and UCL for ${phdEntry} entry.`,
}

export const phdDeadline = '2027-01-27T12:00:00Z'
export const uelaDeadline = '2027-01-08T12:00:00Z'
export const foundationsDeadline = '2027-01-06T12:00:00Z'

/**
 * Checks the application windows at the same instant in epoch milliseconds.
 * Each window closes at its deadline.
 */
export function getApplicationStatus(now = Date.now()) {
  return {
    phdApplicationsOpen: now < Date.parse(phdDeadline),
    uelaApplicationsOpen: now < Date.parse(uelaDeadline),
    foundationsApplicationsOpen: now < Date.parse(foundationsDeadline),
  }
}

export type ApplicationStatus = ReturnType<typeof getApplicationStatus>

const ongoingOpportunityRoutes: OpportunityRoute[] = [
  {
    slug: 'visiting-students',
    title: 'a student visit',
    description: 'For students interested in a research visit with BOLD.',
    prefillValue: 'visiting-students',
  },
  {
    slug: 'masters-students',
    title: 'Master’s research',
    description:
      'For Master’s students interested in research connected to BOLD.',
    prefillValue: 'masters-students',
  },
  {
    slug: 'research-engineers',
    title: 'research engineering',
    description:
      'For engineers interested in building systems and tools that support BOLD’s research.',
    prefillValue: 'research-engineers',
  },
  {
    slug: 'collaborators',
    title: 'collaboration or affiliation',
    description:
      'For individuals, groups, companies, and institutions interested in research collaboration, including experienced researchers seeking visits or longer-term affiliations.',
    prefillValue: 'collaborators',
  },
]

// The form backend keeps all five codes even during formal recruitment.
export const opportunityRoutes: OpportunityRoute[] = [
  {
    slug: 'phd-students',
    title: 'PhD research',
    description:
      'For prospective PhD researchers whose interests connect with BOLD’s research.',
    prefillValue: 'phd-students',
  },
  ...ongoingOpportunityRoutes,
]

/** Offers informal PhD enquiries only once formal applications have closed. */
export function getVisibleOpportunityRoutes(status: ApplicationStatus) {
  return status.phdApplicationsOpen
    ? ongoingOpportunityRoutes
    : opportunityRoutes
}
