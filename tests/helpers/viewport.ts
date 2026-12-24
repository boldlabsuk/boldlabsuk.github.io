import assert from 'node:assert/strict'
import type { TestContext } from 'node:test'

/** Give one JSDOM visit a controllable viewport, without leaking its observer. */
export function installViewport(context: TestContext) {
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
