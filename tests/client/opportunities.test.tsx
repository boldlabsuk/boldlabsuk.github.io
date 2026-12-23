/** @jsxRuntime automatic */
import assert from 'node:assert/strict'
import type { TestContext } from 'node:test'
import test from 'node:test'
import { OpportunitiesPage } from '../../src/client/opportunities/OpportunitiesPage'
import { changeSelect, openBrowser, renderDocument } from '../helpers/browser'

/** Read the public index as a new visitor arriving at a specific UK deadline. */
function visitIndex(context: TestContext, arrival: string) {
  context.mock.timers.enable({ apis: ['Date'], now: Date.parse(arrival) })
  return renderDocument(context, <OpportunitiesPage />)
}

test('The introduction links to each open route, including after UCL closes', (context) => {
  const document = visitIndex(context, '2027-01-08T11:59:59.999Z')
  const intro = document.querySelector('h1')?.parentElement
  assert.ok(intro)
  const links = intro.querySelectorAll('a[href^="#"]')
  assert.equal(links.length, 3)

  // Readers can jump directly to the relevant deadline on a small screen.
  for (const link of links) {
    const target = document.getElementById(link.hash.slice(1))
    assert.ok(target)
    assert.equal(target.getAttribute('tabindex'), '-1')
    assert.match(target.textContent, /January 2027/)
  }
  context.mock.timers.tick(1)
  const later = renderDocument(context, <OpportunitiesPage />)
  assert.equal(later.querySelectorAll('a[href^="#"]').length, 2)
  assert.equal(later.querySelector('a[href="#ucl-studentships"]'), null)
})

/** The lab's Q&A applies to every PhD route in the overview. */
test('Applicants can ask about the BOLD PhD process before choosing a route', (context) => {
  const document = visitIndex(context, '2026-12-23T09:40:00Z')
  const thread =
    'https://www.reddit.com/r/BOLDLab/comments/1ymbpet/bold_phd_ask_us_anything/'

  // Keep the discussion with the overview, ahead of the individual deadlines.
  const link = document.querySelector(`a[href="${thread}"]`)
  assert.ok(link)
  assert.match(link.parentElement?.textContent ?? '', /BOLD PhD process/)
  assert.equal(link.textContent, 'Ask us on Reddit')
  const routes = document.querySelector('[aria-label="PhD application routes"]')
  assert.ok(routes && document.defaultView)
  assert.ok(
    link.compareDocumentPosition(routes) &
      document.defaultView.Node.DOCUMENT_POSITION_FOLLOWING,
  )
})

test('UCL applicants can compare both Iconic projects and submit references on time', (context) => {
  const document = visitIndex(context, '2027-01-08T11:59:59.999Z')
  const heading = document.querySelector('h2')
  assert.equal(
    heading?.textContent,
    'Two fully funded UCL studentships with Iconic Interactive',
  )
  const ucl = heading?.closest('li')
  assert.ok(ucl)
  assert.equal(ucl.querySelector('time')?.dateTime, '2027-01-08T12:00:00Z')
  assert.match(ucl.textContent, /8 January 2027, 12 noon UK time/)
  assert.match(ucl.textContent, /four-year studentships/)
  assert.match(ucl.textContent, /£5,000 per year/)
  assert.match(ucl.textContent, /£7,000 Research Training Support Grant/)
  assert.match(ucl.textContent, /Home and international candidates/)
  assert.match(ucl.textContent, /up to three UELA projects/)
  // Applications and both references must arrive by the same deadline.
  const requirements = ucl.querySelector('time')?.closest('p')
  assert.match(
    requirements?.textContent ?? '',
    /two references.*by the deadline/i,
  )

  // Each applicant needs the right project code and named supervisors.
  const projects = ucl.querySelectorAll('h3')
  assert.equal(projects.length, 2)
  assert.match(projects[0].textContent, /Open-Ended World Modelling/)
  assert.match(
    projects[0].parentElement?.textContent ?? '',
    /2531cc1056.*Laura Toni.*Jack Parker-Holder/,
  )
  assert.match(projects[1].textContent, /Open-Ended Methods for Creativity/)
  assert.match(
    projects[1].parentElement?.textContent ?? '',
    /2531cc1044.*Tim Rocktäschel.*Roberta Raileanu/,
  )

  const links = ucl.querySelectorAll('a[href^="https://www.ucl.ac.uk/"]')
  assert.deepEqual(
    Array.from(links, (link) => link.href),
    [
      'https://www.ucl.ac.uk/engineering/4-year-fully-funded-studentship-open-ended-world-modelling-emergent-multi-agent-behaviour',
      'https://www.ucl.ac.uk/study/doctoral-school/funding/epsrc-doctoral-funding/epsrc-prospective-doctoral-students/ucl-epsrc-doctoral-landscape-award-uela-studentships',
    ],
  )
  assert.ok(
    Array.from(links).every(
      (link) =>
        link.textContent === 'Find out more' && link.target === '_blank',
    ),
  )
  assert.notEqual(links[0].ariaLabel, links[1].ariaLabel)
})

test('The two UCL projects link each named supervisor to their BOLD destination', (context) => {
  const document = visitIndex(context, '2027-01-05T10:00:00Z')
  const projects = document.querySelectorAll('li h3')
  const supervisors = document.getElementById('supervisors')?.parentElement
  assert.ok(supervisors)
  const destinations = new Map(
    Array.from(supervisors.querySelectorAll('a'), (link) => [
      link.textContent,
      link.getAttribute('href'),
    ]),
  )

  // The same person should lead to the same page in both places.
  for (const [index, names] of [
    ['Laura Toni', 'Jack Parker-Holder'],
    ['Tim Rocktäschel', 'Roberta Raileanu'],
  ].entries()) {
    const project = projects[index].parentElement
    assert.ok(project)
    const links = project.querySelectorAll('a[href^="/people"]')
    assert.deepEqual(
      Array.from(links, (link) => link.textContent),
      names,
    )
    for (const link of links) {
      assert.equal(
        link.getAttribute('href'),
        destinations.get(link.textContent),
      )
    }
    const details = project.querySelector('a[href^="https://www.ucl.ac.uk/"]')
    assert.ok(details?.ariaLabel?.includes(projects[index].textContent))
  }
})

test('December applicants can identify the grant they do not need to apply for again', (context) => {
  const document = visitIndex(context, '2026-12-21T16:45:00Z')
  assert.equal(
    document.querySelector('h1')?.textContent,
    'PhD opportunities at BOLD',
  )
  assert.match(document.body.textContent, /Missed our 2 December deadline\?/)
  assert.match(document.body.textContent, /reviewing applications/)
  assert.match(document.body.textContent, /October 2027 entry/)

  // This guidance applies to the training grant and its own application.
  const grant = document
    .querySelector('a[href="/opportunities/phd"]')
    ?.closest('li')
  assert.ok(grant)
  assert.equal(
    grant.querySelector('h2')?.textContent,
    'EPSRC/UKRI Training Grant',
  )
  assert.equal(grant.querySelector('time')?.dateTime, '2027-01-27T12:00:00Z')
  assert.match(grant.textContent, /Wednesday 27 January 2027, 12 noon UK time/)
  // The full programme details stay on the linked advert.
  assert.doesNotMatch(
    document.body.textContent,
    /10 fully funded studentships|3–4 years|Full-time/,
  )
  assert.equal(
    grant.querySelector('a[href="/opportunities/phd"]')?.textContent,
    'View the PhD advert and how to apply →',
  )
  assert.match(grant.textContent, /don’t need to apply again for this grant/)
  assert.equal(
    grant.querySelector(
      'a[href="https://x.com/j_foerst/status/2120924950009659408"]',
    )?.textContent,
    '2 December deadline',
  )
})

test('Oxford training routes link to each programme and close independently at noon', (context) => {
  const before = visitIndex(context, '2027-01-06T11:59:59.999Z')
  const aims = 'a[href="https://aims.robots.ox.ac.uk/study"]'
  const foundations =
    'a[href="https://www.ox.ac.uk/admissions/graduate/courses/fundamentals-of-ai"]'
  const first = before.querySelector(aims)
  const second = before.querySelector(foundations)
  assert.equal(first?.textContent, 'AIMS CDT, Oxford')
  assert.equal(
    second?.textContent,
    'Foundations of Artificial Intelligence for Scientific Discovery',
  )
  assert.equal(
    first.closest('p')?.querySelector('time')?.dateTime,
    '2027-01-27T12:00:00Z',
  )
  assert.equal(
    second.closest('p')?.querySelector('time')?.dateTime,
    '2027-01-06T12:00:00Z',
  )

  // Show the closest deadline before the later one.
  assert.ok(before.defaultView)
  assert.ok(
    second.compareDocumentPosition(first) &
      before.defaultView.Node.DOCUMENT_POSITION_FOLLOWING,
  )

  // A fresh visit at noon must still offer the later deadlines.
  context.mock.timers.tick(1)
  const after = renderDocument(context, <OpportunitiesPage />)
  assert.equal(after.querySelector(foundations), null)
  assert.ok(after.querySelector(aims))
  assert.match(after.body.textContent, /2531cc1056/)
  context.mock.timers.setTime(Date.parse('2027-01-08T12:00:00Z'))
  const january = renderDocument(context, <OpportunitiesPage />)
  assert.equal(january.querySelector('a[href*="ucl.ac.uk"]'), null)
  assert.ok(january.querySelector(aims))
  assert.ok(january.querySelector('a[href="/opportunities/phd"]'))
})

test('The overview lists main and adjunct supervisors for the first BOLD cohort', (context) => {
  const document = visitIndex(context, '2026-12-21T12:00:00Z')
  const supervisors = document.getElementById('supervisors')?.parentElement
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
    document.body.textContent,
    /join the first BOLD doctoral cohort in October 2027/,
  )
})

test('Supervisors link only to published BOLD groups or profiles', (context) => {
  const document = visitIndex(context, '2026-12-21T12:00:00Z')
  const supervisors = document.getElementById('supervisors')?.parentElement
  assert.ok(supervisors)

  // Use a profile when a group filter would omit the named supervisor.
  assert.deepEqual(
    Array.from(supervisors.querySelectorAll('a'), (link) => [
      link.textContent,
      link.getAttribute('href'),
    ]),
    [
      ['Jakob Foerster', '/people?supervisor=Jakob%20Foerster'],
      ['João Henriques', '/people/joao-henriques'],
      ['Ani Calinescu', '/people?supervisor=Ani%20Calinescu'],
      ['Antoine Cully', '/people?supervisor=Antoine%20Cully'],
      ['Laura Toni', '/people?supervisor=Laura%20Toni'],
      ['Tim Rocktäschel', '/people?supervisor=Tim%20Rockt%C3%A4schel'],
      ['Roberta Raileanu', '/people/roberta-raileanu'],
      ['Ed Grefenstette', '/people/ed-grefenstette'],
      ['Jack Parker-Holder', '/people/jack-parker-holder'],
      ['Borja Gonzalez Leon', '/people/borja-gonzalez-leon'],
      ['Shimon Whiteson', '/people/shimon-whiteson'],
    ],
  )
})

test('Opportunities Index leads with the funded PhD and keeps the informal invitation separate', (context) => {
  const document = visitIndex(context, '2027-01-27T11:59:59.999Z')
  const link = document.querySelector('a[href="/opportunities/phd"]')
  assert.ok(link)
  assert.equal(link.textContent, 'View the PhD advert and how to apply →')
  assert.equal(link.getAttribute('target'), null)
  const summary = document.body.textContent
  assert.doesNotMatch(summary, /UELA/)
  assert.doesNotMatch(summary, /BOLD Fellows|Fellowship|Oxford job advert/i)
  assert.equal(document.querySelector('a[href*="187853"]'), null)

  // Informal visitors should land on the invitation and the untouched selector.
  const form = document.getElementById('express-interest')
  assert.ok(form)
  assert.ok(document.defaultView)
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
})

/** Choose an interest and verify what the embedded form receives. */
async function selectRoute(slug: string) {
  const selector = await changeSelect('select', slug)
  if (!slug) return
  const frame = document.querySelector('iframe')
  assert.ok(frame)
  assert.equal(
    frame.title,
    `${selector.selectedOptions[0].textContent} Expression of Interest form`,
  )
  assert.equal(
    frame.src,
    `https://tally.so/embed/A7aa0W?route=${slug}&dynamicHeight=1`,
  )
}

/** Open the shared form and confirm that route selection replaces the frame alone. */
async function chooseRoutes(closed: boolean) {
  await selectRoute(closed ? 'phd-students' : 'visiting-students')
  const firstFrame = document.querySelector('iframe')
  assert.ok(firstFrame)
  assert.equal(new URL(firstFrame.src).searchParams.get('dynamicHeight'), '1')
  const script = document.querySelector('script')
  assert.ok(script)
  assert.equal(script.src, 'https://tally.so/widgets/embed.js')

  await selectRoute('research-engineers')
  assert.notEqual(document.querySelector('iframe'), firstFrame)
  assert.equal(firstFrame.isConnected, false)
  assert.equal(document.querySelectorAll('script').length, 1)

  return script
}

type Browser = Awaited<ReturnType<typeof openBrowser>>

/** Exercise delayed Tally loads, changed selections and cleanup in the same tab. */
async function checkEmbedLifecycle(
  context: TestContext,
  browser: Browser,
  script: HTMLScriptElement,
) {
  // Record notifications from the shared widget and resize only the active frame.
  const resizeCurrentForm = context.mock.fn(() => {
    const iframe = document.querySelector('iframe')
    if (iframe) iframe.style.height = '1400px'
  })
  const tallyWindow = window as Window & { Tally?: { loadEmbeds: () => void } }
  tallyWindow.Tally = { loadEmbeds: resizeCurrentForm }
  script.dispatchEvent(new window.Event('load'))
  assert.equal(resizeCurrentForm.mock.callCount(), 1)
  assert.equal(document.querySelector('iframe')?.style.height, '1400px')

  await selectRoute('collaborators')
  assert.equal(resizeCurrentForm.mock.callCount(), 2)
  assert.match(
    document.querySelector('.selected-route-guidance')?.textContent ?? '',
    /experienced researchers/,
  )
  await selectRoute('')
  assert.equal(document.querySelector('iframe'), null)
  script.dispatchEvent(new window.Event('load'))
  assert.equal(resizeCurrentForm.mock.callCount(), 2)

  // A pending third-party script must not invoke a stale listener after unmount.
  delete tallyWindow.Tally
  await selectRoute('masters-students')
  await browser.unmount()
  tallyWindow.Tally = { loadEmbeds: resizeCurrentForm }
  script.dispatchEvent(new window.Event('load'))
  assert.equal(resizeCurrentForm.mock.callCount(), 2)

  // A later mount reuses the script and activates only its current listener.
  delete tallyWindow.Tally
  await browser.render(<OpportunitiesPage />)
  await selectRoute('visiting-students')
  assert.equal(document.querySelectorAll('script').length, 1)
  tallyWindow.Tally = { loadEmbeds: resizeCurrentForm }
  script.dispatchEvent(new window.Event('load'))
  assert.equal(resizeCurrentForm.mock.callCount(), 3)
  assert.equal(
    new URL(document.querySelector('iframe')?.src ?? '').searchParams.get(
      'route',
    ),
    'visiting-students',
  )

  await browser.render(<OpportunitiesPage formConfig={null} />)
  assert.equal(document.querySelector('iframe'), null)
  assert.match(document.body.textContent ?? '', /Form coming soon/)
  script.dispatchEvent(new window.Event('load'))
  assert.equal(resizeCurrentForm.mock.callCount(), 3)
}

/** Check which choices a fresh page offers and which remain after the deadline. */
function checkInterestOptions(context: TestContext, closed: boolean) {
  // The homepage link should put keyboard users at the invitation, too.
  assert.equal(document.activeElement?.id, 'express-interest')
  assert.equal(document.querySelector('iframe'), null)
  assert.equal(document.querySelector('script'), null)

  if (closed) {
    assert.equal(
      document.querySelector('h1')?.textContent,
      'Express your interest in BOLD.',
    )
    assert.equal(document.querySelector('a[href="/opportunities/phd"]'), null)
    assert.doesNotMatch(
      document.body.textContent,
      /Fellows|PhD opportunities at BOLD/,
    )
  }
  // Leaving a tab open should not replace choices during an enquiry.
  context.mock.timers.tick(2000)
  assert.deepEqual(
    Array.from(document.querySelectorAll('option'), (option) => [
      option.value,
      option.textContent,
    ]),
    [
      ['', 'Choose an area of interest'],
      ...(closed ? [['phd-students', 'PhD research']] : []),
      ['visiting-students', 'a student visit'],
      ['masters-students', 'Master’s research'],
      ['research-engineers', 'research engineering'],
      ['collaborators', 'collaboration or affiliation'],
    ],
  )
}

for (const [title, arrival, closed] of [
  [
    'Opportunity selection replaces the shared form and cleans up Tally resize listeners',
    '2027-01-27T11:59:59Z',
    false,
  ],
  [
    'The deadline restores informal PhD enquiries and removes the promotion',
    '2027-01-27T12:00:00Z',
    true,
  ],
] as const) {
  test(title, async (context) => {
    context.mock.timers.enable({ apis: ['Date'], now: Date.parse(arrival) })
    const browser = await openBrowser(
      context,
      'https://bold-lab.ai/opportunities#express-interest',
    )

    // Model the position Chrome can restore before the target mounts.
    Object.defineProperty(window, 'scrollY', { value: 615 })
    window.HTMLElement.prototype.scrollIntoView = context.mock.fn()
    await browser.render(<OpportunitiesPage />)
    checkInterestOptions(context, closed)
    const script = await chooseRoutes(closed)
    await checkEmbedLifecycle(context, browser, script)
  })
}
