import assert from 'node:assert/strict'
import test from 'node:test'
import {
  filterPeopleDirectory,
  getPeopleFilterOptions,
  peopleSectionOrder,
} from '../../src/shared/people/directory.ts'
import {
  canonicalPeopleResearchAreas,
  normalizePeopleText,
} from '../../src/shared/people/sections.ts'
import { emptyFilters, people } from '../fixtures/website-roster.mjs'

test('Filter options preserve the published PI order before other supervisors', () => {
  assert.deepEqual(getPeopleFilterOptions(people), {
    sections: peopleSectionOrder,
    areas: canonicalPeopleResearchAreas,
    affiliations: ['Imperial', 'UCL', 'Oxford'],
    supervisors: [
      'Jakob Foerster',
      'Tim Rocktäschel',
      'Ani Calinescu',
      'Antoine Cully',
      'Laura Toni',
      'Shimon Whiteson',
    ],
  })
})

test('Only represented areas appear, with new labels listed once after canonical areas', () => {
  const profiles = [
    { ...people[0], researchAreas: ['Robotics', 'New Area', 'AI Agents'] },
    { ...people[1], researchAreas: ['Another Area', 'New Area'] },
  ]
  assert.deepEqual(getPeopleFilterOptions(profiles).areas, [
    'AI Agents',
    'Robotics',
    'Another Area',
    'New Area',
  ])
})

test('Name search handles case, accents and decomposed Unicode without changing display names', () => {
  assert.equal(normalizePeopleText('JOÃO'), 'joao')
  assert.equal(normalizePeopleText('JOA\u0303O'), 'joao')
  const filters = { ...emptyFilters, query: '   ROCKTASCHEL  ' }
  const { sections } = filterPeopleDirectory(people, filters)
  assert.deepEqual(
    sections.flatMap(({ people }) => people.map((p) => p.name)),
    ['Tim Rocktäschel'],
  )
  assert.equal(filters.query, '   ROCKTASCHEL  ')
})

test('Only public names are searchable', () => {
  for (const query of ['Imperial', 'Robotics', 'Principal Investigator']) {
    const directory = filterPeopleDirectory(people, { ...emptyFilters, query })
    assert.equal(directory.visiblePeopleCount, 0, query)
  }
})

test('Selecting a PI keeps that supervisor visible alongside matching supervisees', () => {
  const filters = {
    query: 'Davide',
    section: 'Associate Members',
    affiliation: 'UCL',
    area: 'AI Agents',
    supervisor: ' Tim Rocktäschel ',
  }
  const { sections, visiblePeopleCount } = filterPeopleDirectory(
    people,
    filters,
  )
  assert.equal(visiblePeopleCount, 2)
  assert.deepEqual(
    sections.map(({ title, people }) => [title, people.map((p) => p.slug)]),
    [
      ['Principal Investigator', ['tim-rocktaschel']],
      ['Associate Members', ['davide-paglieri']],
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
    assert.equal(result.sections[0].people[0].slug, 'tim-rocktaschel')
  }
})

test('An adjunct supervisor filter includes co-supervised students without adding the supervisor', () => {
  const result = filterPeopleDirectory(people, {
    ...emptyFilters,
    supervisor: 'Shimon Whiteson',
  })
  const slugs = result.sections.flatMap(({ people }) =>
    people.map((p) => p.slug),
  )
  assert.equal(result.visiblePeopleCount, 12)
  assert.ok(slugs.includes('ravi-hammond'))
  assert.ok(!slugs.includes('shimon-whiteson'))
  assert.deepEqual(
    slugs,
    people
      .filter((p) => p.supervisors?.includes('Shimon Whiteson'))
      .map((p) => p.slug),
  )
})
