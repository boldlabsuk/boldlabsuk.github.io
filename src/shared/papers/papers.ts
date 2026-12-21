import { allFilterValue, unique } from '../filters.ts'
import type { Paper, PaperType } from './content.ts'
import { papers, paperTypeLabels } from './content.ts'

export type PaperFilters = {
  query: string
  year: string
  area: string
  paperType: PaperType | typeof allFilterValue
  venue: string
  author: string
}

// Newer papers come first. Within a year, dated papers precede undated ones.
export const sortedPapers = [...papers].sort((a, b) => {
  if (a.year !== b.year) {
    return b.year - a.year
  }

  return (b.date ?? '').localeCompare(a.date ?? '')
})

/** Returns up to the requested number of featured papers, newest first. */
export function getFeaturedPapers(limit = 3) {
  return sortedPapers.filter((paper) => paper.featured).slice(0, limit)
}

/** Lists distinct archive values and every supported paper type. */
export function getPaperFilterOptions() {
  return {
    years: unique(sortedPapers.map((paper) => String(paper.year))),
    areas: unique(sortedPapers.flatMap((paper) => paper.researchAreas)),
    venues: unique(
      sortedPapers.flatMap((paper) => (paper.venue ? [paper.venue] : [])),
    ),
    authors: unique(sortedPapers.flatMap((paper) => paper.authors)),
    types: Object.keys(paperTypeLabels),
  }
}

/** Returns papers matching the text and all selected filters, newest first. */
export function filterPapers({
  query,
  year,
  area,
  paperType,
  venue,
  author,
}: PaperFilters) {
  // Every candidate shares the same case-insensitive query.
  const normalizedQuery = query.trim().toLowerCase()

  return sortedPapers.filter((paper) => {
    const searchableText = [
      paper.title,
      paper.authors.join(' '),
      paper.venue ?? '',
      paper.abstract ?? '',
      paper.summary ?? '',
      ...paper.researchAreas,
    ]
      .join(' ')
      .toLowerCase()
    const matchesQuery =
      normalizedQuery.length === 0 || searchableText.includes(normalizedQuery)

    // Select filters match their published values exactly.
    const matchesYear = year === allFilterValue || String(paper.year) === year
    const matchesArea =
      area === allFilterValue ||
      paper.researchAreas.some((item) => item === area)
    const matchesType =
      paperType === allFilterValue || paper.paperType === paperType
    const matchesVenue = venue === allFilterValue || paper.venue === venue
    const matchesAuthor =
      author === allFilterValue || paper.authors.some((item) => item === author)

    return (
      matchesQuery &&
      matchesYear &&
      matchesArea &&
      matchesType &&
      matchesVenue &&
      matchesAuthor
    )
  })
}

/** Groups papers by year, keeping the original order within each year. */
export function groupPapersByYear(items: Paper[]) {
  return items.reduce<Record<string, Paper[]>>((groups, paper) => {
    const year = String(paper.year)

    // Each year owns a fresh array. Append without copying earlier entries.
    groups[year] ??= []
    groups[year].push(paper)
    return groups
  }, {})
}

/** Returns the paper URL, falling back to its PDF URL or undefined. */
export function getPrimaryPaperLink(paper: Paper) {
  return paper.links.paper ?? paper.links.pdf
}
