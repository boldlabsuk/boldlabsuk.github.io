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
import {
  getNextPeopleActiveFilterPillOrder,
  orderPeopleActiveFilterPills,
  type PeopleActiveFilterPillKey,
} from './activeFilterPillOrder'

const filterActionRowTransitionMs = 180

/** Tracks the row transitions and cancels pending work on unmount. */
function useFilterActionRowTimers() {
  const closeTimerRef = useRef<number | null>(null)
  const openFrameRef = useRef<number | null>(null)

  /** Cancels either transition when a new selection interrupts it. */
  const clearTimers = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    if (openFrameRef.current !== null) {
      window.cancelAnimationFrame(openFrameRef.current)
      openFrameRef.current = null
    }
  }, [])
  useEffect(() => clearTimers, [clearTimers])

  return { closeTimerRef, openFrameRef, clearTimers }
}

/** Shows the initial filters and animates the row as selections change. */
function useFilterActionRow(hasActiveFilters: boolean) {
  const [isMounted, setIsMounted] = useState(hasActiveFilters)
  const [isOpen, setIsOpen] = useState(hasActiveFilters)
  const { closeTimerRef, openFrameRef, clearTimers } =
    useFilterActionRowTimers()

  /** Opens the row for active filters and closes it after the last removal. */
  const updateFilterActionRow = useCallback(
    (nextFilters: PeopleDirectoryFilters) => {
      clearTimers()

      // Leave the row in the DOM long enough for the closing animation.
      if (getPeopleActiveFilterPills(nextFilters).length === 0) {
        setIsOpen(false)
        closeTimerRef.current = window.setTimeout(() => {
          closeTimerRef.current = null
          setIsMounted(false)
        }, filterActionRowTransitionMs)
        return
      }

      if (isMounted) {
        setIsOpen(true)
        return
      }

      // Mount the closed row before opening it on the next frame.
      setIsMounted(true)
      setIsOpen(false)
      openFrameRef.current = window.requestAnimationFrame(() => {
        openFrameRef.current = null
        setIsOpen(true)
      })
    },
    [clearTimers, closeTimerRef, openFrameRef, isMounted],
  )

  return { isMounted, isOpen, updateFilterActionRow }
}

/** Restores filters on Back and Forward using the available roster options. */
function useRestorePeopleDirectoryFilters(
  options: PeopleDirectoryFilterOptions,
  restoreFilters: (filters: PeopleDirectoryFilters) => void,
) {
  useEffect(() => {
    /** Reads the URL of the history entry the browser just activated. */
    function restoreFromLocation() {
      restoreFilters(
        parsePeopleDirectoryFilters(new URL(window.location.href), options),
      )
    }

    window.addEventListener('popstate', restoreFromLocation)
    return () => window.removeEventListener('popstate', restoreFromLocation)
  }, [restoreFilters, options])
}

/** Supplies the form reference and actions for changing individual filters. */
function usePeopleFilterActions(
  filters: PeopleDirectoryFilters,
  commitFilters: (filters: PeopleDirectoryFilters) => void,
) {
  // History navigation can reset the form without observing every keystroke.
  const searchForm = useRef<HTMLFormElement>(null)

  /** Commits one changed value while preserving the other selections. */
  function updateFilter(key: PeopleActiveFilterPill['key'], value: string) {
    commitFilters({ ...filters, [key]: value })
  }

  /** Removes one filter and discards the draft when clearing a name. */
  function clearPeopleFilter(key: PeopleActiveFilterPill['key']) {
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
  const [filters, setFilters] = useState(initialFilters)
  const [pillOrder, setPillOrder] = useState<PeopleActiveFilterPillKey[]>([])
  const activeFilterPills = orderPeopleActiveFilterPills(
    getPeopleActiveFilterPills(filters),
    pillOrder,
  )
  const { isMounted, isOpen, updateFilterActionRow } = useFilterActionRow(
    activeFilterPills.length > 0,
  )

  /** Updates pill order and visibility for selections and history changes. */
  const updateActiveFilterControls = useCallback(
    (nextFilters: PeopleDirectoryFilters) => {
      setPillOrder((currentOrder) =>
        getNextPeopleActiveFilterPillOrder(currentOrder, nextFilters),
      )
      updateFilterActionRow(nextFilters)
    },
    [updateFilterActionRow],
  )

  /** Adds the visitor's selection to history and applies it to the results. */
  function commitFilters(nextFilters: PeopleDirectoryFilters) {
    updateActiveFilterControls(nextFilters)
    window.history.pushState(
      null,
      '',
      buildPeopleDirectoryUrl(new URL(window.location.href), nextFilters),
    )
    setFilters(nextFilters)
  }

  const actions = usePeopleFilterActions(filters, commitFilters)
  const { searchForm } = actions

  /** Restores the current entry and clears the draft without adding a URL. */
  const restoreFilters = useCallback(
    (nextFilters: PeopleDirectoryFilters) => {
      updateActiveFilterControls(nextFilters)
      setFilters(nextFilters)
      searchForm.current?.reset()
    },
    [searchForm, updateActiveFilterControls],
  )
  useRestorePeopleDirectoryFilters(options, restoreFilters)

  return { filters, options, activeFilterPills, isMounted, isOpen, ...actions }
}

export type PeopleDirectoryControls = ReturnType<
  typeof usePeopleDirectoryFilters
>
