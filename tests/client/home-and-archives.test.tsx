/** @jsxRuntime automatic */
import assert from 'node:assert/strict'
import test from 'node:test'
import { act, useState } from 'react'
import { SiteHeader } from '../../src/client/components/SiteHeader'
import { HeroLogoVisibility } from '../../src/client/home/HeroLogo'
import { HomePage } from '../../src/client/home/HomePage'
import { NewsPage } from '../../src/client/news/NewsPage'
import { NewsPostPage } from '../../src/client/news/NewsPostPage'
import { PapersPage } from '../../src/client/papers/PapersPage'
import { changeInput, changeSelect, openBrowser } from '../helpers/browser'

/** Connect the header and the hero through the visibility context. */
function HomeShell() {
  const [isHeroVisible, setIsHeroVisible] = useState(true)
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  return (
    <>
      <SiteHeader
        activeSection="/"
        showBrandLogo={!isHeroVisible}
        isMenuOpen={isMenuOpen}
        onMenuToggle={() => setIsMenuOpen((previous) => !previous)}
      />
      <HeroLogoVisibility value={setIsHeroVisible}>
        <HomePage />
      </HeroLogoVisibility>
    </>
  )
}

/** Queue layout changes so the test can advance one browser frame at a time. */
function controlFrames() {
  const frames = new Map<number, FrameRequestCallback>()
  let nextFrameId = 0
  window.requestAnimationFrame = (callback) => {
    frames.set(++nextFrameId, callback)
    return nextFrameId
  }
  window.cancelAnimationFrame = (frameId) => frames.delete(frameId)

  /** Leave frames scheduled by these callbacks for the next update. */
  async function flushFrames() {
    await act(async () => {
      for (const [frameId, callback] of [...frames]) {
        frames.delete(frameId)
        callback(0)
      }
    })
  }

  return { frames, flushFrames }
}

const selectedPaperFilters = [
  ['#paper-year', '2026'],
  ['#paper-area', 'Agents'],
  ['#paper-type', 'conference'],
  ['#paper-venue', 'International Conference on Learning Representations'],
  ['#paper-author', 'BOLD Lab'],
]

test('The Home header shows the brand when the hero scrolls out of view and releases its listeners on exit', async (context) => {
  const { render } = await openBrowser(context, 'https://bold-lab.ai/')
  const { frames, flushFrames } = controlFrames()

  assert.equal('IntersectionObserver' in window, false)
  await render(<HomeShell />)
  const logo = document.querySelector<HTMLImageElement>('.home-hero-logo')
  const header = document.querySelector<HTMLElement>('.site-header')
  assert.ok(logo)
  assert.ok(header)
  // JSDOM has no layout engine. Place the logo on either side of the threshold.
  let logoTop = 0
  logo.getBoundingClientRect = () => new window.DOMRect(0, logoTop, 300, 788)
  header.getBoundingClientRect = () => new window.DOMRect(0, 0, 1000, 100)
  await flushFrames()
  assert.ok(document.querySelector('.brand-hidden'))

  logoTop = -499
  window.dispatchEvent(new window.Event('scroll'))
  window.dispatchEvent(new window.Event('scroll'))
  assert.equal(frames.size, 1)
  await flushFrames()
  assert.ok(document.querySelector('a.brand'))

  logoTop = -498
  window.dispatchEvent(new window.Event('resize'))
  await flushFrames()
  assert.ok(document.querySelector('.brand-hidden'))

  logoTop = window.innerHeight
  logo.dispatchEvent(new window.Event('load'))
  await flushFrames()
  assert.ok(document.querySelector('a.brand'))

  window.dispatchEvent(new window.Event('scroll'))
  assert.equal(frames.size, 1)
  // Detached elements and old window listeners should stop scheduling work.
  await render(null)
  assert.equal(frames.size, 0)
  logo.dispatchEvent(new window.Event('load'))
  window.dispatchEvent(new window.Event('scroll'))
  window.dispatchEvent(new window.Event('resize'))
  assert.equal(frames.size, 0)
})

test('The mobile menu toggles the navigation and links to Opportunities', async (context) => {
  const { render } = await openBrowser(context, 'https://bold-lab.ai/')

  await render(<HomeShell />)
  const toggle = document.querySelector<HTMLButtonElement>('.menu-toggle')
  assert.ok(toggle)
  assert.equal(toggle.getAttribute('aria-expanded'), 'false')
  await act(async () => toggle.click())
  assert.equal(toggle.getAttribute('aria-expanded'), 'true')
  assert.ok(document.querySelector('#primary-navigation.nav-links-open'))
  assert.equal(
    document.querySelector('#primary-navigation a[href="/opportunities"]')
      ?.textContent,
    'Opportunities',
  )
  await act(async () => toggle.click())
  assert.equal(toggle.getAttribute('aria-expanded'), 'false')
  assert.equal(document.querySelector('.nav-links-open'), null)
})

test('News keeps the featured posts visible while filtering the archive', async (context) => {
  const { render } = await openBrowser(context, 'https://bold-lab.ai/')

  await render(<NewsPage />)
  assert.equal(
    document.querySelectorAll('.featured-news-layout article').length,
    3,
  )
  await changeInput('#news-search', 'no matching news anywhere')
  assert.match(document.body.textContent, /No news posts match/)
  assert.equal(
    document.querySelectorAll('.featured-news-layout article').length,
    3,
  )
  await changeInput('#news-search', '')
  const blogFilter = [
    ...document.querySelectorAll<HTMLButtonElement>('.filter-chip'),
  ].find((button) => button.textContent === 'Blog')
  assert.ok(blogFilter)
  await act(async () => blogFilter.click())
  assert.equal(blogFilter.getAttribute('aria-pressed'), 'true')
  assert.equal(document.querySelectorAll('.archive-grid article').length, 1)
  assert.match(
    document.querySelector('.archive-grid')?.textContent ?? '',
    /Why open-ended learning needs public evaluation/,
  )
})

test('Papers combines all filters and restores the original results on reset', async (context) => {
  const { render } = await openBrowser(context, 'https://bold-lab.ai/')

  await render(<PapersPage />)
  const initialCount = document.querySelector('.result-count')?.textContent
  const initialResults = document.querySelector('.year-group-list')?.textContent
  for (const [selector, value] of selectedPaperFilters) {
    await changeSelect(selector, value)
  }
  assert.match(
    document.querySelector('.result-count')?.textContent ?? '',
    /Showing 1 of/,
  )
  assert.match(
    document.querySelector('.year-group-list')?.textContent ?? '',
    /Autocurricula/,
  )
  await changeInput('#paper-search', 'no matching papers anywhere')
  assert.match(document.body.textContent, /No papers match/)
  assert.match(
    document.querySelector('.result-count')?.textContent ?? '',
    /Showing 0 of/,
  )
  const reset = document.querySelector<HTMLButtonElement>(
    '.button-filter-reset',
  )
  assert.ok(reset)
  await act(async () => reset.click())
  assert.equal(
    document.querySelector<HTMLInputElement>('#paper-search')?.value,
    '',
  )
  for (const [selector] of selectedPaperFilters) {
    assert.equal(
      document.querySelector<HTMLSelectElement>(selector)?.value,
      'All',
    )
  }
  assert.equal(
    document.querySelector('.result-count')?.textContent,
    initialCount,
  )
  assert.equal(
    document.querySelector('.year-group-list')?.textContent,
    initialResults,
  )
})

test('News presents internal articles, external summaries, social posts and a missing article fallback', async (context) => {
  const { render } = await openBrowser(context, 'https://bold-lab.ai/')

  await render(<NewsPostPage slug="bold-lab-launch" />)
  assert.equal(document.querySelectorAll('.article-body p').length, 3)
  assert.ok(document.querySelector('.article-card-compact'))
  await render(<NewsPostPage slug="external-policy-roundtable" />)
  assert.equal(document.querySelectorAll('.article-body p').length, 1)
  assert.match(
    document.querySelector('.article-body')?.textContent ?? '',
    /Lab members contributed evidence/,
  )
  assert.equal(
    document.querySelector('.article-detail a.button')?.getAttribute('href'),
    'https://example.ac.uk/news/ai-policy-roundtable',
  )
  await render(<NewsPostPage slug="social-launch-thread" />)
  assert.equal(
    document.querySelector('.social-embed a')?.textContent,
    'Open social post',
  )
  await render(<NewsPostPage slug="missing-post" />)
  assert.match(document.body.textContent, /Page not found/i)
})
