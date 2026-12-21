import { allFilterValue } from '../filters.ts'
import type { PersonLinkSet, PublicPerson } from './contract.ts'
import {
  canonicalPeopleResearchAreas,
  normalizePeopleText,
  type PeopleSection,
  peopleSectionOrder,
} from './sections.ts'

export { type PeopleSection, peopleSectionOrder } from './sections.ts'

export const peopleSectionLabels: Record<PeopleSection, string> = {
  'Principal Investigator': 'Principal Investigators',
  'Adjunct Faculty': 'Adjunct Faculty',
  Postdoc: 'Postdocs',
  'Research Engineers': 'Research Engineers',
  'PhD Student': 'PhD Students',
  'Incoming PhD Students': 'Incoming PhD Students',
  'Masters Student': "Master's Students",
  'Associate Faculty': 'Associate Faculty',
  'Associate Members': 'Associate Members',
}

export type DirectoryPerson = Pick<
  PublicPerson,
  | 'slug'
  | 'name'
  | 'role'
  | 'section'
  | 'piRole'
  | 'affiliation'
  | 'image'
  | 'researchAreas'
  | 'supervisors'
  | 'phdStartYear'
  | 'links'
>

export type PeopleDirectoryFilters = {
  query: string
  section: string
  area: string
  affiliation: string
  supervisor: string
}

export type PeopleActiveFilterPill = {
  key: keyof PeopleDirectoryFilters
  label: string
  value: string
  displayLabel: string
  removeLabel: string
}

export type PersonListing = {
  slug: string
  name: string
  role: string
  piRole?: string
  affiliation?: string
  image: string
  links?: PersonLinkSet
  peopleSection: PeopleSection
  phdStartYear?: number
}

export type PeopleDirectorySection = {
  title: PeopleSection
  label: string
  people: PersonListing[]
}

export type PeopleDirectoryViewModel = {
  sections: PeopleDirectorySection[]
  totalPeople: number
  visiblePeopleCount: number
}

/** Builds removable pills for the submitted name and active select filters. */
export function getPeopleActiveFilterPills(
  filters: PeopleDirectoryFilters,
): PeopleActiveFilterPill[] {
  const pills: PeopleActiveFilterPill[] = []
  const query = filters.query.trim()
  const section = filters.section.trim()
  const area = filters.area.trim()
  const affiliation = filters.affiliation.trim()
  const supervisor = (filters.supervisor ?? allFilterValue).trim()

  // A name is free text, so even a search for "All" gets a pill.
  if (query) {
    pills.push(createPeopleActiveFilterPill('query', 'Name', query))
  }

  if (section && section !== allFilterValue) {
    pills.push(
      createPeopleActiveFilterPill(
        'section',
        'Role',
        getPeopleSectionFilterLabel(section),
      ),
    )
  }

  if (area && area !== allFilterValue) {
    pills.push(createPeopleActiveFilterPill('area', 'Area', area))
  }

  if (affiliation && affiliation !== allFilterValue) {
    pills.push(
      createPeopleActiveFilterPill('affiliation', 'Affiliation', affiliation),
    )
  }

  if (supervisor && supervisor !== allFilterValue) {
    pills.push(
      createPeopleActiveFilterPill('supervisor', 'Supervisor', supervisor),
    )
  }

  return pills
}

/** Pairs the visible value with a removal label that names the filter too. */
function createPeopleActiveFilterPill(
  key: keyof PeopleDirectoryFilters,
  label: string,
  value: string,
): PeopleActiveFilterPill {
  return {
    key,
    label,
    value,
    displayLabel: value,
    removeLabel: `Remove ${label.toLowerCase()} filter: ${value}`,
  }
}

/** Returns the public section heading or preserves an unrecognised value. */
export function getPeopleSectionFilterLabel(section: string) {
  return peopleSectionOrder.includes(section as PeopleSection)
    ? peopleSectionLabels[section as PeopleSection]
    : section
}

/** Adds roster areas and supervisors to fixed sections and affiliations. */
export function getPeopleFilterOptions(directoryPeople: DirectoryPerson[]) {
  const visibleAreas = new Set<string>()
  const supervisors = new Set<string>()

  // Collect distinct labels directly without copying the entire roster.
  for (const person of directoryPeople) {
    for (const area of person.researchAreas) visibleAreas.add(area)
    for (const supervisor of person.supervisors ?? [])
      supervisors.add(supervisor)
  }

  // Keep the supplied PI order. A supervisor can appear in many profiles.
  const principalInvestigators: string[] = []
  for (const { section, name } of directoryPeople) {
    if (section === 'Principal Investigator' && supervisors.has(name)) {
      principalInvestigators.push(name)
    }
  }

  for (const name of principalInvestigators) supervisors.delete(name)

  // Each set now needs to sort only the labels outside the preferred order.
  const canonical = canonicalPeopleResearchAreas.filter((area) =>
    visibleAreas.delete(area),
  )

  return {
    sections: [...peopleSectionOrder],
    areas: [...canonical, ...[...visibleAreas].sort(compareLabels)],
    affiliations: ['Imperial', 'UCL', 'Oxford'],
    supervisors: [
      ...principalInvestigators,
      ...[...supervisors].sort(compareLabels),
    ],
  }
}

/** Applies the same alphabetical ordering to new areas and supervisors. */
function compareLabels(left: string, right: string) {
  return left.localeCompare(right)
}

/** Creates one list per People Section. */
function createSectionLists<T>(): Record<PeopleSection, T[]> {
  // Give each pass fresh lists so filtering never changes the roster order.
  return {
    'Principal Investigator': [],
    'Adjunct Faculty': [],
    Postdoc: [],
    'Research Engineers': [],
    'PhD Student': [],
    'Incoming PhD Students': [],
    'Masters Student': [],
    'Associate Faculty': [],
    'Associate Members': [],
  }
}

/** Groups matches in section order, preserving the roster order within each. */
export function filterPeopleDirectory(
  people: DirectoryPerson[],
  filters: PeopleDirectoryFilters,
): PeopleDirectoryViewModel {
  // Prepare the visitor's input once and leave the spelling in the form intact.
  const normalizedFilters = {
    ...filters,
    query: normalizePeopleText(filters.query.trim()),
    supervisor: (filters.supervisor ?? allFilterValue).trim(),
  }
  const listings = createSectionLists<PersonListing>()
  let visiblePeopleCount = 0

  // Count each public profile once and put matches straight into their section.
  for (const person of people) {
    const { section } = person

    if (!matchesPeopleDirectoryFilters(person, section, normalizedFilters))
      continue

    listings[section].push(buildPersonListing(person, section))
    visiblePeopleCount += 1
  }

  // Empty sections have no heading in the directory.
  const sections = peopleSectionOrder
    .filter((section) => listings[section].length > 0)
    .map((section) => ({
      title: section,
      label: peopleSectionLabels[section],
      people: listings[section],
    }))

  return { sections, totalPeople: people.length, visiblePeopleCount }
}

/** Checks whether a listing belongs in the visitor's filtered directory. */
function matchesPeopleDirectoryFilters(
  person: DirectoryPerson,
  peopleSection: PeopleSection,
  filters: PeopleDirectoryFilters,
) {
  const { query, supervisor } = filters
  const hasSupervisorFilter = supervisor && supervisor !== allFilterValue
  const isSelectedSupervisor =
    hasSupervisorFilter &&
    peopleSection === 'Principal Investigator' &&
    person.name === supervisor

  // A selected PI remains visible even when only their students match.
  if (isSelectedSupervisor) return true

  // Reject cheap mismatches before scanning labels or normalising a name.
  return (
    (filters.section === allFilterValue || peopleSection === filters.section) &&
    (filters.affiliation === allFilterValue ||
      person.affiliation === filters.affiliation) &&
    (!hasSupervisorFilter || person.supervisors?.includes(supervisor)) &&
    (filters.area === allFilterValue ||
      person.researchAreas.includes(filters.area)) &&
    (!query || normalizePeopleText(person.name).includes(query))
  )
}

/** Picks the compact public fields needed to show a person in their section. */
function buildPersonListing(person: DirectoryPerson, section: PeopleSection) {
  return {
    slug: person.slug,
    name: person.name,
    role: person.role,
    ...(person.piRole ? { piRole: person.piRole } : {}),
    affiliation: person.affiliation,
    image: person.image,
    links: person.links,
    peopleSection: section,
    ...(person.phdStartYear === undefined
      ? {}
      : { phdStartYear: person.phdStartYear }),
  }
}
