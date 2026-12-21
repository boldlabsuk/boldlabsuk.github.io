import assert from 'node:assert/strict'
import test from 'node:test'
import {
  filterPeopleDirectory,
  getPeopleFilterOptions,
  peopleSectionOrder,
} from '../../src/shared/people/directory.ts'
import { normalizePeopleText } from '../../src/shared/people/sections.ts'
import { emptyFilters, people } from '../fixtures/people-directory.mjs'

test('Filter options preserve the published PI order before other supervisors', () => {
  assert.deepEqual(getPeopleFilterOptions(people), {
    sections: peopleSectionOrder,
    areas: ['AI Agents', 'Human-AI Interaction', 'Robotics'],
    affiliations: ['Imperial', 'UCL', 'Oxford'],
    supervisors: ['Kim Märk', 'Alex Ren', 'Sam Cook'],
  })
})

test('Only represented areas appear, with new labels listed once after canonical areas', () => {
  const profiles = [
    { ...people[0], researchAreas: ['AI Evaluations', 'New Area'] },
    {
      ...people[1],
      researchAreas: ['Another Area', 'New Area', 'AI Safety & Governance'],
    },
  ]
  assert.deepEqual(getPeopleFilterOptions(profiles).areas, [
    'AI Safety & Governance',
    'AI Evaluations',
    'Another Area',
    'New Area',
  ])
})

test('Name search handles case, accents and decomposed Unicode without changing display names', () => {
  assert.equal(normalizePeopleText('JOÃO'), 'joao')
  assert.equal(normalizePeopleText('JOA\u0303O'), 'joao')
  const filters = { ...emptyFilters, query: '   MARK  ' }
  const { sections } = filterPeopleDirectory(people, filters)
  assert.deepEqual(
    sections.flatMap(({ people }) => people.map((p) => p.name)),
    ['Kim Märk'],
  )
  assert.equal(filters.query, '   MARK  ')
})

test('Only public names are searchable', () => {
  for (const query of ['Imperial', 'Robotics', 'Principal Investigator']) {
    const directory = filterPeopleDirectory(people, { ...emptyFilters, query })
    assert.equal(directory.visiblePeopleCount, 0, query)
  }
})

test('Selecting a PI keeps that supervisor visible alongside matching supervisees', () => {
  const filters = {
    query: 'Avery',
    section: 'Associate Members',
    affiliation: 'UCL',
    area: 'AI Agents',
    supervisor: ' Kim Märk ',
  }
  const { sections, visiblePeopleCount } = filterPeopleDirectory(
    people,
    filters,
  )
  assert.equal(visiblePeopleCount, 2)
  assert.deepEqual(
    sections.map(({ title, people }) => [title, people.map((p) => p.slug)]),
    [
      ['Principal Investigator', ['kim-mark']],
      ['Associate Members', ['avery-noel']],
    ],
  )

  // Each mismatch removes the supervisee while the selected PI stays visible.
  for (const mismatch of [
    { query: 'unmatched' },
    { section: 'Postdoc' },
    { affiliation: 'Oxford' },
    { area: 'Robotics' },
  ]) {
    const result = filterPeopleDirectory(people, { ...filters, ...mismatch })
    assert.equal(result.visiblePeopleCount, 1)
    assert.equal(result.sections[0].people[0].slug, 'kim-mark')
  }
})

test('An adjunct supervisor filter includes co-supervised students without adding the supervisor', () => {
  const result = filterPeopleDirectory(people, {
    ...emptyFilters,
    supervisor: 'Sam Cook',
  })
  const slugs = result.sections.flatMap(({ people }) =>
    people.map((p) => p.slug),
  )
  assert.equal(result.visiblePeopleCount, 2)
  assert.deepEqual(slugs, ['zoe-xu', 'bea-chen'])
})
