import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'

const scenarios = [
  [
    'initial-url',
    'copied People Directory URL restores the visible filters and results',
  ],
  [
    'select-filter',
    'selecting a People Directory filter updates the shareable URL',
  ],
  [
    'name-search',
    'submitting a People Directory name search updates the shareable URL',
  ],
  [
    'combined-select-filters',
    'People Section, supervisor, research area, and affiliation share one URL',
  ],
  [
    'clear-filter',
    'clearing one People Directory filter preserves the other URL filters',
  ],
  [
    'history-navigation',
    'Back and Forward restore People Directory filters from session history',
  ],
]

for (const [scenario, title] of scenarios) {
  test(title, () => {
    const result = spawnSync(
      './node_modules/.bin/tsx',
      [
        '--tsconfig',
        'tsconfig.json',
        'tests/client/people-filter-url-render-case.tsx',
        scenario,
      ],
      { encoding: 'utf8' },
    )
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`.trim())
  })
}
