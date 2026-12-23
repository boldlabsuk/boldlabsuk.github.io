import { faMagnifyingGlass, faXmark } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { type FormEvent, type MouseEvent, useState } from 'react'
import { SelectFilter } from '@/client/components/SelectFilter'
import { allFilterValue } from '@/shared/filters'
import {
  getPeopleSectionFilterLabel,
  type PeopleActiveFilterPill,
} from '@/shared/people/directory'
import type { PeopleDirectoryControls } from './usePeopleDirectoryFilters'

type ControlsProps = { controls: PeopleDirectoryControls }

/** Identifies the control that owns a filter, including the name search. */
function filterControlId(key: PeopleActiveFilterPill['key']) {
  // Only the search field uses a different name from its filter key.
  return key === 'query' ? 'people-search' : `people-${key}`
}

/** Returns keyboard users to the field before its action button disappears. */
function restoreFilterFocus(
  event: MouseEvent<HTMLButtonElement>,
  key: PeopleActiveFilterPill['key'],
) {
  // Keyboard clicks have no pointer count. Leave taps alone to avoid reopening the keyboard.
  if (event.detail === 0) {
    document.getElementById(filterControlId(key))?.focus()
  }
}

/** Combines the name search, roster choices and removable active filters. */
export function PeopleFilters({ controls }: ControlsProps) {
  // Keep the fields in the same reading order as their keyboard stops.
  return (
    <section
      className="filter-panel people-filter-panel"
      aria-label="People filters"
    >
      <PeopleNameSearch controls={controls} />
      <PeopleSelectFilters controls={controls} />
      <PeopleActiveFilters controls={controls} />
    </section>
  )
}

// The button and its accessible name stay the same as the visitor types.
const nameSearchButton = (
  <button
    className="people-name-search-submit"
    type="submit"
    aria-label="Search by name"
    onClick={(event) => restoreFilterFocus(event, 'query')}
  >
    <FontAwesomeIcon
      icon={faMagnifyingGlass}
      aria-hidden="true"
      focusable="false"
    />
  </button>
)

/** Keeps edits local until the visitor submits a nonblank name. */
function PeopleNameSearch({ controls }: ControlsProps) {
  const [draftQuery, setDraftQuery] = useState('')
  const trimmedQuery = draftQuery.trim()

  /** Updates the name filter without navigating away or clearing selections. */
  function submitNameSearch(event: FormEvent<HTMLFormElement>) {
    // The directory owns the URL, so the form can stay on this page.
    event.preventDefault()
    if (trimmedQuery) controls.updateFilter('query', trimmedQuery)
    setDraftQuery('')
  }

  // Keep the input as typed, but offer submission only for a nonblank name.
  return (
    <search className="search-input people-name-search">
      <form
        ref={controls.searchForm}
        onReset={() => setDraftQuery('')}
        action="/people"
        method="get"
        onSubmit={submitNameSearch}
      >
        <label htmlFor={filterControlId('query')}>
          <span>Search by name</span>
        </label>
        <div className="people-name-search-control">
          <input
            id={filterControlId('query')}
            name="q"
            type="search"
            value={draftQuery}
            placeholder="Search people"
            onChange={(event) => setDraftQuery(event.target.value)}
          />
          {trimmedQuery && nameSearchButton}
        </div>
      </form>
    </search>
  )
}

/** Shows the directory choices in display order with an All option for each. */
function PeopleSelectFilters({ controls }: ControlsProps) {
  const { options } = controls
  const selectFilters = [
    {
      key: 'section',
      label: 'Role',
      options: options.sections,
      getLabel: getPeopleSectionFilterLabel,
    },
    {
      key: 'supervisor',
      label: 'Supervisor',
      options: options.supervisors,
    },
    { key: 'area', label: 'Research area', options: options.areas },
    {
      key: 'affiliation',
      label: 'Affiliation',
      options: options.affiliations,
    },
  ] as const

  // Each native select keeps its own keyboard and touch behaviour.
  return selectFilters.map((filter) => (
    <SelectFilter
      key={filter.key}
      id={filterControlId(filter.key)}
      label={filter.label}
      value={controls.filters[filter.key] ?? allFilterValue}
      options={[allFilterValue, ...filter.options]}
      getLabel={'getLabel' in filter ? filter.getLabel : undefined}
      onChange={(value) => controls.updateFilter(filter.key, value)}
    />
  ))
}

/** Shows the committed choices in the same update as the matching people. */
function PeopleActiveFilters({ controls }: ControlsProps) {
  // Removing the last choice also removes the row and its grid gap.
  if (controls.activeFilterPills.length === 0) return null

  return (
    <fieldset
      className="people-active-filter-pills"
      aria-label="Active people filters"
    >
      {controls.activeFilterPills.map((pill) => (
        <PeopleFilterPill key={pill.key} pill={pill} controls={controls} />
      ))}
    </fieldset>
  )
}

/** Offers a labelled removal button for one filter. */
function PeopleFilterPill({
  pill,
  controls,
}: ControlsProps & { pill: PeopleActiveFilterPill }) {
  /** Hands focus back while the removal button is still mounted. */
  function removeFilter(event: MouseEvent<HTMLButtonElement>) {
    // Keep the action and the focus change together for every filter.
    restoreFilterFocus(event, pill.key)
    controls.clearPeopleFilter(pill.key)
  }

  // Make the whole pill a single target, including its close icon.
  return (
    <button
      className="people-active-filter-pill"
      type="button"
      aria-label={pill.removeLabel}
      onClick={removeFilter}
    >
      <span>{pill.displayLabel}</span>
      <FontAwesomeIcon icon={faXmark} aria-hidden="true" focusable="false" />
    </button>
  )
}
