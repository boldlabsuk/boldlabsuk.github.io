export const allFilterValue = 'All'

/** Returns a new list of distinct filter values in locale order. */
export function unique(values: string[]) {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b))
}
