import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { SiteHeader } from '../../src/client/components/layout/SiteHeader'

const hiddenBrandHeader = renderToStaticMarkup(
  createElement(SiteHeader, {
    activeSection: '/',
    showBrandLogo: false,
    isMenuOpen: false,
    onMenuToggle: () => {},
  }),
)

assert.match(hiddenBrandHeader, /class="brand brand-hidden"/)
assert.match(hiddenBrandHeader, /aria-hidden="true"/)
assert.match(hiddenBrandHeader, /tabindex="-1"/)
assert.match(hiddenBrandHeader, /src="\/bold_full_vector_logo\.svg"/)
assert.match(hiddenBrandHeader, /width="1995"/)
assert.match(hiddenBrandHeader, /height="788"/)
assert.match(hiddenBrandHeader, /loading="eager"/)
assert.match(hiddenBrandHeader, /decoding="sync"/)
assert.match(hiddenBrandHeader, /fetchPriority="high"/)
assert.doesNotMatch(hiddenBrandHeader, /favicon\.svg/)
assert.doesNotMatch(hiddenBrandHeader, /brand-logo-icon/)

const visibleBrandHeader = renderToStaticMarkup(
  createElement(SiteHeader, {
    activeSection: '/people',
    showBrandLogo: true,
    isMenuOpen: false,
    onMenuToggle: () => {},
  }),
)

assert.match(visibleBrandHeader, /class="brand"/)
assert.match(visibleBrandHeader, /aria-label="BOLD Lab home"/)
assert.match(visibleBrandHeader, /src="\/bold_full_vector_logo\.svg"/)
assert.match(visibleBrandHeader, /width="1995"/)
assert.match(visibleBrandHeader, /height="788"/)
assert.match(visibleBrandHeader, /loading="eager"/)
assert.match(visibleBrandHeader, /decoding="sync"/)
assert.match(visibleBrandHeader, /fetchPriority="high"/)
assert.match(visibleBrandHeader, /aria-current="page"/)
assert.doesNotMatch(visibleBrandHeader, /favicon\.svg/)
assert.doesNotMatch(visibleBrandHeader, /brand-hidden/)

const header = new JSDOM(visibleBrandHeader).window.document
const homeLink = header.querySelector('#primary-navigation a')
assert.equal(homeLink?.textContent, 'Home')
assert.equal(homeLink?.getAttribute('href'), '/')
assert.equal(
  homeLink?.getAttribute('href'),
  header.querySelector('a.brand')?.getAttribute('href'),
)
assert.equal(homeLink?.nextElementSibling?.textContent, 'Our People')
const homeHeader = new JSDOM(hiddenBrandHeader).window.document
assert.equal(
  homeHeader.querySelector('#primary-navigation a[aria-current="page"]')
    ?.textContent,
  'Home',
)
