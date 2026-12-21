import assert from 'node:assert/strict'
import test from 'node:test'
import { getPeopleFilterOptions } from '../../src/shared/people/directory.ts'
import {
  buildPeopleDirectoryUrl,
  parsePeopleDirectoryFilters,
} from '../../src/shared/people/filters.ts'
import { emptyFilters, people } from '../fixtures/people-directory.mjs'

const options = getPeopleFilterOptions(people)

test('shared People Directory URL restores every filter', () => {
  const filters = parsePeopleDirectoryFilters(
    new URL(
      'https://bold-lab.ai/people/?q=%20Avery%20&section=Associate+Members&supervisor=Kim+M%C3%A4rk&area=AI+Agents&affiliation=UCL',
    ),
    options,
  )

  assert.deepEqual(filters, {
    query: 'Avery',
    section: 'Associate Members',
    supervisor: 'Kim Märk',
    area: 'AI Agents',
    affiliation: 'UCL',
  })
})

test('shared People Directory URL ignores stale select-filter values', () => {
  const filters = parsePeopleDirectoryFilters(
    new URL(
      'https://bold-lab.ai/people/?q=Alex&section=Unrecognised+Role&supervisor=Unknown+Person&area=Alchemy&affiliation=Atlantis',
    ),
    options,
  )

  assert.deepEqual(filters, { ...emptyFilters, query: 'Alex' })
})

test('People Directory filters produce a shareable URL without losing unrelated URL state', () => {
  const url = buildPeopleDirectoryUrl(
    new URL(
      'https://bold-lab.ai/people/?utm_source=newsletter&section=Old#people-results',
    ),
    {
      query: "Alex O'Connor",
      section: 'PhD Student',
      supervisor: 'Kim Märk',
      area: 'AI Agents',
      affiliation: 'UCL',
    },
  )

  assert.equal(
    url.href,
    'https://bold-lab.ai/people/?utm_source=newsletter&q=Alex+O%27Connor&section=PhD+Student&supervisor=Kim+M%C3%A4rk&area=AI+Agents&affiliation=UCL#people-results',
  )
})

test('A name search for All survives a shared URL with inactive select filters', () => {
  const url = new URL('https://bold-lab.ai/people')
  const filters = { ...parsePeopleDirectoryFilters(url, options), query: 'All' }
  const shared = buildPeopleDirectoryUrl(url, filters)

  assert.equal(shared.search, '?q=All')
  assert.deepEqual(parsePeopleDirectoryFilters(shared, options), filters)
})

test('inactive People Directory filters are omitted from the URL', () => {
  const url = buildPeopleDirectoryUrl(
    new URL(
      'https://bold-lab.ai/people/?utm_source=newsletter&q=Alex&section=PhD+Student&supervisor=Kim+M%C3%A4rk&area=AI+Agents&affiliation=UCL#people-results',
    ),
    { ...emptyFilters, query: '   ' },
  )

  assert.equal(
    url.href,
    'https://bold-lab.ai/people/?utm_source=newsletter#people-results',
  )
})
