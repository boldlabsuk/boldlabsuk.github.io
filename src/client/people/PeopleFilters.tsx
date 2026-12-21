import { faMagnifyingGlass, faXmark } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { type FormEvent, useState } from 'react'
import { SelectFilter } from '@/client/components/SelectFilter'
import { allFilterValue } from '@/shared/filters'
import {
  getPeopleSectionFilterLabel,
  type PeopleActiveFilterPill,
} from '@/shared/people/directory'
import type { PeopleDirectoryControls } from './usePeopleDirectoryFilters'

type ControlsProps = { controls: PeopleDirectoryControls }

/** Combines the name search, roster choices and removable active filters. */
export function PeopleFilters({ controls }: ControlsProps) {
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
        <label htmlFor="people-search">
          <span>Search by name</span>
        </label>
        <div
          className={
            trimmedQuery
              ? 'people-name-search-control has-submit'
              : 'people-name-search-control'
          }
        >
          <input
            id="people-search"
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

  return selectFilters.map((filter) => (
    <SelectFilter
      key={filter.key}
      id={`people-${filter.key}`}
      label={filter.label}
      value={controls.filters[filter.key] ?? allFilterValue}
      options={[allFilterValue, ...filter.options]}
      getLabel={'getLabel' in filter ? filter.getLabel : undefined}
      onChange={(value) => controls.updateFilter(filter.key, value)}
    />
  ))
}

/** Keeps the active filter row mounted until its closing transition ends. */
function PeopleActiveFilters({ controls }: ControlsProps) {
  const { isMounted, isOpen, activeFilterPills } = controls

  if (!isMounted) {
    return null
  }

  return (
    <div
      className={
        isOpen
          ? 'people-filter-actions is-open'
          : 'people-filter-actions is-closed'
      }
      aria-hidden={!isOpen}
    >
      <div className="people-filter-actions-inner">
        <fieldset
          className="people-active-filter-pills"
          aria-label="Active people filters"
        >
          {activeFilterPills.map((pill) => (
            <PeopleFilterPill key={pill.key} pill={pill} controls={controls} />
          ))}
        </fieldset>
      </div>
    </div>
  )
}

/** Offers a labelled removal button for one filter while the row is open. */
function PeopleFilterPill({
  pill,
  controls,
}: ControlsProps & { pill: PeopleActiveFilterPill }) {
  return (
    <button
      className="people-active-filter-pill"
      type="button"
      aria-label={pill.removeLabel}
      disabled={!controls.isOpen}
      onClick={() => controls.clearPeopleFilter(pill.key)}
    >
      <span className="people-active-filter-pill-text">
        {pill.displayLabel}
      </span>
      <span className="people-active-filter-pill-remove" aria-hidden="true">
        <FontAwesomeIcon icon={faXmark} aria-hidden="true" focusable="false" />
      </span>
    </button>
  )
}
