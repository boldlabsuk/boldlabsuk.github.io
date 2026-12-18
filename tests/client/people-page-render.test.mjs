import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'

test('People Page initial render hides active filters and reset controls', () => {
  const result = spawnSync(
    './node_modules/.bin/tsx',
    ['--tsconfig', 'tsconfig.json', 'tests/client/people-page-render-case.tsx'],
    { encoding: 'utf8' },
  )

  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`.trim())
})
