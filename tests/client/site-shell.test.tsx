/** @jsxRuntime automatic */
import assert from 'node:assert/strict'
import test from 'node:test'
import { JSDOM } from 'jsdom'
import { renderToStaticMarkup } from 'react-dom/server'
import { SiteFooter } from '../../src/client/components/SiteFooter'
import { SiteHeader } from '../../src/client/components/SiteHeader'

/** Verify the full brand image dimensions and loading priority on every page. */
function checkHeaderLogo(markup: string) {
  assert.match(markup, /src="\/bold_full_vector_logo\.svg"/)
  assert.match(markup, /width="1995"/)
  assert.match(markup, /height="788"/)
  assert.match(markup, /loading="eager"/)
  assert.match(markup, /decoding="sync"/)
  assert.match(markup, /fetchPriority="high"/)
  assert.doesNotMatch(markup, /favicon\.svg/)
}

test('Site Header hides the home brand slot while the hero is visible', () => {
  const hiddenBrandHeader = renderToStaticMarkup(
    <SiteHeader
      activeSection="/"
      showBrandLogo={false}
      isMenuOpen={false}
      onMenuToggle={() => {}}
    />,
  )
  checkHeaderLogo(hiddenBrandHeader)
  assert.match(hiddenBrandHeader, /class="brand brand-hidden"/)
  assert.match(hiddenBrandHeader, /aria-hidden="true"/)
  assert.match(hiddenBrandHeader, /tabindex="-1"/)
  assert.doesNotMatch(hiddenBrandHeader, /brand-logo-icon/)
  const homeHeader = JSDOM.fragment(hiddenBrandHeader)
  assert.equal(
    homeHeader.querySelector('#primary-navigation a[aria-current="page"]')
      ?.textContent,
    'Home',
  )
})

test('Site Header links the brand and first navigation item to Home on other pages', () => {
  const visibleBrandHeader = renderToStaticMarkup(
    <SiteHeader
      activeSection="/people"
      showBrandLogo
      isMenuOpen={false}
      onMenuToggle={() => {}}
    />,
  )
  checkHeaderLogo(visibleBrandHeader)
  assert.match(visibleBrandHeader, /class="brand"/)
  assert.match(visibleBrandHeader, /aria-label="BOLD Lab home"/)
  assert.match(visibleBrandHeader, /aria-current="page"/)
  assert.doesNotMatch(visibleBrandHeader, /brand-hidden/)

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

test('Site Footer shows an unlinked logo, lab social links and funding credit on Home', () => {
  const landingFooter = renderToStaticMarkup(
    <SiteFooter isBrandLinkEnabled={false} />,
  )
  assert.match(landingFooter, /<span class="footer-brand">/)
  assert.match(
    landingFooter,
    /src="\/bold_full_vector_logo_white_no_background\.svg"/,
  )
  assert.doesNotMatch(landingFooter, /<a class="footer-brand" href="\/">/)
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

test('Site Footer links the logo to Home on other pages', () => {
  const linkedFooter = renderToStaticMarkup(<SiteFooter isBrandLinkEnabled />)
  assert.match(linkedFooter, /<a class="footer-brand" href="\/">/)
  assert.match(
    linkedFooter,
    /src="\/bold_full_vector_logo_white_no_background\.svg"/,
  )
})
