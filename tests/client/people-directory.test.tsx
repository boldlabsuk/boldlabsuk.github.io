/** @jsxRuntime automatic */
import assert from 'node:assert/strict'
import type { TestContext } from 'node:test'
import test from 'node:test'
import { act } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { PeopleDirectory } from '../../src/client/people/PeopleDirectory'
import { publicPeopleSchema } from '../../src/shared/people/contract'
import { getPeopleFilterOptions } from '../../src/shared/people/directory'
import { parsePeopleDirectoryFilters } from '../../src/shared/people/filters'
import { changeInput, changeSelect, openBrowser } from '../helpers/browser'

// Exercise section order, an omitted empty section, and one accented supervisor
// with a small roster independent of the content published by the mock.
const profile = {
  bio: '',
  affiliation: 'UCL',
  role: 'Researcher',
  researchAreas: ['AI Agents'],
  image: '/profile-assets/default.webp',
}
const people = publicPeopleSchema.parse([
  {
    ...profile,
    slug: 'kim-mark',
    name: 'Kim Märk',
    section: 'Principal Investigator',
    image: '/profile-assets/kim-mark.png',
  },
  {
    ...profile,
    slug: 'alex-ren',
    name: 'Alex Ren',
    section: 'PhD Student',
    phdStartYear: 2026,
  },
  { ...profile, slug: 'jo-lee', name: 'Jo Lee', section: 'Research Engineers' },
  {
    ...profile,
    slug: 'morgan-diaz',
    name: 'Morgan Diaz',
    section: 'Masters Student',
  },
  {
    ...profile,
    slug: 'rose-patel',
    name: 'Rose Patel',
    section: 'Associate Faculty',
  },
  {
    ...profile,
    slug: 'sam-cook',
    name: 'Sam Cook',
    section: 'Associate Faculty',
  },
  {
    ...profile,
    slug: 'avery-noel',
    name: 'Avery Noel',
    section: 'Associate Members',
    supervisors: ['Kim Märk'],
  },
])
const options = getPeopleFilterOptions(people)
const newsletterUrl =
  'https://bold-lab.ai/people/?utm_source=newsletter#people-results'

/** Start the rendered controls with the filters from the visitor's URL. */
function directory(url: string) {
  return (
    <PeopleDirectory
      people={people}
      options={options}
      initialFilters={parsePeopleDirectoryFilters(new URL(url), options)}
    />
  )
}

/** Open a fresh directory with its own history for each interaction. */
async function visitDirectory(context: TestContext, url = newsletterUrl) {
  await openBrowser(context, url, directory(url))
}

/** Wait for the browser's navigation event before checking restored controls. */
async function traverseHistory(direction: 'back' | 'forward') {
  const navigated = new Promise<void>((resolve) => {
    window.addEventListener('popstate', () => resolve(), { once: true })
  })

  await act(async () => {
    window.history[direction]()
    await navigated
  })
}

const peoplePage = renderToStaticMarkup(
  directory('https://bold-lab.ai/people/'),
)

test('People Page initial render hides active filters and reset controls', () => {
  assert.match(peoplePage, /aria-label="People filters"/)
  assert.match(peoplePage, /<search class="search-input people-name-search">/)
  assert.match(peoplePage, /<option value="PhD Student">PhD Students<\/option>/)
  assert.match(
    peoplePage,
    /<option value="Incoming PhD Students">Incoming PhD Students<\/option>/,
  )
  assert.match(
    peoplePage,
    /<option value="Masters Student">Master(?:'|&#x27;)s Students<\/option>/,
  )
  assert.match(
    peoplePage,
    /<label class="select-filter" for="people-section"><span>Role<\/span>/,
  )
  assert.match(
    peoplePage,
    /<label class="select-filter" for="people-supervisor">/,
  )
  assert.match(peoplePage, /<option value="Kim Märk">Kim Märk<\/option>/)
  const roleFilterIndex = peoplePage.indexOf('for="people-section"')
  const supervisorFilterIndex = peoplePage.indexOf('for="people-supervisor"')
  const researchAreaFilterIndex = peoplePage.indexOf('for="people-area"')
  const affiliationFilterIndex = peoplePage.indexOf('for="people-affiliation"')

  assert.ok(supervisorFilterIndex > roleFilterIndex)
  assert.ok(researchAreaFilterIndex > supervisorFilterIndex)
  assert.ok(affiliationFilterIndex > researchAreaFilterIndex)
  assert.doesNotMatch(peoplePage, /aria-label="Apply name search"/)
  assert.doesNotMatch(peoplePage, /Showing \d+ of \d+ people/)
  assert.doesNotMatch(peoplePage, /Reset filters/)
  assert.doesNotMatch(peoplePage, /people-active-filter-pill/)
})

test('The directory groups listings into populated sections and prioritises the first portrait', () => {
  // Priority follows the first six visible listings across section boundaries.
  assert.equal(peoplePage.match(/<img [^>]*fetchPriority="high"/g)?.length, 6)
  assert.match(peoplePage, /alt="Avery Noel"[^>]*loading="lazy"/)
  const phdSectionIndex = peoplePage.indexOf('<h2>PhD Students</h2>')
  const researchEngineersSectionIndex = peoplePage.indexOf(
    '<h2>Research Engineers</h2>',
  )
  const incomingSectionIndex = peoplePage.indexOf(
    '<h2>Incoming PhD Students</h2>',
  )
  const associateFacultySectionIndex = peoplePage.indexOf(
    '<h2>Associate Faculty</h2>',
  )
  const associateMembersSectionIndex = peoplePage.indexOf(
    '<h2>Associate Members</h2>',
  )
  const roseListingIndex = peoplePage.indexOf('Rose Patel')
  const samListingIndex = peoplePage.indexOf('Sam Cook')
  const mastersSectionIndex = peoplePage.search(
    /<h2>Master(?:'|&#x27;)s Students<\/h2>/,
  )

  assert.ok(phdSectionIndex > -1)
  assert.ok(researchEngineersSectionIndex > phdSectionIndex)
  assert.ok(mastersSectionIndex > researchEngineersSectionIndex)
  assert.equal(incomingSectionIndex, -1)
  assert.ok(associateFacultySectionIndex > mastersSectionIndex)
  assert.ok(associateMembersSectionIndex > associateFacultySectionIndex)
  assert.ok(roseListingIndex > associateFacultySectionIndex)
  assert.ok(roseListingIndex < associateMembersSectionIndex)
  assert.ok(samListingIndex > associateFacultySectionIndex)
  assert.ok(samListingIndex < associateMembersSectionIndex)
  assert.match(peoplePage, /<p class="person-phd-start-year">2026<\/p>/)
  assert.doesNotMatch(
    peoplePage,
    /20\d{2} Cohort|Unknown Cohort|Start year unknown|people-cohort/,
  )
  assert.match(
    peoplePage,
    /<img class="avatar avatar-standard" src="\/profile-assets\/kim-mark\.png" alt="Kim Märk" width="150" height="150" loading="eager" decoding="sync" fetchPriority="high"\/>/,
  )
})

test('copied People Directory URL restores the visible filters and results', async (context) => {
  await visitDirectory(
    context,
    'https://bold-lab.ai/people/?q=Avery&section=Associate+Members&affiliation=UCL',
  )

  assert.equal(
    document.querySelector<HTMLSelectElement>('#people-section')?.value,
    'Associate Members',
  )
  assert.equal(
    document.querySelector<HTMLSelectElement>('#people-affiliation')?.value,
    'UCL',
  )
  assert.match(
    document.querySelector('#people-results')?.textContent ?? '',
    /Avery Noel/,
  )
  assert.doesNotMatch(
    document.querySelector('#people-results')?.textContent ?? '',
    /Morgan Diaz/,
  )
  assert.match(
    document.querySelector('.people-active-filter-pills')?.textContent ?? '',
    /Avery.*Associate Members.*UCL/,
  )
})

test('selecting a People Directory filter updates the shareable URL', async (context) => {
  await visitDirectory(context)
  const sectionFilter = await changeSelect(
    '#people-section',
    'Associate Members',
  )
  assert.equal(sectionFilter.value, 'Associate Members')
  assert.equal(
    window.location.href,
    'https://bold-lab.ai/people/?utm_source=newsletter&section=Associate+Members#people-results',
  )
})

test('the first selected filter can be removed immediately', async (context) => {
  await visitDirectory(context)
  const role = await changeSelect('#people-section', 'Associate Members')

  // A visitor can undo a choice as soon as the matching people appear.
  const remove = document.querySelector<HTMLButtonElement>(
    'button[aria-label="Remove role filter: Associate Members"]',
  )
  assert.ok(remove)
  assert.equal(remove.disabled, false)
  assert.equal(document.querySelectorAll('#people-results article').length, 1)
  await act(() => remove.click())

  // The last pill disappears with its results, leaving no empty filter row.
  assert.equal(role.value, 'All')
  assert.equal(
    document.querySelectorAll('#people-results article').length,
    people.length,
  )
  assert.equal(
    document.querySelector('[aria-label="Active people filters"]'),
    null,
  )
  assert.equal(window.location.href, newsletterUrl)
})

test('submitting a People Directory name search updates the shareable URL', async (context) => {
  await visitDirectory(context)
  const searchInput = await changeInput('#people-search', 'Avery')
  const searchForm = searchInput.closest('form')
  assert.ok(searchForm)

  // The address remains shareable while the visitor edits a draft.
  const submit = searchForm.querySelector<HTMLButtonElement>(
    'button[type="submit"]',
  )
  assert.ok(submit)
  assert.equal(submit.getAttribute('aria-label'), 'Search by name')

  assert.equal(
    window.location.href,
    'https://bold-lab.ai/people/?utm_source=newsletter#people-results',
  )

  // The submit button disappears, so keyboard users continue in the search field.
  submit.focus()
  await act(() => submit.click())

  assert.equal(document.activeElement?.id, searchInput.id)
  assert.equal(searchInput.value, '')
  assert.equal(
    window.location.href,
    'https://bold-lab.ai/people/?utm_source=newsletter&q=Avery#people-results',
  )
  assert.match(
    document.querySelector('#people-results')?.textContent ?? '',
    /Avery Noel/,
  )
})

test('People Section, supervisor, research area, and affiliation share one URL', async (context) => {
  await visitDirectory(context)
  await changeSelect('#people-section', 'Associate Members')
  await changeSelect('#people-supervisor', 'Kim Märk')
  await changeSelect('#people-area', 'AI Agents')
  await changeSelect('#people-affiliation', 'UCL')

  assert.equal(
    window.location.href,
    'https://bold-lab.ai/people/?utm_source=newsletter&section=Associate+Members&supervisor=Kim+M%C3%A4rk&area=AI+Agents&affiliation=UCL#people-results',
  )
  assert.match(
    document.querySelector('#people-results')?.textContent ?? '',
    /Avery Noel/,
  )
})

test('a new filter follows the choices already visible from a shared link', async (context) => {
  await visitDirectory(context, 'https://bold-lab.ai/people/?affiliation=UCL')

  // Keep the existing removal button in place when a role is added.
  await changeSelect('#people-section', 'Associate Members')
  const buttons = document.querySelectorAll(
    '[aria-label="Active people filters"] button',
  )
  assert.deepEqual(
    Array.from(buttons, (button) => button.textContent),
    ['UCL', 'Associate Members'],
  )
})

test('clearing one People Directory filter preserves the other URL filters', async (context) => {
  await visitDirectory(
    context,
    'https://bold-lab.ai/people/?utm_source=newsletter&q=Avery&section=Associate+Members&affiliation=UCL#people-results',
  )

  const removeSectionFilter = document.querySelector<HTMLButtonElement>(
    'button[aria-label="Remove role filter: Associate Members"]',
  )

  assert.ok(removeSectionFilter)

  // A keyboard user needs a predictable place to continue after removal.
  removeSectionFilter.focus()
  await act(async () => {
    removeSectionFilter.click()
  })

  assert.equal(document.activeElement?.id, 'people-section')
  assert.equal(
    document.querySelector<HTMLSelectElement>('#people-section')?.value,
    'All',
  )
  assert.equal(
    window.location.href,
    'https://bold-lab.ai/people/?utm_source=newsletter&q=Avery&affiliation=UCL#people-results',
  )
  assert.match(
    document.querySelector('#people-results')?.textContent ?? '',
    /Avery Noel/,
  )
})

test('Back and Forward restore People Directory filters from session history', async (context) => {
  await visitDirectory(context)
  await changeSelect('#people-section', 'Associate Members')
  await changeSelect('#people-area', 'AI Agents')

  await traverseHistory('back')

  assert.equal(
    window.location.href,
    'https://bold-lab.ai/people/?utm_source=newsletter&section=Associate+Members#people-results',
  )
  assert.equal(
    document.querySelector<HTMLSelectElement>('#people-section')?.value,
    'Associate Members',
  )
  assert.equal(
    document.querySelector<HTMLSelectElement>('#people-area')?.value,
    'All',
  )

  await traverseHistory('back')

  assert.equal(
    window.location.href,
    'https://bold-lab.ai/people/?utm_source=newsletter#people-results',
  )
  assert.equal(
    document.querySelector<HTMLSelectElement>('#people-section')?.value,
    'All',
  )

  await traverseHistory('forward')

  assert.equal(
    document.querySelector<HTMLSelectElement>('#people-section')?.value,
    'Associate Members',
  )
  assert.equal(
    document.querySelector<HTMLSelectElement>('#people-area')?.value,
    'All',
  )

  await traverseHistory('forward')

  assert.equal(
    window.location.href,
    'https://bold-lab.ai/people/?utm_source=newsletter&section=Associate+Members&area=AI+Agents#people-results',
  )
  assert.equal(
    document.querySelector<HTMLSelectElement>('#people-area')?.value,
    'AI Agents',
  )
})

/** A history entry owns its committed filters, never half-typed input. */
test('Back discards a draft name without searching for it', async (context) => {
  await visitDirectory(context)
  await changeSelect('#people-affiliation', 'UCL')
  const input = await changeInput('#people-search', 'not yet submitted')
  assert.equal(document.querySelectorAll('.person-listing').length, 7)

  // Restore the initial URL while keeping the original search box mounted.
  await traverseHistory('back')
  assert.equal(input.value, '')
  assert.equal(document.querySelector('.people-name-search-submit'), null)
  assert.equal(document.querySelectorAll('.person-listing').length, 7)
})
