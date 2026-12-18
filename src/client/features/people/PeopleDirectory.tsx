'use client'

import { PersonListing } from '@/client/components/cards/PersonListing'
import { EmptyState } from '@/client/components/primitives/EmptyState'
import {
  type DirectoryPerson,
  filterPeopleDirectory,
  type PeopleDirectoryFilters,
  type PeopleDirectorySection,
} from '@/shared/domain/people'
import type { PeopleDirectoryFilterOptions } from '@/shared/domain/peopleFilterUrl'
import { PeopleFilters } from './PeopleFilters'
import { usePeopleDirectoryFilters } from './usePeopleDirectoryFilters'

const initialViewportPeopleListingImageCount = 6

export function PeopleDirectory({
  people,
  options,
  initialFilters,
}: {
  people: DirectoryPerson[]
  options: PeopleDirectoryFilterOptions
  initialFilters: PeopleDirectoryFilters
}) {
  const controls = usePeopleDirectoryFilters(options, initialFilters)
  const directory = filterPeopleDirectory(people, controls.filters)
  return (
    <section className="section-band page-content people-page-content">
      <h1 className="visually-hidden">Our People</h1>
      <PeopleFilters controls={controls} />
      <PeopleResults sections={directory.sections} />
    </section>
  )
}

function PeopleResults({ sections }: { sections: PeopleDirectorySection[] }) {
  const highPriorityListingSlugs = new Set(
    sections
      .flatMap((section) => section.people)
      .slice(0, initialViewportPeopleListingImageCount)
      .map((listing) => listing.slug),
  )
  if (sections.length === 0) {
    return (
      <div
        id="people-results"
        role="status"
        aria-atomic="true"
        aria-live="polite"
      >
        <EmptyState message="No people match the selected filters." />
      </div>
    )
  }
  return (
    <div className="people-directory" id="people-results">
      {sections.map((section) => (
        <section className="people-section" key={section.title}>
          <h2>{section.label}</h2>
          <PersonListingGrid
            highPriorityListingSlugs={highPriorityListingSlugs}
            people={section.people}
          />
        </section>
      ))}
    </div>
  )
}

function PersonListingGrid({
  highPriorityListingSlugs,
  people,
}: {
  highPriorityListingSlugs: Set<string>
  people: PeopleDirectorySection['people']
}) {
  return (
    <div className="person-listing-grid">
      {people.map((listing) => (
        <PersonListing
          key={listing.slug}
          imagePriority={
            highPriorityListingSlugs.has(listing.slug) ? 'high' : 'auto'
          }
          profileHref={`/people/${listing.slug}`}
          listing={listing}
        />
      ))}
    </div>
  )
}
