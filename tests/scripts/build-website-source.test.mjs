import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'

const command = 'scripts/build-website-source.mjs'
const website = [
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'next.config.ts',
  'vercel.json',
  'src/app/layout.tsx',
  'src/app/page.tsx',
  'src/app/people/[slug]/page.tsx',
  'src/client/styles/components.css',
  'src/server/people.ts',
  'src/shared/contracts/people.ts',
  'public/bold_full_vector_logo.svg',
  'public/butterfly_swam.png',
]

async function fixture(t) {
  const cwd = await mkdtemp(join(tmpdir(), 'bold-site-source-'))
  t.after(() => rm(cwd, { recursive: true, force: true }))
  const output = join(cwd, 'build')
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')),
  )
  function git(...args) {
    execFileSync('git', args, { cwd, env })
  }
  async function put(name, contents) {
    const file = join(cwd, name)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, contents)
  }
  git('init', '--quiet')
  await cp(command, join(cwd, command))
  for (const file of website) await put(file, 'approved')
  await put('our_people.json', 'synthetic source')
  await put('mocks/people.json', 'test-only data')
  await put('legacy/profile-assets/unused.png', 'unused')
  git('add', '--force', '.')
  const run = () =>
    spawnSync(process.execPath, [command, output], {
      cwd,
      env,
      encoding: 'utf8',
    })
  return { cwd, output, run, put, git }
}

test('The website upload contains only reviewed Next.js sources, configuration and approved assets', async (t) => {
  const { output, run, put } = await fixture(t)
  await put('.env.local', 'private configuration')
  await put('src/client/scratch.ts', 'untracked')
  await put('src/app/page.tsx', 'unstaged')
  const result = run()
  assert.equal(result.status, 0, result.stderr)
  const files = await readdir(output, { recursive: true, withFileTypes: true })
  const names = files
    .filter((file) => file.isFile())
    .map((file) => join(file.parentPath, file.name).slice(output.length + 1))
  assert.deepEqual(names.sort(), website.toSorted())
  assert.equal(
    await readFile(join(output, 'src/app/page.tsx'), 'utf8'),
    'approved',
  )
})

test('The website upload refuses to mix in files left in a previous output directory', async (t) => {
  const { run, put, output } = await fixture(t)
  await put('build/leftover.csv', 'keep me')
  const result = run()
  assert.notEqual(result.status, 0)
  assert.deepEqual(await readdir(output), ['leftover.csv'])
})

test('A newly tracked file in public requires explicit approval before deployment', async (t) => {
  const { run, put, git } = await fixture(t)
  await put('public/extra-photo.png', 'new image')
  git('add', 'public/extra-photo.png')
  const result = run()
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /unapproved/i)
})

test('A tracked data file in the application source blocks the website upload', async (t) => {
  const { run, put, git } = await fixture(t)
  await put('src/shared/content/private.json', 'synthetic data')
  git('add', 'src/shared/content/private.json')
  const result = run()
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /unapproved/i)
})

test('A staged symlink cannot masquerade as application code', async (t) => {
  const { cwd, run, git } = await fixture(t)
  await symlink('../../our_people.json', join(cwd, 'src/server/data.ts'))
  git('add', 'src/server/data.ts')
  const result = run()
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /regular file/i)
})

test('An output symlink cannot direct the package into another folder', async (t) => {
  const { cwd, output, run } = await fixture(t)
  const target = join(cwd, 'elsewhere')
  await mkdir(target)
  await symlink(target, output)
  assert.notEqual(run().status, 0)
  assert.deepEqual(await readdir(target), [])
})

test('The website upload fails if a required configuration file is absent from the index', async (t) => {
  const { git, run } = await fixture(t)
  git('update-index', '--force-remove', 'package-lock.json')
  const result = run()
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /package-lock\.json/)
})

/** Keeps unpublished sections available to editors in the checkout only. */
test('Website uploads omit inactive News and Papers code, data and styles', async (t) => {
  const { run, put, git, output } = await fixture(t)
  // Model each kind of inactive input that would otherwise be eligible.
  for (const section of ['news', 'papers']) {
    await put(`src/client/${section}/Page.tsx`, 'inactive')
    await put(`src/client/${section}/styles.css`, 'inactive')
    await put(`src/shared/${section}/content.ts`, 'inactive')
  }
  git('add', 'src')
  const result = run()
  assert.equal(result.status, 0, result.stderr)
  const paths = await readdir(output, { recursive: true })
  assert.equal(
    paths.some((path) => /\/(news|papers)\//.test(path)),
    false,
  )
})
