import assert from 'node:assert/strict'
import test from 'node:test'
import { filterPeopleDirectory } from '../../src/shared/people/directory.ts'
import { emptyFilters, people } from '../fixtures/website-roster.mjs'
import * as fixtures from '../fixtures/website-roster-directory.mjs'

test('The directory retains every published route in its original section and order', () => {
  const directory = filterPeopleDirectory(people, emptyFilters)
  assert.equal(directory.totalPeople, fixtures.expectedPublicPeopleCount)
  assert.equal(directory.visiblePeopleCount, directory.totalPeople)
  assert.deepEqual(
    Object.fromEntries(
      directory.sections.map(({ title, people }) => [
        title,
        people.map(({ slug }) => slug),
      ]),
    ),
    fixtures.expectedSlugsBySection,
  )

  // Check that the published route order still puts newer PhD cohorts first.
  const cohortYears = directory.sections
    .find(({ title }) => title === 'PhD Student')
    .people.map(({ phdStartYear }) => phdStartYear)
  assert.ok(cohortYears.every(Number.isInteger))
  assert.deepEqual(
    cohortYears,
    cohortYears.toSorted((a, b) => b - a),
  )
})

test('Public listings preserve their public website link', () => {
  const { sections } = filterPeopleDirectory(people, emptyFilters)
  const links = new Map(
    sections.flatMap((section) =>
      section.people.map((p) => [p.slug, p.links?.website]),
    ),
  )
  const expected = {
    'nathan-monette': 'https://nmonette.github.io',
    'shashank-reddy': 'https://shshnkreddy.github.io',
    'ani-calinescu': 'https://www.cs.ox.ac.uk/people/ani.calinescu',
    'shimon-whiteson': 'https://whirl.cs.ox.ac.uk',
    'ed-grefenstette': 'https://www.egrefen.com',
    'jack-parker-holder': 'https://jparkerholder.github.io',
    'roberta-raileanu': 'https://rraileanu.github.io',
    'gregory-levy': 'https://gregorylevy.github.io',
  }
  for (const [slug, href] of Object.entries(expected))
    assert.equal(links.get(slug), href, slug)
})

const filterCases = [
  [
    'accent-insensitive name',
    { query: '  JOAo  ' },
    [['Principal Investigator', ['joao-henriques']]],
  ],
  ['name in several sections', { query: 'wang' }, fixtures.expectedNameMatches],
  [
    'research area',
    { area: 'Human-AI Interaction' },
    fixtures.expectedResearchAreaMatches,
  ],
  [
    'affiliation',
    { affiliation: 'Imperial' },
    fixtures.expectedAffiliationMatches,
  ],
  [
    'section',
    { section: 'Masters Student' },
    [['Masters Student', fixtures.expectedSlugsBySection['Masters Student']]],
  ],
  ['combined filters without matches', fixtures.combinedRosterFilters, []],
  ['unmatched name', { query: 'not a real person' }, []],
]
for (const [description, filters, expected] of filterCases) {
  test(`Public directory sections and counts for ${description}`, () => {
    const directory = filterPeopleDirectory(people, {
      ...emptyFilters,
      ...filters,
    })
    assert.deepEqual(
      directory.sections.map(({ title, people }) => [
        title,
        people.map(({ slug }) => slug),
      ]),
      expected,
    )
    assert.equal(
      directory.visiblePeopleCount,
      expected.flatMap(([, slugs]) => slugs).length,
    )
    assert.equal(directory.totalPeople, fixtures.expectedPublicPeopleCount)
  })
}
