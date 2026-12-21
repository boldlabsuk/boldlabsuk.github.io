import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'
import test from 'node:test'
import snapshot from '../../mocks/people.json' with { type: 'json' }
import { publicPeopleSchema } from '../../src/shared/people/contract.ts'
import { filterPeopleDirectory } from '../../src/shared/people/directory.ts'
import { emptyFilters } from '../fixtures/website-roster.mjs'
import {
  expectedPublicPeopleCount,
  expectedPublicSectionCounts,
  expectedPublicSectionOrder,
} from '../fixtures/website-roster-directory.mjs'

const example = {
  slug: 'test-person',
  name: 'Test Person',
  role: 'Postdoc',
  section: 'Postdoc',
  bio: '',
  image: '/profile-assets/test-person.webp',
  researchAreas: [],
}

test('The public mock contains the 130 directory profiles and their published portraits', async () => {
  const people = publicPeopleSchema.parse(snapshot)
  assert.equal(people.length, expectedPublicPeopleCount)
  assert.deepEqual(people, snapshot)

  // Check one portrait per profile and catch unreferenced files on disk.
  assert.equal(
    new Set(people.map((person) => person.image)).size,
    people.length,
  )
  const assets = await readdir(
    new URL('../../mocks/profile-assets/', import.meta.url),
  )
  assert.deepEqual(
    assets.filter((name) => !name.startsWith('.')).sort(),
    people.map(({ image }) => image.split('/').at(-1)).sort(),
  )
})

test('The mock keeps the public People Sections and ordering', () => {
  const { sections } = filterPeopleDirectory(snapshot, emptyFilters)
  assert.deepEqual(
    sections.map(({ title }) => title),
    expectedPublicSectionOrder,
  )
  for (const { title, people } of sections) {
    assert.equal(people.length, expectedPublicSectionCounts[title])
    assert.deepEqual(
      people.map((p) => p.slug),
      snapshot.filter((p) => p.section === title).map((p) => p.slug),
    )
  }
})

test('Public profiles require only the fields used on the website', () => {
  assert.deepEqual(publicPeopleSchema.parse([example]), [example])
  for (const field of ['name', 'role', 'section', 'image', 'slug']) {
    assert.equal(
      publicPeopleSchema.safeParse([{ ...example, [field]: ' ' }]).success,
      false,
      field,
    )
  }
})

test('Unrecognised fields fail validation at the profile and link boundaries', () => {
  for (const extra of [
    { listOnBoldWebsite: 'yes' },
    { alumni: false },
    { internalId: 'test' },
    { phdStartYearStatus: 'verified' },
    { phdSortSurname: 'Person' },
    { cdtStudent: false },
    { links: { email: 'https://example.org' } },
    { links: { internal: 'https://example.org' } },
  ]) {
    assert.equal(
      publicPeopleSchema.safeParse([{ ...example, ...extra }]).success,
      false,
    )
  }
})

test('Public profile slugs must be unique and safe in a single route segment', () => {
  assert.equal(
    publicPeopleSchema.safeParse([example, { ...example }]).success,
    false,
  )
  for (const slug of [
    '../test',
    'test/person',
    'Test Person',
    'test%2fperson',
  ]) {
    assert.equal(
      publicPeopleSchema.safeParse([{ ...example, slug }]).success,
      false,
      slug,
    )
  }
})

test('Portraits must use public asset paths or HTTPS without credentials', () => {
  for (const image of [
    '/profile-assets/../other.webp',
    '/profile-assets/test.svg',
    '/profile-assets/test.png?token=example',
    'http://example.org/test.webp',
    'https://user:pass@example.org/test.webp',
  ]) {
    assert.equal(
      publicPeopleSchema.safeParse([{ ...example, image }]).success,
      false,
      image,
    )
  }
})

test('Public links require absolute HTTP(S) URLs without credentials', () => {
  for (const website of [
    'javascript:alert(1)',
    'data:text/plain,hello',
    'mailto:test@example.org',
    '//example.org',
    'https:example.org',
    'https://user:password@example.org',
  ]) {
    const result = publicPeopleSchema.safeParse([
      { ...example, links: { website } },
    ])
    assert.equal(result.success, false, website)
  }
})
