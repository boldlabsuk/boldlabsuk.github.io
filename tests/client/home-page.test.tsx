/** @jsxRuntime automatic */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { JSDOM } from 'jsdom'
import { renderToStaticMarkup } from 'react-dom/server'
import { HomePage } from '../../src/client/home/HomePage'
import { openBrowser } from '../helpers/browser'
import { installViewport } from '../helpers/viewport'

// Read the same server-rendered page for the visible copy and section markup.
const homePage = renderToStaticMarkup(<HomePage />)
const page = JSDOM.fragment(homePage)
const renderedText = homePage
  .replace(/<[^>]+>/g, ' ')
  .replaceAll('&amp;', '&')
  .replaceAll('&#x27;', "'")
  .replaceAll('&quot;', '"')
  .replace(/\s+/g, ' ')

test('Home Page orders and labels the sections and links to the Expression of Interest', () => {
  assert.match(
    homePage,
    /href="\/opportunities#express-interest">Express interest<\/a>/,
  )
  assert.doesNotMatch(homePage, />Join BOLD<\/a>/)

  // Every named section after the hero needs a corresponding accessible label.
  const orderedSectionIds = [
    'home-hero-title',
    'vision-title',
    'pillars-title',
    'team-title',
    'operating-title',
    'glance-title',
  ]

  let previousIndex = -1
  for (const sectionId of orderedSectionIds) {
    const sectionIndex = homePage.indexOf(`id="${sectionId}"`)

    assert.ok(sectionIndex > previousIndex, `${sectionId} is out of order`)
    previousIndex = sectionIndex
  }

  for (const labelledSectionId of orderedSectionIds.slice(1)) {
    assert.match(homePage, new RegExp(`aria-labelledby="${labelledSectionId}"`))
  }
})

test('Home Page renders the approved brief without superseded wording', () => {
  for (const expectedCopy of [
    'Building the next AI paradigm.',
    'A world-leading academic lab catalyzing open frontier AI research',
    'The current paradigm is that scale is all you need.',
    'BOLD aims to pioneer AI breakthroughs that are radically more compute-efficient and safer.',
    'Three Initial Research Pillars',
    'Rethinking foundational neural network optimization.',
    'Pioneering multi-agent coordination as a core training component',
    'Developing resource-agile paradigms',
    'The Team & Track Record',
    'Jakob Foerster (Oxford)',
    'alumni have gone on to work at OpenAI, Anthropic, Google DeepMind, Reflection AI and the UK AI Security Institute.',
    'They have also co-founded companies including Helical and Weco AI',
    'How BOLD Works, and Why the UK',
    'Phase 1: Broad Exploration',
    'Phase 2: Gated Scaling',
    'Phase 3: Deep Mission Execution',
    'At a Glance',
    'Model University-led, committed to open source and open science',
    'Founding labs',
    'Accelerating open frontier AI research for Europe’s AI sovereignty.',
  ]) {
    assert.ok(renderedText.includes(expectedCopy), expectedCopy)
  }

  assert.doesNotMatch(
    renderedText,
    /Backed by the Field's Leaders|scientific advisory board and endorsers/,
  )
  assert.doesNotMatch(renderedText, /Our Bets/)
  assert.doesNotMatch(
    renderedText,
    /Advisors Sutton, Silver, Abbeel, Precup, Larochelle & more/,
  )
  assert.doesNotMatch(
    renderedText,
    /The next paradigm will not come from scale alone/,
  )
  assert.doesNotMatch(
    renderedText,
    /Each direction is designed to test Our Bets/,
  )
  assert.doesNotMatch(renderedText, /\[a\]|\[b\]|coretraining|Jakob Forester/)
})

/** Check the reading order and the space shared by the three highlights. */
test('The hero presents the lab highlights below both the text and butterfly', () => {
  // The complete introduction comes before the highlights at every width.
  const metrics = page.querySelector('dl[aria-label="Lab highlights"]')
  assert.equal(
    metrics?.previousElementSibling?.querySelector('img')?.getAttribute('src'),
    '/butterfly_swam.png',
  )
  assert.equal(
    page.querySelector('.home-hero-subtitle')?.textContent,
    'British Open-ended Learning and Discovery',
  )
  assert.match(homePage, /class="hero-metrics"/)
  assert.match(homePage, /aria-label="Lab highlights"/)
  for (const expectedMetricCopy of [
    '3 Universities Oxford, UCL, and Imperial working as one lab.',
    '2 Bets Breakthroughs remain possible, and academia needs a new model.',
    '3 Research Directions A focused programme for open-ended learning and discovery.',
  ]) {
    assert.ok(renderedText.includes(expectedMetricCopy), expectedMetricCopy)
  }
})

const pillarsSection = homePage.slice(
  homePage.indexOf('aria-labelledby="pillars-title"'),
  homePage.indexOf('aria-labelledby="team-title"'),
)

test('Each Research Pillar reuses an accessible decorative graphic in its own colours', () => {
  const pillarGraphics =
    pillarsSection.match(
      /<svg\b[^>]*class="pillar-item-icon[^>]*>[\s\S]*?<\/svg>/g,
    ) ?? []

  assert.equal(pillarGraphics.length, 3)
  assert.doesNotMatch(pillarsSection, /<img\b[^>]*research-pillar\.svg/)

  const expectedPillarTones = [
    ['pillar-tone-dark-aqua', '#538FA1', '#E3E3E1'],
    ['pillar-tone-blue-periwinkle', '#6D89AC', '#E3E3E1'],
    ['pillar-tone-dark-violet', '#8781A9', '#E3E3E1'],
  ] as const

  for (const [index, pillarGraphic] of pillarGraphics.entries()) {
    const [toneClass, dark, light] = expectedPillarTones[index]

    assert.match(pillarGraphic, new RegExp(`class="[^"]*${toneClass}[^"]*"`))
    assert.match(
      pillarGraphic,
      new RegExp(
        `style="[^"]*--pillar-dark:${dark};--pillar-light:${light}[^"]*"`,
      ),
    )
    assert.match(pillarGraphic, /aria-hidden="true"/)
    assert.match(pillarGraphic, /focusable="false"/)
    assert.match(
      pillarGraphic,
      /<use href="[^"]*research-pillar\.svg#research-pillar"><\/use>/,
    )
  }
})

test('The Research Pillar list links each lead to the corresponding supervisor filter', () => {
  assert.match(
    pillarsSection,
    /<ol class="editorial-list pillar-list" role="list">/,
  )

  for (const [lead, encodedLead] of [
    ['Laura Toni', 'Laura%20Toni'],
    ['Jakob Foerster', 'Jakob%20Foerster'],
    ['Antoine Cully', 'Antoine%20Cully'],
  ] as const) {
    assert.match(
      pillarsSection,
      new RegExp(
        `<a class="supervisor-link" href="/people\\?supervisor=${encodedLead}">Lead: ${lead}</a>`,
      ),
    )
  }

  assert.doesNotMatch(pillarsSection, />0[123]</)
})

test('Home Page gives the static hero logo and image high loading priority', () => {
  assert.match(homePage, /class="home-hero-logo"/)
  assert.match(homePage, /src="\/bold_full_vector_logo\.svg"/)
  assert.match(homePage, /width="1995"/)
  assert.match(homePage, /height="788"/)
  assert.match(homePage, /loading="eager"/)
  assert.match(homePage, /decoding="sync"/)
  assert.match(homePage, /fetchPriority="high"/)

  assert.match(homePage, /class="home-hero-image"/)
  assert.match(homePage, /src="\/butterfly_swam\.png"/)
  assert.match(
    homePage,
    /<img class="home-hero-image" src="\/butterfly_swam\.png" width="1086" height="1448" loading="eager" decoding="sync" fetchPriority="high" alt=""/,
  )
})

test('Research Pillar leads darken and underline on hover and keyboard focus', async () => {
  const linkStyles = await readFile('src/client/styles/components.css', 'utf8')
  const restingRule = linkStyles.match(
    /\.supervisor-link\s*\{(?<declarations>[^}]*)\}/,
  )

  assert.ok(restingRule?.groups)
  assert.match(restingRule.groups.declarations, /color:\s*inherit;/)
  assert.match(restingRule.groups.declarations, /cursor:\s*pointer;/)
  assert.match(restingRule.groups.declarations, /transition:\s*none;/)

  const interactiveRule = linkStyles.match(
    /\.supervisor-link:hover,\s*\.supervisor-link:focus-visible\s*\{(?<declarations>[^}]*)\}/,
  )

  assert.ok(interactiveRule?.groups)
  // The underline keeps the change visible even without colour perception.
  assert.match(interactiveRule.groups.declarations, /color:\s*var\(--navy\);/)
  assert.match(
    interactiveRule.groups.declarations,
    /text-decoration:\s*underline;/,
  )
})

/** Follow every chapter link as a visitor opening the static homepage. */
test('Each chapter link leads to its labelled section in reading order', () => {
  const links = page.querySelectorAll('nav[aria-label="On this page"] a')
  const ids = ['vision', 'pillars', 'team', 'operating', 'glance']

  // Bookmarks to the existing headings remain valid alongside the new links.
  assert.equal(links.length, ids.length)
  for (const [index, id] of ids.entries()) {
    const section = page.getElementById(id)
    const heading = section?.querySelector('h2')
    assert.equal(links[index].getAttribute('href'), `#${id}`)
    assert.equal(heading?.id, `${id}-title`)
    assert.equal(heading?.textContent, links[index].textContent)
    assert.equal(section?.getAttribute('aria-labelledby'), heading?.id)
  }
})

/** Reading changes the current chapter without moving focus or adding history. */
test('The chapter underline follows large jumps, reversals and leaving the article', async (context) => {
  const browser = await openBrowser(context, 'https://bold-lab.ai/#vision')
  const { observed, position, report } = installViewport(context)
  await browser.render(<HomePage />)
  const first = document.querySelector<HTMLAnchorElement>('a[href="#vision"]')
  assert.ok(first)
  first.focus()

  // Reversing on a shared edge leaves the original chapter in view.
  report([position('#vision', 140, 400)])
  report([position('#pillars', 346, 800)])
  report([position('#pillars', 430, 850)])
  assert.equal(first.getAttribute('aria-current'), 'location')

  // The browser can report the entering chapter before the departing one.
  report([position('#vision', 140, 600)])
  assert.equal(first.getAttribute('aria-current'), 'location')
  report([position('#team', 140, 600), position('#vision', -1700, -980)])
  assert.equal(
    document.querySelector('[aria-current]')?.getAttribute('href'),
    '#team',
  )
  report([position('#team', 800, 1000), position('#vision', 140, 600)])
  assert.equal(first.getAttribute('aria-current'), 'location')

  // No chapter is selected when the hero fills the viewport.
  report([position('#vision', 800, 1200)])
  assert.equal(document.querySelector('[aria-current]'), null)
  assert.equal(document.activeElement, first)
  assert.equal(window.location.hash, '#vision')
  await browser.unmount()
  assert.equal(observed.size, 0)
})

/** Each labelled chapter has one decorative icon from the shared public drawing. */
test('Chapter landmarks show the five approved icons without additional focus stops', async () => {
  const sprite = JSDOM.fragment(
    await readFile('public/research-pillar.svg', 'utf8'),
  )
  const icons = ['eye', 'parthenon', 'people', 'network', 'grid']

  // Check the actual public drawing so a misspelled fragment cannot go unnoticed.
  const chapters = page.querySelectorAll('section[id][aria-labelledby]')
  assert.equal(chapters.length, icons.length)
  for (const [index, section] of chapters.entries()) {
    const marker = section.querySelector('svg')
    assert.equal(marker?.getAttribute('aria-hidden'), 'true')
    assert.equal(marker?.getAttribute('focusable'), 'false')
    const symbol = `chapter-${icons[index]}`
    assert.equal(
      marker?.querySelector('use')?.getAttribute('href'),
      `/research-pillar.svg#${symbol}`,
    )
    assert.equal(
      sprite.getElementById(symbol)?.getAttribute('viewBox'),
      '0 0 24 24',
    )
  }
})

/** The short opening claim should stand alone above the research argument. */
test('The Vision has six paragraphs with the approved opening and closing claims', () => {
  const paragraphs = page.querySelectorAll('#vision p')

  // These breaks let readers scan the section without shortening the copy.
  assert.equal(paragraphs.length, 6)
  assert.equal(
    paragraphs[0].textContent,
    'The current paradigm is that scale is all you need.',
  )
  assert.match(
    paragraphs[5].textContent,
    /^BOLD aims to pioneer AI breakthroughs/,
  )
})

/** Check each faculty name, destination and portrait in editorial order. */
test('Seven linked faculty share six entries with distinct lazy portraits', () => {
  const team = page.getElementById('team')
  const profiles = [
    ['Jakob Foerster', 'jakob-foerster'],
    ['Tim Rocktäschel', 'tim-rocktaschel'],
    ['Antoine Cully', 'antoine-cully'],
    ['Anisoara Calinescu', 'ani-calinescu'],
    ['Laura Toni', 'laura-toni'],
    ['Roberta Raileanu', 'roberta-raileanu'],
    ['Shimon Whiteson', 'shimon-whiteson'],
  ]
  assert.ok(team)
  const links = team.querySelectorAll('h3 a')
  const portraits = team.querySelectorAll('img')
  assert.equal(links.length, 7)
  assert.equal(portraits.length, 7)

  // Portraits are decorative because the adjacent links already name each person.
  for (const [index, [name, slug]] of profiles.entries()) {
    assert.equal(links[index].textContent, name)
    assert.equal(links[index].getAttribute('href'), `/people/${slug}`)
    const image = portraits[index]
    assert.equal(image.getAttribute('src'), `/faculty/${slug}.webp`)
    assert.equal(image.getAttribute('alt'), '')
    assert.equal(image.getAttribute('loading'), 'lazy')
    assert.equal(image.getAttribute('decoding'), 'async')
    assert.equal(image.width, 64)
    assert.equal(image.height, 64)
  }

  // Laura and Roberta have a single shared description.
  const entries = team.querySelectorAll('li')
  assert.equal(entries.length, 6)
  assert.equal(entries[4].querySelectorAll('h3 a').length, 2)
  assert.equal(entries[4].querySelectorAll('p').length, 1)
  assert.equal(entries[4].querySelectorAll('img').length, 2)
})

/** Keep phase budgets scannable and the mission at the end of the article. */
test('The three research phases emphasise their budgets before the closing summary', () => {
  const phases = page.querySelectorAll('#operating li')

  // Both visual numbers and project budgets should follow the approved order.
  assert.equal(phases.length, 3)
  for (const [index, hours] of ['~5K', '~200K', '~700K'].entries()) {
    assert.equal(
      phases[index].querySelector('[aria-hidden]')?.textContent,
      `0${index + 1}`,
    )
    assert.equal(
      phases[index].querySelector('strong')?.textContent,
      `${hours} GPU hours`,
    )
  }
  assert.equal(
    page.querySelector('#glance + section')?.getAttribute('aria-label'),
    'BOLD mission statement',
  )
})
