'use client'

import { EmptyState } from '@/client/components/EmptyState'
import { PersonListing } from '@/client/people/PersonListing'
import {
  type DirectoryPerson,
  filterPeopleDirectory,
  type PeopleDirectoryFilters,
  type PeopleDirectorySection,
} from '@/shared/people/directory'
import type { PeopleDirectoryFilterOptions } from '@/shared/people/filters'
import { PeopleFilters } from './PeopleFilters'
import { usePeopleDirectoryFilters } from './usePeopleDirectoryFilters'

const initialViewportPeopleListingImageCount = 6

/** Displays the Website Roster using the filters committed in the URL. */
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

/** Marks just the first screen of portraits in section order. */
function prioritySlugs(sections: PeopleDirectorySection[]) {
  const slugs = new Set<string>()

  // Slugs are unique in the validated roster. Stop at the sixth listing.
  for (const section of sections) {
    for (const { slug } of section.people) {
      slugs.add(slug)
      if (slugs.size === initialViewportPeopleListingImageCount) return slugs
    }
  }

  return slugs
}

/** Shows populated sections or announces that the filters have no matches. */
function PeopleResults({ sections }: { sections: PeopleDirectorySection[] }) {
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

  // All sections share the same limit on high-priority portraits.
  const highPriorityListingSlugs = prioritySlugs(sections)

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

/** Links each listing to its profile and sets portrait priority. */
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
