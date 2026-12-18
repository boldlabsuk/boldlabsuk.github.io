import {
  canonicalPeopleResearchAreas,
  normalizePeopleText,
  type PeopleSection,
  peopleSectionOrder,
} from '../content/people.ts'
import type { Person, PersonLinkSet } from '../content/types.ts'
import { allFilterValue, unique } from './filters.ts'

export { type PeopleSection, peopleSectionOrder } from '../content/people.ts'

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
  Person,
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
  primaryPersonLink: string | null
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

export function getPeopleActiveFilterPills(
  filters: PeopleDirectoryFilters,
): PeopleActiveFilterPill[] {
  const pills: PeopleActiveFilterPill[] = []
  const query = filters.query.trim()
  const section = filters.section.trim()
  const area = filters.area.trim()
  const affiliation = filters.affiliation.trim()
  const supervisor = (filters.supervisor ?? allFilterValue).trim()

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

export function getPeopleSectionFilterLabel(section: string) {
  return peopleSectionOrder.includes(section as PeopleSection)
    ? peopleSectionLabels[section as PeopleSection]
    : section
}

export function getPeopleFilterOptions(directoryPeople: DirectoryPerson[]) {
  const visibleAreaSet = new Set(
    directoryPeople.flatMap((person) => person.researchAreas),
  )
  const canonicalAreaSet = new Set<string>(canonicalPeopleResearchAreas)
  const supervisorSet = new Set(
    directoryPeople.flatMap((person) => person.supervisors ?? []),
  )
  const principalInvestigatorSupervisors = directoryPeople
    .filter((person) => person.section === 'Principal Investigator')
    .map((person) => person.name)
    .filter((name) => supervisorSet.has(name))

  return {
    sections: [...peopleSectionOrder],
    areas: [
      ...canonicalPeopleResearchAreas.filter((area) =>
        visibleAreaSet.has(area),
      ),
      ...unique(
        [...visibleAreaSet].filter((area) => !canonicalAreaSet.has(area)),
      ),
    ],
    affiliations: ['Imperial', 'UCL', 'Oxford'],
    supervisors: [
      ...principalInvestigatorSupervisors,
      ...unique(
        [...supervisorSet].filter(
          (supervisor) =>
            !principalInvestigatorSupervisors.includes(supervisor),
        ),
      ),
    ],
  }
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

/** Filter published listings without altering their supplied order. */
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

  // Most visits have no name filter, so skip preparing names until needed.
  const matchesQuery =
    !query || normalizePeopleText(person.name).includes(query)
  const matchesSection =
    filters.section === allFilterValue || peopleSection === filters.section
  const matchesArea =
    filters.area === allFilterValue ||
    person.researchAreas.some((item) => item === filters.area)
  const matchesAffiliation =
    filters.affiliation === allFilterValue ||
    person.affiliation === filters.affiliation
  const matchesSupervisor =
    !hasSupervisorFilter || person.supervisors?.includes(supervisor)

  return (
    isSelectedSupervisor ||
    (matchesQuery &&
      matchesSection &&
      matchesArea &&
      matchesAffiliation &&
      matchesSupervisor)
  )
}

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
    primaryPersonLink: getPrimaryPersonLink(person),
    ...(person.phdStartYear === undefined
      ? {}
      : { phdStartYear: person.phdStartYear }),
  }
}

export function getPrimaryPersonLink(person: Pick<Person, 'links'>) {
  const links = person.links

  if (!links) {
    return null
  }

  const candidates = [
    links.website,
    links.googleScholar,
    links.github,
    links.linkedin,
    links.twitter,
    links.bluesky,
    links.instagram,
  ]

  return (
    candidates.find((href): href is string => Boolean(href?.trim())) ?? null
  )
}
