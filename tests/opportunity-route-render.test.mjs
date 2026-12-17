import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'

const scenarios = [
  [
    'phd-contents-case.tsx',
    'The PhD contents follow the reader across dividers and large scroll jumps',
  ],
  [
    'phd-first-render-case.tsx',
    'A direct PhD visit displays the complete advert on the first render',
  ],
  [
    'phd-advert-case.tsx',
    'Archived advert stays readable with the application action removed',
    'closed',
  ],
  [
    'phd-advert-case.tsx',
    'The PhD advert gives direct visitors a route back to Opportunities',
  ],
  [
    'opportunities-index-render-case.tsx',
    'UCL studentships have a separate application and earlier deadline',
    'ucl-open',
  ],
  [
    'opportunities-index-render-case.tsx',
    'Opportunities Index leads with the funded PhD and keeps the informal invitation separate',
  ],
  [
    'opportunities-interaction-case.tsx',
    'Opportunity selection replaces the shared form and cleans up Tally resize listeners',
  ],
  [
    'opportunities-interaction-case.tsx',
    'The deadline restores informal PhD enquiries and removes the promotion',
    'closed',
  ],
]

for (const [filename, title, ...args] of scenarios) {
  test(title, () => {
    const result = spawnSync(
      './node_modules/.bin/tsx',
      [
        '--tsconfig',
        'tsconfig.app.json',
        '--import',
        './tests/static-asset-loader.mjs',
        `tests/${filename}`,
        ...args,
      ],
      { cwd: process.cwd(), encoding: 'utf8' },
    )
    assert.equal(
      result.status,
      0,
      `${result.stdout.trim()}\n${result.stderr.trim()}`.trim(),
    )
  })
}
