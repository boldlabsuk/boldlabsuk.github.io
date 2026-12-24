/** @jsxRuntime automatic */
import assert from 'node:assert/strict'
import test from 'node:test'
import { act } from 'react'
import { SiteHeader } from '../../src/client/components/SiteHeader'
import { NewsPage } from '../../src/client/news/NewsPage'
import { NewsPostPage } from '../../src/client/news/NewsPostPage'
import { PapersPage } from '../../src/client/papers/PapersPage'
import { changeInput, changeSelect, openBrowser } from '../helpers/browser'

const selectedPaperFilters = [
  ['#paper-year', '2026'],
  ['#paper-area', 'Agents'],
  ['#paper-type', 'conference'],
  ['#paper-venue', 'International Conference on Learning Representations'],
  ['#paper-author', 'BOLD Lab'],
]

/** Checks both states of the compact menu on Home. */
test('The mobile menu toggles the navigation and links to Opportunities', async (context) => {
  const { render } = await openBrowser(context, 'https://bold-lab.ai/')

  await render(<SiteHeader activeSection="/" />)
  const toggle = document.querySelector<HTMLButtonElement>('.menu-toggle')
  assert.ok(toggle)
  assert.equal(toggle.getAttribute('aria-expanded'), 'false')
  // Expand the menu to reach the same destinations offered on desktop.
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

/** Covers the wordmark and the text link when the route stays the same. */
test('Returning to the top from either Home link closes the mobile menu', async (context) => {
  await openBrowser(
    context,
    'https://bold-lab.ai/#team',
    <SiteHeader activeSection="/" />,
  )
  const toggle = document.querySelector<HTMLButtonElement>('header button')
  assert.ok(toggle)

  // The same header remains mounted when following a fragment link.
  const links = document.querySelectorAll<HTMLAnchorElement>(
    'header a[href="#top"]',
  )
  assert.equal(links.length, 2)
  for (const link of links) {
    await act(async () => toggle.click())
    assert.equal(toggle.getAttribute('aria-expanded'), 'true')
    await act(async () => link.click())
    assert.equal(toggle.getAttribute('aria-expanded'), 'false')
  }
})

/** Checks where keyboard navigation resumes after dismissing the menu. */
test('Escape closes the mobile menu and restores focus to its button', async (context) => {
  await openBrowser(
    context,
    'https://bold-lab.ai/people',
    <SiteHeader activeSection="/people" />,
  )
  const toggle = document.querySelector<HTMLButtonElement>('header button')
  const home = document.querySelector<HTMLAnchorElement>('nav a[href="/"]')
  assert.ok(toggle)
  assert.ok(home)

  await act(async () => toggle.click())
  // Start inside the menu so that hiding the links could otherwise lose focus.
  home.focus()
  assert.equal(document.activeElement, home)
  await act(async () => {
    home.dispatchEvent(
      new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    )
  })
  assert.equal(toggle.getAttribute('aria-expanded'), 'false')
  assert.equal(document.activeElement, toggle)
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
