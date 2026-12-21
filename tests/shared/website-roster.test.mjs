import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { canonicalPeopleResearchAreas } from '../../src/shared/people/sections.ts'
import * as fixtures from '../fixtures/website-roster.mjs'

const { people } = fixtures
const profiles = new Map(people.map((person) => [person.slug, person]))

test('Each published portrait has distinct image content', async () => {
  // Compare bytes across different filenames, retaining both slugs on failure.
  const portraits = new Map()
  for (const { slug, image } of people) {
    const file = await readFile(new URL(`../../mocks${image}`, import.meta.url))
    assert.ok(file.length, slug)
    const digest = createHash('sha256').update(file).digest('hex')
    assert.ok(
      !portraits.has(digest),
      `${slug} shares a portrait with ${portraits.get(digest)}`,
    )
    portraits.set(digest, slug)
  }
})

test('Public profiles use canonical research areas once per person', () => {
  for (const { slug, researchAreas } of people) {
    assert.equal(new Set(researchAreas).size, researchAreas.length, slug)
    for (const area of researchAreas) {
      assert.ok(
        canonicalPeopleResearchAreas.includes(area),
        `${slug} uses ${area}`,
      )
    }
  }
})

test('The mock preserves PI responsibilities and Associate Faculty titles and affiliations', () => {
  assert.deepEqual(
    Object.fromEntries(
      people.filter((p) => p.piRole).map((p) => [p.slug, p.piRole]),
    ),
    fixtures.expectedPiRoles,
  )
  assert.deepEqual(
    Object.fromEntries(
      people
        .filter((p) => p.section === 'Associate Faculty')
        .map(({ slug, role, affiliation }) => [slug, { role, affiliation }]),
    ),
    fixtures.expectedAssociateFacultyMetadata,
  )
})

test('João Henriques retains his Oxford PI profile at the unaccented route', () => {
  const joao = profiles.get('joao-henriques')
  assert.equal(joao.name, 'João Henriques')
  assert.equal(joao.role, 'BOLD PI')
  assert.equal(joao.affiliation, 'Oxford')
  assert.deepEqual(joao.researchAreas, ['Open-Ended Learning', 'Robotics'])
  assert.equal(joao.image, '/profile-assets/joao-henriques.webp')
  assert.deepEqual(joao.links, {
    website: 'https://www.robots.ox.ac.uk/~joao',
    googleScholar: 'https://scholar.google.com/citations?user=aCQjyp0AAAAJ',
  })
})

test('The mock retains public roles, supervisor names and cohort years', () => {
  const shimon = profiles.get('shimon-whiteson')
  assert.equal(shimon.role, 'Adjunct Faculty')
  assert.equal(shimon.affiliation, 'Google DeepMind')
  assert.equal(shimon.image, '/profile-assets/shimon-whiteson-new.jpg')
  const ravi = profiles.get('ravi-hammond')
  assert.equal(ravi.phdStartYear, 2025)
  assert.deepEqual(ravi.supervisors, ['Jakob Foerster', 'Shimon Whiteson'])
  assert.deepEqual(
    profiles.get('mert-albeyoglu'),
    fixtures.expectedMertAlbeyogluProfile,
  )
})

test('Existing profile routes retain their public professional links', () => {
  const expectedLinks = {
    'kevin-buhler': fixtures.expectedKevinBuhlerLinks,
    'marek-masiak': fixtures.expectedMarekMasiakLinks,
    'edan-toledo': fixtures.expectedEdanToledoLinks,
    'borja-gonzalez-leon': fixtures.expectedBorjaGonzalezLeonLinks,
    'gregory-levy': fixtures.expectedGregoryLevyLinks,
    'henry-heppe': { github: 'https://github.com/henry-heppe' },
    'colin-lu': {
      website: 'https://simplegeometry.github.io',
      twitter: 'https://x.com/_colin_lu',
    },
  }
  for (const [slug, links] of Object.entries(expectedLinks)) {
    assert.deepEqual(profiles.get(slug).links, links, slug)
  }
  assert.equal(
    profiles.get('jonny-cook').links.github,
    'https://github.com/jonathan-cook235',
  )
  assert.equal(
    profiles.get('alexander-rutherford').links.twitter,
    'https://twitter.com/alexrutherford0',
  )
})
