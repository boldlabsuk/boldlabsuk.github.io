import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { JSDOM } from 'jsdom'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

// Arrive just before the last possible moment to apply.
mock.timers.enable({
  apis: ['Date'],
  now: Date.parse('2027-01-27T11:59:59.999Z'),
})
const { OpportunitiesPage } = await import(
  '../src/features/opportunities/OpportunitiesPage'
)
const { document } = new JSDOM(
  renderToStaticMarkup(createElement(OpportunitiesPage)),
).window

assert.equal(document.querySelector('h1')?.textContent, 'Apply for a BOLD PhD')
const link = document.querySelector('a[href="/opportunities/phd"]')
assert.equal(link?.textContent, 'View programme and how to apply →')
assert.equal(link.getAttribute('target'), null)

// Show both Oxford routes directly below the main application link.
const routes = link.nextElementSibling
assert.ok(routes)
assert.match(routes.textContent, /funded PhD with BOLD/)
assert.match(routes.textContent, /three separate applications in parallel/)
assert.deepEqual(
  Array.from(routes.querySelectorAll('a'), (course) => [
    course.textContent,
    course.href,
  ]),
  [
    [
      'AIMS CDT',
      'https://www.ox.ac.uk/admissions/graduate/courses/cdt-autonomous-intelligent-machines-and-systems',
    ],
    [
      'Foundations of AI for Scientific Discovery CDT',
      'https://www.ox.ac.uk/admissions/graduate/courses/cdt-foundations-of-artificial-intelligence-sci-disc',
    ],
  ],
)

assert.equal(document.querySelector('time')?.dateTime, '2027-01-27T12:00:00Z')
const summary = document.body.textContent ?? ''
assert.match(summary, /10 fully funded studentships/)
assert.match(summary, /October 2027 entry/)
assert.match(summary, /3–4 years/)
assert.match(summary, /Full-time/)
assert.match(summary, /Wednesday 27 January 2027, 12 noon UK time/)
assert.doesNotMatch(summary, /BOLD Fellows|Fellowship|Oxford job advert/i)
assert.equal(document.querySelector('a[href*="187853"]'), null)

// Informal visitors should land on the invitation and the untouched selector.
const form = document.getElementById('express-interest')
assert.ok(form)
assert.ok(
  link.compareDocumentPosition(form) &
    document.defaultView.Node.DOCUMENT_POSITION_FOLLOWING,
)
assert.equal(
  form.querySelector('h2')?.textContent,
  'Express your interest in BOLD.',
)
assert.match(
  form.textContent,
  /We may be in touch if a relevant opportunity arises\./,
)
assert.doesNotMatch(
  form.textContent,
  /\bapply\b|what we look for|exceptional candidates/i,
)
assert.equal(document.querySelectorAll('select').length, 1)
assert.match(
  form.querySelector('label')?.textContent ?? '',
  /I’m interested in…/,
)
assert.equal(form.querySelector('select')?.required, true)
assert.equal(form.querySelector('select')?.value, '')
assert.equal(document.querySelector('iframe'), null)
