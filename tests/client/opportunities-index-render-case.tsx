import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { JSDOM } from 'jsdom'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

// Visit just before each application deadline.
const uclOpen = process.argv[2] === 'ucl-open'
mock.timers.enable({
  apis: ['Date'],
  now: Date.parse(
    uclOpen ? '2027-01-08T11:59:59.999Z' : '2027-01-27T11:59:59.999Z',
  ),
})
const { OpportunitiesPage } = await import(
  '../../src/client/features/opportunities/OpportunitiesPage'
)
const { document } = new JSDOM(
  renderToStaticMarkup(createElement(OpportunitiesPage)),
).window

assert.equal(document.querySelector('h1')?.textContent, 'Apply for a BOLD PhD')
const link = document.querySelector('a[href="/opportunities/phd"]')
assert.equal(link?.textContent, 'View programme and how to apply →')
assert.equal(link.getAttribute('target'), null)

// Introduce the other routes after the main application link.
const pathsHeading = link.nextElementSibling
assert.equal(pathsHeading?.tagName, 'H2')
assert.equal(pathsHeading.textContent, 'Additional Paths to a PhD with BOLD')
const routes = pathsHeading.nextElementSibling
assert.ok(routes)
assert.equal(
  routes.textContent,
  'Oxford’s Foundations of AI for Scientific Discovery CDT and AIMS CDT are also viable routes for a funded PhD with BOLD. To maximise opportunities, we recommend submitting those applications in parallel. The deadlines are 6 January and 27th of January 2027 at noon UK respectively.',
)
assert.deepEqual(
  Array.from(routes.querySelectorAll('a'), (course) => [
    course.textContent,
    course.href,
  ]),
  [
    [
      'Foundations of AI for Scientific Discovery CDT',
      'https://www.ox.ac.uk/admissions/graduate/courses/cdt-foundations-of-artificial-intelligence-sci-disc',
    ],
    [
      'AIMS CDT',
      'https://www.ox.ac.uk/admissions/graduate/courses/cdt-autonomous-intelligent-machines-and-systems',
    ],
  ],
)

// The UCL deadline belongs to its own paragraph, separate from the Oxford advice.
if (uclOpen) {
  const ucl = routes.nextElementSibling
  assert.ok(ucl)
  assert.match(ucl.textContent, /two BOLD PhD studentships/)
  assert.match(ucl.textContent, /Apply separately to UCL/)
  assert.equal(
    ucl.querySelector('a')?.href,
    'https://www.ucl.ac.uk/study/doctoral-school/funding/epsrc-doctoral-funding/epsrc-prospective-doctoral-students/ucl-epsrc-doctoral-landscape-award-uela-studentships',
  )
  assert.equal(ucl.querySelector('time')?.dateTime, '2027-01-08T12:00:00Z')
  assert.match(ucl.textContent, /12 noon UK time on 8 January 2027/)
} else {
  assert.doesNotMatch(document.body.textContent, /UELA/)
}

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
