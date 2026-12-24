import { useCallback, useEffect, useRef, useState } from 'react'
import { allFilterValue } from '@/shared/filters'
import {
  getPeopleActiveFilterPills,
  type PeopleActiveFilterPill,
  type PeopleDirectoryFilters,
} from '@/shared/people/directory'
import {
  buildPeopleDirectoryUrl,
  type PeopleDirectoryFilterOptions,
  parsePeopleDirectoryFilters,
} from '@/shared/people/filters'
import { orderPeopleActiveFilterPills } from './activeFilterPillOrder'

/** Supplies the form reference and actions for changing individual filters. */
function usePeopleFilterActions(
  filters: PeopleDirectoryFilters,
  commitFilters: (filters: PeopleDirectoryFilters) => void,
) {
  // History navigation can reset the form without observing every keystroke.
  const searchForm = useRef<HTMLFormElement>(null)

  /** Commits one changed value while preserving the other selections. */
  function updateFilter(key: PeopleActiveFilterPill['key'], value: string) {
    // Only the field the visitor edited needs a new value.
    commitFilters({ ...filters, [key]: value })
  }

  /** Removes one filter and discards the draft when clearing a name. */
  function clearPeopleFilter(key: PeopleActiveFilterPill['key']) {
    // An empty name and the All option both return their field to its default.
    updateFilter(key, key === 'query' ? '' : allFilterValue)
    if (key === 'query') {
      searchForm.current?.reset()
    }
  }

  return {
    searchForm,
    updateFilter,
    clearPeopleFilter,
  }
}

/** Keeps committed filters, active pills and browser history in sync. */
export function usePeopleDirectoryFilters(
  options: PeopleDirectoryFilterOptions,
  initialFilters: PeopleDirectoryFilters,
) {
  // A shared link supplies the initial choices as well as their visible order.
  const [{ filters, activeFilterPills }, setDirectory] = useState(() => ({
    filters: initialFilters,
    activeFilterPills: getPeopleActiveFilterPills(initialFilters),
  }))

  /** Applies one selection or history entry to both the roster and its controls. */
  const applyFilters = useCallback((nextFilters: PeopleDirectoryFilters) => {
    // Start from the last committed row even when several changes arrive together.
    setDirectory((previous) => ({
      filters: nextFilters,
      activeFilterPills: orderPeopleActiveFilterPills(
        previous.activeFilterPills,
        nextFilters,
      ),
    }))
  }, [])

  /** Adds the visitor's selection to history and applies it to the results. */
  function commitFilters(nextFilters: PeopleDirectoryFilters) {
    // Only a deliberate change should create a new Back button destination.
    window.history.pushState(
      null,
      '',
      buildPeopleDirectoryUrl(new URL(window.location.href), nextFilters),
    )
    applyFilters(nextFilters)
  }

  const actions = usePeopleFilterActions(filters, commitFilters)
  const { searchForm } = actions

  useEffect(() => {
    /** Restores the shared URL on Back or Forward without adding a new entry. */
    function restoreFromLocation() {
      // A draft belongs to the page the visitor just left.
      const url = new URL(window.location.href)
      applyFilters(parsePeopleDirectoryFilters(url, options))
      searchForm.current?.reset()
    }

    window.addEventListener('popstate', restoreFromLocation)
    return () => window.removeEventListener('popstate', restoreFromLocation)
  }, [options, searchForm, applyFilters])

  return { filters, options, activeFilterPills, ...actions }
}

export type PeopleDirectoryControls = ReturnType<
  typeof usePeopleDirectoryFilters
>
