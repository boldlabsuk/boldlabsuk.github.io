import {
  getPeopleActiveFilterPills,
  type PeopleActiveFilterPill,
  type PeopleDirectoryFilters,
} from '../../shared/people/directory.ts'

/** Keeps existing choices in place and appends new ones in directory order. */
export function orderPeopleActiveFilterPills(
  previous: readonly PeopleActiveFilterPill[],
  filters: PeopleDirectoryFilters,
): PeopleActiveFilterPill[] {
  const pills = getPeopleActiveFilterPills(filters)
  if (previous.length === 0 || pills.length < 2) return pills

  // Match by key so changing a value updates its label in the same position.
  const remaining = new Map<
    PeopleActiveFilterPill['key'],
    PeopleActiveFilterPill
  >()
  for (const pill of pills) remaining.set(pill.key, pill)

  // Reuse the fresh list. The map retains the original order of new choices.
  let index = 0
  for (const { key } of previous) {
    const pill = remaining.get(key)
    if (pill) {
      pills[index++] = pill
      remaining.delete(key)
    }
  }
  for (const pill of remaining.values()) pills[index++] = pill
  return pills
}
