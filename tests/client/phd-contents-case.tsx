import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import PhdPage from '../../src/client/features/opportunities/PhdPage'

const { window } = new JSDOM(
  '<main></main><footer id="site-footer"></footer>',
  {
    url: 'https://bold-lab.ai/opportunities/phd',
  },
)
const { document } = window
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
Object.assign(globalThis, {
  window,
  document,
  IS_REACT_ACT_ENVIRONMENT: true,
  IntersectionObserver: ViewportObserver,
})
const main = document.querySelector('main')
assert.ok(main)
const root = createRoot(main)
await act(async () => root.render(createElement(PhdPage)))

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

/** Check what both sighted visitors and screen readers see in the contents. */
function expectCurrent(id: string) {
  // There must be exactly one current link and it must match the visible text.
  const selected = document.querySelectorAll('nav a[aria-current="location"]')
  assert.equal(selected.length, 1)
  assert.equal(selected[0].getAttribute('href'), `#${id}`)
}

const funding = 'section[aria-labelledby="funding-and-costs"]'
const supervisors = 'section[aria-labelledby="supervisors"]'
report([position(funding, 100, 390), position(supervisors, 390, 900)])
expectCurrent('funding-and-costs')

// The next heading was already visible when the reader passed the divider.
report([position(funding, -140, 150)])
expectCurrent('supervisors')
report([position(funding, -100, 190)])
expectCurrent('funding-and-costs')

// With the menu expanded a heading can land a fraction below its 196px offset.
report([position(funding, -130, 160.25), position(supervisors, 160.25, 650)])
expectCurrent('supervisors')

// End can jump right past the last paragraph on a short screen.
report([position(supervisors, -2900, -2410), position('footer', 70, 420)])
expectCurrent('further-information')

// Home can likewise land on the introduction before any section is visible.
report([position('header', 68, 620), position('footer', 9000, 9350)])
expectCurrent('about-bold')
assert.equal(window.location.hash, '')
await act(async () => root.unmount())
assert.equal(observed.size, 0)
