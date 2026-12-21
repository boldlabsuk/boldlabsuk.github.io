/** @jsxRuntime automatic */
import assert from 'node:assert/strict'
import type { TestContext } from 'node:test'
import test from 'node:test'
import { OpportunitiesPage } from '../../src/client/opportunities/OpportunitiesPage'
import { changeSelect, openBrowser, renderDocument } from '../helpers/browser'

/** Check the main application and return the Oxford funding routes that precede UCL. */
function checkApplicationRoutes(document: Document) {
  assert.equal(
    document.querySelector('h1')?.textContent,
    'Apply for a BOLD PhD',
  )
  const link = document.querySelector<HTMLAnchorElement>(
    'a[href="/opportunities/phd"]',
  )
  assert.ok(link)
  assert.equal(link.textContent, 'View programme and how to apply →')
  assert.equal(link.getAttribute('target'), null)

  // Introduce the other routes after the main application link.
  const pathsHeading = link.nextElementSibling
  assert.ok(pathsHeading)
  assert.equal(pathsHeading.tagName, 'H2')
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

  return { link, routes }
}

/** Check the funded call and the informal form that follows it at either deadline. */
function visitIndex(context: TestContext, arrival: string) {
  context.mock.timers.enable({ apis: ['Date'], now: Date.parse(arrival) })
  const document = renderDocument(context, <OpportunitiesPage />)
  const { link, routes } = checkApplicationRoutes(document)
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

  return { document, routes }
}

test('UCL studentships have a separate application and earlier deadline', (context) => {
  const { routes } = visitIndex(context, '2027-01-08T11:59:59.999Z')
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
})

test('Opportunities Index leads with the funded PhD and keeps the informal invitation separate', (context) => {
  const { document } = visitIndex(context, '2027-01-27T11:59:59.999Z')
  assert.doesNotMatch(document.body.textContent, /UELA/)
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
      /Fellows|Apply for a BOLD PhD/,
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
