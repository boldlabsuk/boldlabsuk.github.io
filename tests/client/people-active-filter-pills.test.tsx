import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getNextPeopleActiveFilterPillOrder,
  orderPeopleActiveFilterPills,
  type PeopleActiveFilterPillKey,
} from '../../src/client/people/activeFilterPillOrder.ts'
import { allFilterValue } from '../../src/shared/filters.ts'
import { getPeopleActiveFilterPills } from '../../src/shared/people/directory.ts'

const emptyFilters = {
  query: '',
  section: allFilterValue,
  area: allFilterValue,
  affiliation: allFilterValue,
  supervisor: allFilterValue,
}

test('People active filter pills omit inactive All filters and trim name search', () => {
  assert.deepEqual(getPeopleActiveFilterPills(emptyFilters), [])
  assert.deepEqual(
    getPeopleActiveFilterPills({
      ...emptyFilters,
      query: '  Alex  ',
    }),
    [
      {
        key: 'query',
        label: 'Name',
        value: 'Alex',
        displayLabel: 'Alex',
        removeLabel: 'Remove name filter: Alex',
      },
    ],
  )
})

test('People active filter pills map People Section values to public plural labels', () => {
  assert.deepEqual(
    getPeopleActiveFilterPills({
      ...emptyFilters,
      section: 'PhD Student',
    }),
    [
      {
        key: 'section',
        label: 'Role',
        value: 'PhD Students',
        displayLabel: 'PhD Students',
        removeLabel: 'Remove role filter: PhD Students',
      },
    ],
  )
})

test('People active filter pills include metadata for every active filter', () => {
  const activePills = getPeopleActiveFilterPills({
    query: 'Casey',
    section: 'Research Engineers',
    area: 'Evaluation',
    affiliation: 'BOLD Lab',
    supervisor: 'Kim Märk',
  })

  assert.deepEqual(
    Object.fromEntries(activePills.map((pill) => [pill.key, pill])),
    {
      query: {
        key: 'query',
        label: 'Name',
        value: 'Casey',
        displayLabel: 'Casey',
        removeLabel: 'Remove name filter: Casey',
      },
      section: {
        key: 'section',
        label: 'Role',
        value: 'Research Engineers',
        displayLabel: 'Research Engineers',
        removeLabel: 'Remove role filter: Research Engineers',
      },
      area: {
        key: 'area',
        label: 'Area',
        value: 'Evaluation',
        displayLabel: 'Evaluation',
        removeLabel: 'Remove area filter: Evaluation',
      },
      affiliation: {
        key: 'affiliation',
        label: 'Affiliation',
        value: 'BOLD Lab',
        displayLabel: 'BOLD Lab',
        removeLabel: 'Remove affiliation filter: BOLD Lab',
      },
      supervisor: {
        key: 'supervisor',
        label: 'Supervisor',
        value: 'Kim Märk',
        displayLabel: 'Kim Märk',
        removeLabel: 'Remove supervisor filter: Kim Märk',
      },
    },
  )
})

/** Apply a visitor's edits one at a time so the activation order survives changes. */
function editFilters(...changes: Partial<typeof emptyFilters>[]) {
  let filters = emptyFilters
  let order: PeopleActiveFilterPillKey[] = []
  for (const change of changes) {
    filters = { ...filters, ...change }
    order = getNextPeopleActiveFilterPillOrder(order, filters)
  }
  const pills = orderPeopleActiveFilterPills(
    getPeopleActiveFilterPills(filters),
    order,
  )
  return { order, pills }
}

test('People active filter pills render in activation order', () => {
  const { pills } = editFilters(
    { affiliation: 'BOLD Lab' },
    { query: 'Casey' },
    { section: 'PhD Student' },
  )
  assert.deepEqual(
    pills.map((pill) => pill.key),
    ['affiliation', 'query', 'section'],
  )
})

test('People active filter pills keep position when active values change', () => {
  const { pills } = editFilters(
    { affiliation: 'BOLD Lab' },
    { query: 'Casey' },
    { query: 'Alex' },
  )
  assert.deepEqual(
    pills.map((pill) => [pill.key, pill.value]),
    [
      ['affiliation', 'BOLD Lab'],
      ['query', 'Alex'],
    ],
  )
})

test('People active filter pills remove cleared filters from activation order', () => {
  const { order } = editFilters(
    { affiliation: 'BOLD Lab' },
    { query: 'Casey' },
    { query: '' },
  )
  assert.deepEqual(order, ['affiliation'])
})

test('People active filter pills append removed filters when re-added', () => {
  const { pills } = editFilters(
    { affiliation: 'BOLD Lab' },
    { query: 'Casey' },
    { section: 'PhD Student' },
    { query: '' },
    { query: 'Alex' },
  )
  assert.deepEqual(
    pills.map((pill) => pill.key),
    ['affiliation', 'section', 'query'],
  )
})
