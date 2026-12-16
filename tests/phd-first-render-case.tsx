import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'

// Visit a shared link and capture the first page that actually reaches the DOM.
const { window } = new JSDOM('<div id="root"></div>', {
  url: 'https://bold-lab.ai/opportunities/phd/',
  pretendToBeVisual: true,
})
const { document } = window
Object.defineProperties(globalThis, {
  document: { configurable: true, value: document },
  window: { configurable: true, value: window },
})

/** Stop at the first page a visitor could see, before a later render replaces it. */
function observeFirstPage(resolve: () => void) {
  // Ignore document setup until the site has mounted its main content.
  const observer = new window.MutationObserver(() => {
    if (document.querySelector('main')) {
      observer.disconnect()
      resolve()
    }
  })
  observer.observe(document.body, { childList: true, subtree: true })
}

const firstRender = new Promise<void>(observeFirstPage)
await import('../src/main.tsx')
await firstRender
const main = document.querySelector('main')
assert.ok(main)
assert.match(main.querySelector('h1')?.textContent ?? '', /BOLD PhD/)
assert.equal(main.querySelectorAll('h2').length, 9)
assert.ok(main.querySelector('#how-to-apply'))
