import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { JSDOM } from 'jsdom'

// Load the site fresh on each side of the deadline.
const closed = process.argv[2] === 'closed'
const arrival = closed ? '2027-01-27T12:00:00Z' : '2027-01-27T11:59:59Z'
mock.timers.enable({ apis: ['Date'], now: Date.parse(arrival) })
const dom = new JSDOM('<!doctype html><div id="root"></div>', {
  pretendToBeVisual: true,
  url: 'https://bold-lab.ai/opportunities#express-interest',
})
Object.defineProperties(globalThis, {
  document: { configurable: true, value: dom.window.document },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  navigator: { configurable: true, value: dom.window.navigator },
  window: { configurable: true, value: dom.window },
})
// On refresh Chrome can restore a partial scroll before React mounts the target.
Object.defineProperty(dom.window, 'scrollY', { value: 615 })
// JSDOM has no layout engine. Chrome checks the actual scroll position.
dom.window.HTMLElement.prototype.scrollIntoView = mock.fn()
globalThis.IS_REACT_ACT_ENVIRONMENT = true
const [{ act, createElement }, { createRoot }, { OpportunitiesPage }] =
  await Promise.all([
    import('react'),
    import('react-dom/client'),
    import('../../src/client/features/opportunities/OpportunitiesPage.tsx'),
  ])
const rootElement = document.getElementById('root')
assert.ok(rootElement)
const root = createRoot(rootElement)
await act(async () => root.render(createElement(OpportunitiesPage)))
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
  assert.doesNotMatch(document.body.textContent, /Fellows|Apply for a BOLD PhD/)
}
// Leaving a tab open should not replace choices during an enquiry.
mock.timers.tick(2000)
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
let resizeCalls = 0
const tallyWindow = window as Window & { Tally?: { loadEmbeds: () => void } }
tallyWindow.Tally = { loadEmbeds: resizeCurrentForm }
script.dispatchEvent(new dom.window.Event('load'))
assert.equal(resizeCalls, 1)
assert.equal(document.querySelector('iframe')?.style.height, '1400px')

await selectRoute('collaborators')
assert.equal(resizeCalls, 2)
assert.match(
  document.querySelector('.selected-route-guidance')?.textContent ?? '',
  /experienced researchers/,
)
await selectRoute('')
assert.equal(document.querySelector('iframe'), null)
script.dispatchEvent(new dom.window.Event('load'))
assert.equal(resizeCalls, 2)

// A pending third-party script must not invoke a stale listener after unmount.
delete tallyWindow.Tally
await selectRoute('masters-students')
await act(async () => root.unmount())
tallyWindow.Tally = { loadEmbeds: resizeCurrentForm }
script.dispatchEvent(new dom.window.Event('load'))
assert.equal(resizeCalls, 2)

// A later mount reuses the script and activates only its current listener.
delete tallyWindow.Tally
const remountedRoot = createRoot(rootElement)
await act(async () => remountedRoot.render(createElement(OpportunitiesPage)))
await selectRoute('visiting-students')
assert.equal(document.querySelectorAll('script').length, 1)
tallyWindow.Tally = { loadEmbeds: resizeCurrentForm }
script.dispatchEvent(new dom.window.Event('load'))
assert.equal(resizeCalls, 3)
assert.equal(
  new URL(document.querySelector('iframe')?.src ?? '').searchParams.get(
    'route',
  ),
  'visiting-students',
)
await act(async () =>
  remountedRoot.render(createElement(OpportunitiesPage, { formConfig: null })),
)
assert.equal(document.querySelector('iframe'), null)
assert.match(document.body.textContent ?? '', /Form coming soon/)
script.dispatchEvent(new dom.window.Event('load'))
assert.equal(resizeCalls, 3)
await act(async () => remountedRoot.unmount())
dom.window.close()

/** Choose an interest and verify what the embedded form receives. */
async function selectRoute(slug: string) {
  // Change the real select so every choice exercises its visible position.
  const selector = document.querySelector('select')
  assert.ok(selector)
  await act(async () => {
    selector.value = slug
    selector.dispatchEvent(new dom.window.Event('change', { bubbles: true }))
  })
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

/** Stand in for the external Tally resizing script. */
function resizeCurrentForm() {
  // Record whether the current iframe gets the resize notification.
  resizeCalls += 1
  const iframe = document.querySelector('iframe')
  if (iframe) iframe.style.height = '1400px'
}
