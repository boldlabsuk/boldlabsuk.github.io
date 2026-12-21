import { allFilterValue } from '../filters.ts'
import type { PeopleDirectoryFilters } from './directory.ts'

export type PeopleDirectoryFilterOptions = {
  sections: readonly string[]
  supervisors: readonly string[]
  areas: readonly string[]
  affiliations: readonly string[]
}

/** Restores a name and any still-available filter selections from a URL. */
export function parsePeopleDirectoryFilters(
  url: Pick<URL, 'searchParams'>,
  options: PeopleDirectoryFilterOptions,
): PeopleDirectoryFilters {
  return {
    query: url.searchParams.get('q')?.trim() ?? '',
    section: readFilterValue(url.searchParams, 'section', options.sections),
    supervisor: readFilterValue(
      url.searchParams,
      'supervisor',
      options.supervisors,
    ),
    area: readFilterValue(url.searchParams, 'area', options.areas),
    affiliation: readFilterValue(
      url.searchParams,
      'affiliation',
      options.affiliations,
    ),
  }
}

/** Returns a new shareable URL preserving unrelated parameters and the hash. */
export function buildPeopleDirectoryUrl(
  currentUrl: URL,
  filters: PeopleDirectoryFilters,
) {
  const nextUrl = new URL(currentUrl)
  const filterEntries = [
    ['q', filters.query],
    ['section', filters.section],
    ['supervisor', filters.supervisor],
    ['area', filters.area],
    ['affiliation', filters.affiliation],
  ] as const

  // Replace duplicate or stale values with one entry per active filter.
  for (const [key] of filterEntries) {
    nextUrl.searchParams.delete(key)
  }

  // "All" can be a name even though it clears each select filter.
  for (const [key, rawValue] of filterEntries) {
    const value = rawValue.trim()

    if (value && (key === 'q' || value !== allFilterValue)) {
      nextUrl.searchParams.append(key, value)
    }
  }

  return nextUrl
}

/** Falls back to All for missing or unrecognised selections. */
function readFilterValue(
  searchParams: URLSearchParams,
  key: string,
  validValues: readonly string[],
) {
  const value = searchParams.get(key)?.trim()

  return value && validValues.includes(value) ? value : allFilterValue
}
