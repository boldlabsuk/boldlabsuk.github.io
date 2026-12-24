/** @jsxRuntime automatic */
import assert from 'node:assert/strict'
import test from 'node:test'
import { JSDOM } from 'jsdom'
import { renderToStaticMarkup } from 'react-dom/server'
import { SiteFooter } from '../../src/client/components/SiteFooter'
import { SiteHeader } from '../../src/client/components/SiteHeader'

/** Verify the full brand image dimensions and loading priority on every page. */
function checkHeaderLogo(markup: string) {
  // Reserve the correct image proportions before the first browser paint.
  assert.match(markup, /src="\/bold_full_vector_logo\.svg"/)
  assert.match(markup, /width="1995"/)
  assert.match(markup, /height="788"/)
  assert.match(markup, /loading="eager"/)
  assert.match(markup, /decoding="sync"/)
  assert.match(markup, /fetchPriority="high"/)
  assert.doesNotMatch(markup, /favicon\.svg/)
}

/** Checks that returning to the opening works before JavaScript loads. */
test('The brand and Home link return to the top from the first render on Home', () => {
  const markup = renderToStaticMarkup(<SiteHeader activeSection="/" />)
  checkHeaderLogo(markup)

  // Both ways home should keep the reader on the current document.
  const header = JSDOM.fragment(markup)
  const brand = header.querySelector('a[aria-label="BOLD Lab home"]')
  const home = header.querySelector('nav a[aria-current="page"]')
  assert.ok(brand?.querySelector('img'))
  assert.equal(brand?.getAttribute('href'), '#top')
  assert.equal(home?.textContent, 'Home')
  assert.equal(home?.getAttribute('href'), '#top')
})

/** Verifies the return path from an interior page. */
test('Site Header links the brand and first navigation item to Home on other pages', () => {
  const visibleBrandHeader = renderToStaticMarkup(
    <SiteHeader activeSection="/people" />,
  )
  checkHeaderLogo(visibleBrandHeader)
  assert.match(visibleBrandHeader, /class="brand"/)
  assert.match(visibleBrandHeader, /aria-label="BOLD Lab home"/)
  assert.match(visibleBrandHeader, /aria-current="page"/)

  // The current page changes the destination of both links together.
  const header = JSDOM.fragment(visibleBrandHeader)
  const homeLink = header.querySelector('#primary-navigation a')
  assert.equal(homeLink?.textContent, 'Home')
  assert.equal(homeLink?.getAttribute('href'), '/')
  assert.equal(
    homeLink?.getAttribute('href'),
    header.querySelector('a.brand')?.getAttribute('href'),
  )
  assert.equal(homeLink?.nextElementSibling?.textContent, 'Our People')
})

/** Checks the static content shared by every footer. */
test('Site Footer shows the wordmark, lab social links and funding credit', () => {
  const landingFooter = renderToStaticMarkup(<SiteFooter />)
  assert.match(
    landingFooter,
    /src="\/bold_full_vector_logo_white_no_background\.svg"/,
  )
  // Only the approved public channels should be visible.
  assert.doesNotMatch(landingFooter, /contact@example\.ac\.uk/)
  assert.doesNotMatch(landingFooter, /mailto:contact@example\.ac\.uk/)
  assert.match(
    landingFooter,
    /href="https:\/\/www\.linkedin\.com\/company\/british-open-ended-learning-discovery-lab"/,
  )
  assert.match(landingFooter, /href="https:\/\/x\.com\/bold_lab_ai"/)
  assert.doesNotMatch(landingFooter, /href="https:\/\/github\.com"/)
  assert.match(landingFooter, /data-social-link-key="linkedin"/)
  assert.match(landingFooter, /data-social-link-key="twitter"/)
  assert.doesNotMatch(landingFooter, /data-social-link-key="github"/)
  assert.match(
    landingFooter,
    /Supported by funding from the Engineering and Physical Sciences Research Council \(EPSRC\)\./,
  )
})

/** Keeps the lab's ongoing community beside its other social accounts. */
test('The footer links to r/BOLDLab after X and LinkedIn', () => {
  const footer = JSDOM.fragment(renderToStaticMarkup(<SiteFooter />))
  const links = footer.querySelectorAll(
    'nav[aria-label="Professional links"] a',
  )

  // Visitors should reach the community even after a specific Q&A ends.
  assert.deepEqual(
    Array.from(links, (link) => link.getAttribute('aria-label')),
    ['X for BOLD Lab', 'LinkedIn for BOLD Lab', 'Reddit for BOLD Lab'],
  )
  assert.equal(
    links[2].getAttribute('href'),
    'https://www.reddit.com/r/BOLDLab/',
  )
  assert.ok(links[2].querySelector('svg[data-icon="reddit"]'))
})
