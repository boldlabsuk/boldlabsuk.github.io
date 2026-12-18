import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'

import {
  getPersonPrimaryLinkName,
  getPersonSocialLinkItems,
} from '../../src/client/components/cards/socialLinkItems.ts'

test('Person Listing compact links expose destination and Person names', () => {
  const links = getPersonSocialLinkItems({
    personName: 'Accessible Links',
    links: {
      website: 'https://example.ac.uk/accessible-links',
      googleScholar: 'https://scholar.google.com/accessible-links',
      email: 'mailto:accessible.links@example.ac.uk',
    },
  })

  assert.deepEqual(
    links.map((link) => link.accessibleName),
    ['Website for Accessible Links', 'Google Scholar for Accessible Links'],
  )
})

test('Person Listing Primary Person Link names distinguish linked and plain listings', () => {
  assert.equal(
    getPersonPrimaryLinkName({
      personName: 'Linked Person',
      primaryPersonLink: 'https://example.ac.uk/linked-person',
    }),
    'Visit Linked Person primary profile',
  )

  assert.equal(
    getPersonPrimaryLinkName({
      personName: 'Plain Person',
      primaryPersonLink: null,
    }),
    null,
  )
})

test('Person Listing reserves compact social slot without empty links', () => {
  const result = spawnSync(
    'node',
    [
      '--import',
      'tsx',
      '--import',
      './tests/helpers/static-asset-loader.mjs',
      'tests/client/person-listing-render-case.tsx',
    ],
    {
      cwd: process.cwd(),
      encoding: 'utf8',
      env: {
        ...process.env,
        TSX_TSCONFIG_PATH: 'tsconfig.json',
      },
    },
  )

  assert.equal(
    result.status,
    0,
    `${result.stdout.trim()}\n${result.stderr.trim()}`.trim(),
  )
})
