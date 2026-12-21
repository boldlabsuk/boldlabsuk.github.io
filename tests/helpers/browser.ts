import assert from 'node:assert/strict'
import type { TestContext } from 'node:test'
import { JSDOM } from 'jsdom'
import { act, type ReactNode } from 'react'
import type { Root } from 'react-dom/client'
import { renderToStaticMarkup, renderToString } from 'react-dom/server'

/** Read a server-rendered page without mounting its browser effects. */
export function renderDocument(
  context: TestContext,
  page: ReactNode,
): Document {
  const { window } = new JSDOM(renderToStaticMarkup(page))
  context.after(() => window.close())
  return window.document
}

/** Expose this window to React, keeping Node's original global descriptors. */
function installWindow(browser: Window & typeof globalThis) {
  const globals = {
    window: browser,
    document: browser.document,
    HTMLElement: browser.HTMLElement,
    navigator: browser.navigator,
    IS_REACT_ACT_ENVIRONMENT: true,
  }
  const previous = new Map<string, PropertyDescriptor | undefined>()
  for (const [key, value] of Object.entries(globals)) {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key))
    Object.defineProperty(globalThis, key, { configurable: true, value })
  }

  // Node supplies a getter for navigator. Restore the descriptor, including its getter.
  return () => {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else Reflect.deleteProperty(globalThis, key)
    }
  }
}

/** Open a fresh window, hydrating any initial page as a direct visitor would. */
export async function openBrowser(
  context: TestContext,
  url: string,
  page?: ReactNode,
) {
  const markup = page === undefined ? '' : renderToString(page)
  const dom = new JSDOM(`<!doctype html><main>${markup}</main>`, {
    pretendToBeVisual: true,
    url,
  })
  const restoreWindow = installWindow(dom.window)
  let root: Root | undefined

  /** Allow a new visit in the same window after the previous page unmounts. */
  async function unmount() {
    const mounted = root
    root = undefined
    if (mounted) await act(async () => mounted.unmount())
  }

  // Leave no React effects, outstanding timers or browser globals on failure.
  context.after(async () => {
    try {
      await unmount()
    } finally {
      dom.window.close()
      restoreWindow()
    }
  })

  // React checks browser input support when the client module first loads.
  const { createRoot, hydrateRoot } = await import('react-dom/client')
  const container = document.querySelector('main')
  assert.ok(container)
  if (page !== undefined) {
    await act(async () => {
      root = hydrateRoot(container, page)
    })
  }

  /** Flush effects on each render and preserve local state until unmount. */
  const render = async (element: ReactNode) => {
    root ??= createRoot(container)
    const current = root
    await act(async () => current.render(element))
  }

  return { render, unmount }
}

/** Simulate typing through the browser's input setter so React sees a change. */
export async function changeInput(selector: string, value: string) {
  const input = document.querySelector<HTMLInputElement>(selector)
  assert.ok(input, selector)
  const setValue = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value',
  )?.set
  assert.ok(setValue)
  await act(async () => {
    setValue.call(input, value)
    input.dispatchEvent(new window.Event('input', { bubbles: true }))
  })
  return input
}

/** Choose an option through the rendered control and flush React updates. */
export async function changeSelect(selector: string, value: string) {
  const select = document.querySelector<HTMLSelectElement>(selector)
  assert.ok(select, selector)
  await act(async () => {
    select.value = value
    select.dispatchEvent(new window.Event('change', { bubbles: true }))
  })
  return select
}
