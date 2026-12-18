import assert from 'node:assert/strict'
import test from 'node:test'
import { allFilterValue } from '../../src/shared/domain/filters.ts'
import { getPeopleFilterOptions } from '../../src/shared/domain/people.ts'
import {
  buildPeopleDirectoryUrl,
  parsePeopleDirectoryFilters,
} from '../../src/shared/domain/peopleFilterUrl.ts'
import { people } from '../fixtures/website-roster.mjs'

test('shared People Directory URL restores every filter', () => {
  const filters = parsePeopleDirectoryFilters(
    new URL(
      'https://bold-lab.ai/people/?q=%20Davide%20&section=Associate+Members&supervisor=Tim+Rockt%C3%A4schel&area=AI+Agents&affiliation=UCL',
    ),
    getPeopleFilterOptions(people),
  )

  assert.deepEqual(filters, {
    query: 'Davide',
    section: 'Associate Members',
    supervisor: 'Tim Rocktäschel',
    area: 'AI Agents',
    affiliation: 'UCL',
  })
})

test('shared People Directory URL ignores stale select-filter values', () => {
  const filters = parsePeopleDirectoryFilters(
    new URL(
      'https://bold-lab.ai/people/?q=Alex&section=Unrecognised+Role&supervisor=Unknown+Person&area=Alchemy&affiliation=Atlantis',
    ),
    getPeopleFilterOptions(people),
  )

  assert.deepEqual(filters, {
    query: 'Alex',
    section: allFilterValue,
    supervisor: allFilterValue,
    area: allFilterValue,
    affiliation: allFilterValue,
  })
})

test('People Directory filters produce a shareable URL without losing unrelated URL state', () => {
  const url = buildPeopleDirectoryUrl(
    new URL(
      'https://bold-lab.ai/people/?utm_source=newsletter&section=Old#people-results',
    ),
    {
      query: "Qizhen O'Connor",
      section: 'PhD Student',
      supervisor: 'Tim Rocktäschel',
      area: 'AI Agents',
      affiliation: 'UCL',
    },
  )

  assert.equal(
    url.href,
    'https://bold-lab.ai/people/?utm_source=newsletter&q=Qizhen+O%27Connor&section=PhD+Student&supervisor=Tim+Rockt%C3%A4schel&area=AI+Agents&affiliation=UCL#people-results',
  )
})

test('A name search for All survives a shared URL with inactive select filters', () => {
  const options = getPeopleFilterOptions(people)
  const url = new URL('https://bold-lab.ai/people')
  const filters = { ...parsePeopleDirectoryFilters(url, options), query: 'All' }
  const shared = buildPeopleDirectoryUrl(url, filters)

  assert.equal(shared.search, '?q=All')
  assert.deepEqual(parsePeopleDirectoryFilters(shared, options), filters)
})

test('inactive People Directory filters are omitted from the URL', () => {
  const url = buildPeopleDirectoryUrl(
    new URL(
      'https://bold-lab.ai/people/?utm_source=newsletter&q=Alex&section=PhD+Student&supervisor=Tim+Rockt%C3%A4schel&area=AI+Agents&affiliation=UCL#people-results',
    ),
    {
      query: '   ',
      section: allFilterValue,
      supervisor: allFilterValue,
      area: allFilterValue,
      affiliation: allFilterValue,
    },
  )

  assert.equal(
    url.href,
    'https://bold-lab.ai/people/?utm_source=newsletter#people-results',
  )
})
