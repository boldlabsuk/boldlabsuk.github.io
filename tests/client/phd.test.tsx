/** @jsxRuntime automatic */
import assert from 'node:assert/strict'
import type { TestContext } from 'node:test'
import test from 'node:test'
import { OpportunitiesPage } from '../../src/client/opportunities/OpportunitiesPage'
import PhdPage from '../../src/client/opportunities/PhdPage'
import { openBrowser, renderDocument } from '../helpers/browser'

/** Confirm that each contents link points to the named section of the advert. */
function checkContents(document: Document) {
  const topics = [
    'About BOLD',
    'Research areas',
    'Training and development',
    'Study locations',
    'Funding and costs',
    'Supervisors',
    'Entry requirements',
    'How to apply',
    'Further information',
  ]
  const contents = document.querySelectorAll<HTMLAnchorElement>(
    'nav[aria-label="On this page"] a',
  )
  assert.deepEqual(
    Array.from(contents, (link) => link.textContent),
    topics,
  )
  for (const link of contents) {
    const heading = document.getElementById(link.hash.slice(1))
    assert.ok(heading)
    assert.equal(heading.textContent, link.textContent)
    assert.equal(heading.tagName, 'H2')
  }
  assert.match(document.body.textContent, /Beyond Backpropagation/)
  assert.match(document.body.textContent, /BOLD Collaboration Week/)
  assert.match(document.body.textContent, /UKRI5481/)
  assert.match(document.body.textContent, /£4,000/)
}

/** Check supervisor grouping and the lab and admissions contacts. */
function checkContacts(document: Document) {
  // Applicants should see João among the main supervisors and Shimon among the adjuncts.
  const supervisors = document.getElementById('supervisors')?.parentElement
  assert.ok(supervisors)
  const [main, adjunct] = supervisors.querySelectorAll('ul')
  assert.match(
    main.textContent,
    /Oxford – Jakob Foerster, João Henriques, Ani Calinescu/,
  )
  assert.match(main.textContent, /Tim Rocktäschel/)
  assert.match(adjunct.textContent, /Shimon Whiteson \(Google DeepMind\)/)

  // Direct readers to the lab website and admissions team in both advert states.
  const contact = document.querySelector('#further-information + p')
  assert.ok(contact)
  assert.equal(
    contact.textContent,
    'For more information about BOLD, its research activities and academic community, please visit the BOLD Laboratory website or email postgraduate.admissions@eng.ox.ac.uk.',
  )
  const [website, email] = contact.querySelectorAll('a')
  assert.equal(website.textContent, 'BOLD Laboratory website')
  assert.equal(website.href, 'https://bold-lab.ai/')
  assert.equal(email.textContent, 'postgraduate.admissions@eng.ox.ac.uk')
  assert.equal(email.href, 'mailto:postgraduate.admissions@eng.ox.ac.uk')
}

/** Check readable table headings, score rows and the timing notes for applicants. */
function checkLanguageRequirements(document: Document) {
  const table = document.querySelector('table')
  assert.ok(table)
  assert.equal(table.querySelectorAll('th[scope="col"]').length, 3)
  assert.deepEqual(
    Array.from(table.querySelectorAll('tbody tr'), (row) => [
      row.querySelector('th[scope="row"]')?.textContent,
      ...Array.from(row.querySelectorAll('td'), (cell) => cell.textContent),
    ]),
    [
      ['IELTS Academic (Institution code: 0713)', '7.5', '7.0'],
      [
        'TOEFL iBT* including the ‘Home Edition’ (Institution code: 0490)',
        '110',
        'Listening 22, Reading 24, Speaking 25, Writing 24',
      ],
      ['C1 Advanced†', '191', '185'],
      ['C2 Proficiency‡', '191', '185'],
      ['Oxford Test of English Advanced', '165', '155'],
    ],
  )
  assert.match(document.body.textContent, /21 January 2026/)
  assert.match(document.body.textContent, /Advanced \(CAE\)/)
  assert.match(document.body.textContent, /Proficiency \(CPE\)/)
}

/** Verify the information that must remain available when applications close. */
function visitAdvert(context: TestContext, arrival: string) {
  context.mock.timers.enable({ apis: ['Date'], now: Date.parse(arrival) })
  const document = renderDocument(context, <PhdPage />)
  const links = document.querySelectorAll('a')
  assert.match(document.querySelector('h1')?.textContent ?? '', /BOLD PhD/)
  assert.equal(document.querySelector('iframe'), null)
  assert.match(document.body.textContent, /10 fully funded studentships/)

  for (const link of [links[0], links[links.length - 1]]) {
    assert.equal(link.textContent, '← All opportunities')
    assert.equal(link.getAttribute('href'), '/opportunities')
    assert.equal(link.getAttribute('target'), null)
  }

  checkContents(document)
  checkContacts(document)
  checkLanguageRequirements(document)

  // Leave the required title visible when the student continues to Oxford.
  const guidance = document.getElementById('how-to-apply')?.parentElement
  assert.ok(guidance)
  assert.ok(
    guidance.textContent.includes(
      'BOLD - (name and surname of preferred supervisor) - (preferred host institution, if known)',
    ),
  )
  assert.match(
    guidance.textContent,
    /DPhil in Engineering Science, Oxford, even if you want to study at Imperial or UCL/,
  )
  assert.match(guidance.textContent, /shared among the three universities/)
  assert.match(guidance.textContent, /Worcester College/)

  return { document, guidance }
}

test('Applicants see the same main and adjunct supervisors on both pages', (context) => {
  context.mock.timers.enable({
    apis: ['Date'],
    now: Date.parse('2026-12-21T12:00:00Z'),
  })
  const index = renderDocument(context, <OpportunitiesPage />)
  const advert = renderDocument(context, <PhdPage />)

  // The project supervisors named by UCL are separate from this cohort list.
  for (const page of [index, advert]) {
    const supervisors = page.getElementById('supervisors')?.parentElement
    assert.ok(supervisors)
    const [main, adjunct] = supervisors.querySelectorAll('ul')
    assert.deepEqual(
      Array.from(main.children, (item) => item.textContent),
      [
        'Oxford – Jakob Foerster, João Henriques, Ani Calinescu',
        'Imperial – Antoine Cully',
        'UCL – Laura Toni, Tim Rocktäschel',
      ],
    )
    assert.deepEqual(
      Array.from(adjunct.children, (item) => item.textContent),
      [
        'Mark van der Wilk (Oxford)',
        'Roberta Raileanu (UCL/Google DeepMind)',
        'Ed Grefenstette (UCL/Google DeepMind)',
        'Jack Parker-Holder (UCL/Google DeepMind)',
        'Borja Gonzalez Leon (Iconic)',
        'Shimon Whiteson (Google DeepMind)',
      ],
    )
    assert.match(
      page.body.textContent,
      /join the first BOLD doctoral cohort in October 2027/,
    )
  }
})

test('The grant advert distinguishes Iconic applications and drops them at the UCL deadline', (context) => {
  const { document } = visitAdvert(context, '2027-01-08T11:59:59.999Z')
  const funding = document.querySelector('#funding-and-costs')?.parentElement
  assert.equal(
    funding?.querySelector('a[href*="ucl-epsrc-doctoral-landscape-award"]')
      ?.textContent,
    'EPSRC Doctoral Landscape Award (UELA)',
  )
  assert.match(funding?.textContent ?? '', /Iconic Interactive/)
  assert.match(funding?.textContent ?? '', /Apply separately to UCL/)

  context.mock.timers.tick(1)
  const later = renderDocument(context, <PhdPage />)
  assert.doesNotMatch(later.body.textContent, /UELA/)
  assert.match(later.body.textContent, /Apply through Oxford/)
})

test('Archived advert stays readable with the application action removed', (context) => {
  const { document } = visitAdvert(context, '2027-01-27T12:00:01Z')

  assert.match(
    document.querySelector('header')?.textContent ?? '',
    /Applications closed/,
  )
  assert.doesNotMatch(
    document.body.textContent,
    /Apply through Oxford|Applications for this grant must be submitted|studentships available|UELA/,
  )
  assert.equal(document.querySelector('header a[href="#how-to-apply"]'), null)
})

test('The PhD advert gives direct visitors a route back to Opportunities', (context) => {
  const { document, guidance } = visitAdvert(context, '2027-01-18T12:00:00Z')

  assert.match(
    document.querySelector('header')?.textContent ?? '',
    /EPSRC\/UKRI Training Grant/,
  )
  assert.match(guidance.textContent, /don’t need to apply again for this grant/)
  assert.equal(
    guidance.querySelector(
      'a[href="https://x.com/j_foerst/status/2120924950009659408"]',
    )?.textContent,
    '2 December deadline',
  )
  assert.match(guidance.textContent, /DPhil with Jakob Foerster/)
  assert.doesNotMatch(
    guidance.textContent,
    /considered for all funding opportunities/,
  )
  assert.match(guidance.textContent, /Applications for this grant/)
  assert.match(
    guidance.textContent,
    /Wednesday 27 January 2027, 12 noon UK time/,
  )
  assert.equal(
    document.querySelector('header a[href="#how-to-apply"]')?.textContent,
    'How to apply ↓',
  )
  const apply = guidance.querySelector<HTMLAnchorElement>(
    'a[href="https://www.ox.ac.uk/admissions/graduate/courses/dphil-engineering-science"]',
  )
  assert.ok(apply)
  assert.equal(apply.textContent, 'Apply through Oxford ↗')
  assert.equal(apply.target, '_blank')
})

/** Give one JSDOM visit a controllable viewport, without leaking its observer. */
function installViewport(context: TestContext) {
  const observed = new Set<Element>()
  let report: (entries: Partial<IntersectionObserverEntry>[]) => void
  let readingTop = 0

  /** Supply browser visibility changes to JSDOM, which has no layout engine. */
  class ViewportObserver {
    /** Keep the browser callback until the reader moves. */
    constructor(callback: typeof report, options: IntersectionObserverInit) {
      // Apply the top viewport inset when reporting each section's position.
      report = callback
      readingTop = -Number.parseFloat(options.rootMargin ?? '0')
    }

    /** Track the parts of the document whose visibility matters. */
    observe(target: Element) {
      // Only notify the page about elements it has registered.
      observed.add(target)
    }

    /** Stop reporting changes once the reader leaves. */
    disconnect() {
      // Unmounting should release every observed element.
      observed.clear()
    }
  }

  Object.assign(window, { IntersectionObserver: ViewportObserver })

  // The effect checks for support on window and calls the global constructor.
  const original = Object.getOwnPropertyDescriptor(
    globalThis,
    'IntersectionObserver',
  )
  Object.assign(globalThis, { IntersectionObserver: ViewportObserver })
  context.after(() => {
    if (original)
      Object.defineProperty(globalThis, 'IntersectionObserver', original)
    else Reflect.deleteProperty(globalThis, 'IntersectionObserver')
  })

  /** Describe a section's position in a short browser window. */
  function position(selector: string, top: number, bottom: number) {
    const target = document.querySelector(selector)
    assert.ok(target && observed.has(target), selector)
    // Only the area below the fixed reading position counts as visible.
    const rootBounds = new window.DOMRect(0, readingTop, 1200, 420 - readingTop)
    const visible =
      Math.min(bottom, rootBounds.bottom) - Math.max(top, rootBounds.top)
    return {
      target,
      rootBounds,
      boundingClientRect: new window.DOMRect(0, top, 1200, bottom - top),
      isIntersecting: visible >= 0,
      intersectionRatio: Math.max(0, visible) / (bottom - top),
    }
  }

  return {
    observed,
    position,
    report: (entries: Partial<IntersectionObserverEntry>[]) => report(entries),
  }
}

/** Check what both sighted visitors and screen readers see in the contents. */
function expectCurrent(id: string) {
  // There must be exactly one current link and it must match the visible text.
  const selected = document.querySelectorAll('nav a[aria-current="location"]')
  assert.equal(selected.length, 1)
  assert.equal(selected[0].getAttribute('href'), `#${id}`)
}

test('The PhD contents follow the reader across dividers and large scroll jumps', async (context) => {
  const browser = await openBrowser(
    context,
    'https://bold-lab.ai/opportunities/phd',
  )
  document.body.insertAdjacentHTML(
    'beforeend',
    '<footer id="site-footer"></footer>',
  )
  const { observed, position, report } = installViewport(context)
  await browser.render(<PhdPage />)
  const funding = 'section[aria-labelledby="funding-and-costs"]'
  const supervisors = 'section[aria-labelledby="supervisors"]'
  report([position(funding, 100, 390), position(supervisors, 390, 900)])
  expectCurrent('funding-and-costs')

  // The next heading was already visible when the reader passed the divider.
  report([position(funding, -140, 150)])
  expectCurrent('supervisors')
  report([position(funding, -100, 190)])
  expectCurrent('funding-and-costs')

  // A divider can land on a fractional pixel below the expanded menu.
  report([position(funding, -130, 160.25), position(supervisors, 160.25, 650)])
  expectCurrent('supervisors')

  // End can jump right past the last paragraph on a short screen.
  report([position(supervisors, -2900, -2410), position('footer', 70, 420)])
  expectCurrent('further-information')

  // Home can likewise land on the introduction before any section is visible.
  report([position('header', 68, 620), position('footer', 9000, 9350)])
  expectCurrent('about-bold')
  assert.equal(window.location.hash, '')
  await browser.unmount()
  assert.equal(observed.size, 0)
})
