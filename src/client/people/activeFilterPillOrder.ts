import {
  getPeopleActiveFilterPills,
  type PeopleActiveFilterPill,
  type PeopleDirectoryFilters,
} from '../../shared/people/directory.ts'

export type PeopleActiveFilterPillKey = PeopleActiveFilterPill['key']

/** Keeps active filters in place and appends newly selected filters. */
export function getNextPeopleActiveFilterPillOrder(
  currentOrder: readonly PeopleActiveFilterPillKey[],
  nextFilters: PeopleDirectoryFilters,
): PeopleActiveFilterPillKey[] {
  const nextKeys = getPeopleActiveFilterPills(nextFilters).map(
    (pill) => pill.key,
  )

  // Track keys so changing a selection keeps its position in the row.
  const nextKeySet = new Set(nextKeys)
  const preservedKeys = currentOrder.filter((key) => nextKeySet.has(key))
  const preservedKeySet = new Set(preservedKeys)
  const newKeys = nextKeys.filter((key) => !preservedKeySet.has(key))

  return [...preservedKeys, ...newKeys]
}

/** Orders pills by selection time, placing any unrecorded ones last. */
export function orderPeopleActiveFilterPills(
  pills: readonly PeopleActiveFilterPill[],
  order: readonly PeopleActiveFilterPillKey[],
): PeopleActiveFilterPill[] {
  const pillsByKey = new Map(pills.map((pill) => [pill.key, pill]))
  const orderedPills = order.flatMap((key) => {
    const pill = pillsByKey.get(key)

    return pill ? [pill] : []
  })

  // A shared URL can supply active filters before any selections are recorded.
  const orderedKeySet = new Set(orderedPills.map((pill) => pill.key))
  const unorderedPills = pills.filter((pill) => !orderedKeySet.has(pill.key))

  return [...orderedPills, ...unorderedPills]
}
