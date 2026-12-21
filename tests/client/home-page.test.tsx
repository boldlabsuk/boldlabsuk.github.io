/** @jsxRuntime automatic */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { HomePage } from '../../src/client/home/HomePage'

// Read the same server-rendered page for the visible copy and section markup.
const homePage = renderToStaticMarkup(<HomePage />)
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
    'Reflection AI',
    'How BOLD Works, and Why the UK',
    'Phase 1: Broad Exploration',
    'Phase 2: Gated Scaling',
    'Phase 3: Deep Mission Execution',
    'At a Glance',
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

test('The hero presents the lab highlights', () => {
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

test('Research Pillar lead links change colour and show a pointer', async () => {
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
  assert.match(interactiveRule.groups.declarations, /color:\s*#026aa7;/)
})
