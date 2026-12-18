import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import snapshot from '../../mocks/people.json' with { type: 'json' }
import { PeopleDirectory } from '../../src/client/features/people/PeopleDirectory'
import { publicPeopleSchema } from '../../src/shared/contracts/people'
import { getPeopleFilterOptions } from '../../src/shared/domain/people'
import { parsePeopleDirectoryFilters } from '../../src/shared/domain/peopleFilterUrl'

const people = publicPeopleSchema.parse(snapshot)
const options = getPeopleFilterOptions(people)
const peoplePage = renderToStaticMarkup(
  createElement(PeopleDirectory, {
    people,
    options,
    initialFilters: parsePeopleDirectoryFilters(
      { searchParams: new URLSearchParams() },
      options,
    ),
  }),
)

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
assert.match(
  peoplePage,
  /<option value="Jakob Foerster">Jakob Foerster<\/option>/,
)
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
const stefanListingIndex = peoplePage.indexOf('Stefan Zohren')
const xiListingIndex = peoplePage.indexOf('Xi Xiong')
const mastersSectionIndex = peoplePage.search(
  /<h2>Master(?:'|&#x27;)s Students<\/h2>/,
)

assert.ok(phdSectionIndex > -1)
assert.ok(researchEngineersSectionIndex > phdSectionIndex)
assert.ok(mastersSectionIndex > researchEngineersSectionIndex)
assert.equal(incomingSectionIndex, -1)
assert.ok(associateFacultySectionIndex > mastersSectionIndex)
assert.ok(associateMembersSectionIndex > associateFacultySectionIndex)
assert.ok(stefanListingIndex > associateFacultySectionIndex)
assert.ok(stefanListingIndex < associateMembersSectionIndex)
assert.ok(xiListingIndex > associateFacultySectionIndex)
assert.ok(xiListingIndex < associateMembersSectionIndex)
assert.match(peoplePage, /<p class="person-phd-start-year">2026<\/p>/)
assert.doesNotMatch(
  peoplePage,
  /20\d{2} Cohort|Unknown Cohort|Start year unknown|people-cohort/,
)
assert.match(
  peoplePage,
  /<img class="avatar avatar-standard" src="\/profile-assets\/jakob-foerster-new\.png" alt="Jakob Foerster" width="150" height="150" loading="eager" decoding="sync" fetchPriority="high"\/>/,
)
