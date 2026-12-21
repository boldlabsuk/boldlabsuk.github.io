import assert from 'node:assert/strict'
import test from 'node:test'
import {
  filterPeopleDirectory,
  getPrimaryPersonLink,
  peopleSectionLabels,
  peopleSectionOrder,
} from '../../src/shared/people/directory.ts'
import { emptyFilters, people } from '../fixtures/website-roster.mjs'

test('Sections use public headings and canonical order even if supplied in reverse', () => {
  const expected = [
    ['Principal Investigator', 'Principal Investigators'],
    ['Adjunct Faculty', 'Adjunct Faculty'],
    ['Postdoc', 'Postdocs'],
    ['PhD Student', 'PhD Students'],
    ['Research Engineers', 'Research Engineers'],
    ['Masters Student', "Master's Students"],
    ['Incoming PhD Students', 'Incoming PhD Students'],
    ['Associate Faculty', 'Associate Faculty'],
    ['Associate Members', 'Associate Members'],
  ]
  assert.deepEqual(
    peopleSectionOrder,
    expected.map(([section]) => section),
  )
  assert.deepEqual(peopleSectionLabels, Object.fromEntries(expected))
  const profiles = peopleSectionOrder.toReversed().map((section, index) => ({
    ...people[0],
    section,
    slug: `person-${index}`,
  }))
  const { sections } = filterPeopleDirectory(profiles, emptyFilters)
  assert.deepEqual(
    sections.map(({ title, label }) => [title, label]),
    expected,
  )
})

test('Current and incoming students have different sections even in the same cohort', () => {
  const student = people.find((p) => p.section === 'PhD Student')
  const incoming = {
    ...student,
    slug: 'new-student',
    name: 'New Student',
    section: 'Incoming PhD Students',
  }
  const { sections } = filterPeopleDirectory([incoming, student], emptyFilters)
  assert.deepEqual(
    sections.map(({ title, people }) => [title, people.map((p) => p.slug)]),
    [
      ['PhD Student', [student.slug]],
      ['Incoming PhD Students', [incoming.slug]],
    ],
  )
})

test('Filtering preserves the supplied order within sections without changing the roster', () => {
  const profiles = people
    .filter((p) => p.section === 'PhD Student')
    .toReversed()
  const original = structuredClone(profiles)
  const { sections } = filterPeopleDirectory(profiles, {
    ...emptyFilters,
    area: 'Human-AI Interaction',
  })
  const expected = original.filter((p) =>
    p.researchAreas.includes('Human-AI Interaction'),
  )
  assert.ok(expected.length > 1)
  assert.deepEqual(
    sections[0].people.map((p) => p.slug),
    expected.map((p) => p.slug),
  )
  assert.deepEqual(profiles, original)
})

test('Listings carry only compact presentation fields, including optional PI roles and cohort years', () => {
  const { sections } = filterPeopleDirectory(people, emptyFilters)
  const profiles = new Map(people.map((p) => [p.slug, p]))
  for (const listing of sections.flatMap((section) => section.people)) {
    const profile = profiles.get(listing.slug)
    assert.deepEqual(
      listing,
      {
        slug: profile.slug,
        name: profile.name,
        role: profile.role,
        affiliation: profile.affiliation,
        image: profile.image,
        links: profile.links,
        peopleSection: profile.section,
        primaryPersonLink: getPrimaryPersonLink(profile),
        ...(profile.piRole && { piRole: profile.piRole }),
        ...(profile.phdStartYear && { phdStartYear: profile.phdStartYear }),
      },
      listing.slug,
    )
  }
})

test('Primary Person Link skips blank values in professional link priority order', () => {
  const priority = [
    'website',
    'googleScholar',
    'github',
    'linkedin',
    'twitter',
    'bluesky',
    'instagram',
  ]
  const links = Object.fromEntries(
    priority.toReversed().map((key) => [key, `https://example.org/${key}`]),
  )
  for (const key of priority) {
    assert.equal(getPrimaryPersonLink({ links }), links[key], key)
    links[key] = '   '
  }
  assert.equal(getPrimaryPersonLink({ links }), null)
  assert.equal(getPrimaryPersonLink({}), null)
})
