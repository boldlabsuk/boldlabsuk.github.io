import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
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
import { join, resolve } from 'node:path'
import test from 'node:test'
import { buildContentMock } from '../../scripts/build-content-mock.mjs'

const script = 'scripts/build-content-mock.mjs'

/** Creates an isolated build directory and removes it after the test. */
async function workspace(t) {
  const root = await mkdtemp(join(tmpdir(), 'bold-content-mock-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  return root
}

/** Keeps the round trip for each page request within the London region. */
test('Both deployment commands place their servers near Firestore', async (t) => {
  const root = await workspace(t)

  // Read the settings Vercel will receive from each isolated upload.
  for (const name of ['website-source', 'content-mock']) {
    const output = join(root, name)
    const result = spawnSync(process.execPath, [
      `scripts/build-${name}.mjs`,
      output,
    ])
    assert.equal(result.status, 0, result.stderr.toString())
    const config = await readFile(join(output, 'vercel.json'), 'utf8')
    assert.deepEqual(JSON.parse(config).regions, ['lhr1'], name)
  }
})

test('The deployed People route has no public snapshot file', async (t) => {
  const output = join(await workspace(t), 'deployment')
  const result = spawnSync(process.execPath, [script, output], {
    encoding: 'utf8',
  })
  assert.equal(result.status, 0, result.stderr)
  const config = JSON.parse(await readFile(join(output, 'vercel.json'), 'utf8'))
  assert.equal(config.framework, null)
  assert.equal(config.outputDirectory, 'public')
  // Only the API can return roster data. There must be no static fallback.
  await assert.rejects(readFile(join(output, 'public/people.json')), {
    code: 'ENOENT',
  })
  assert.ok((await readFile(join(output, 'api/public/v1/people.mjs'))).length)
  assert.equal(config.rewrites, undefined)
  // The deployed function must retain its TypeScript contract at runtime.
  assert.equal(
    config.functions['api/public/v1/people.mjs'].includeFiles,
    'src/shared/people/*.ts',
  )
})

const example = {
  slug: 'example-person',
  name: 'Example Person',
  role: 'Postdoc',
  section: 'Postdoc',
  bio: '',
  image: '/profile-assets/portrait.webp',
  researchAreas: [],
}

/** Stages a synthetic profile with the real builder and public schema. */
async function prepareMock(t, person = example) {
  const root = await workspace(t)
  await mkdir(join(root, 'mocks/profile-assets'), { recursive: true })
  await mkdir(join(root, 'scripts'))
  await cp(script, join(root, script))
  await cp('mocks/hosted-people.mjs', join(root, 'mocks/hosted-people.mjs'))
  await symlink(resolve('node_modules'), join(root, 'node_modules'), 'dir')
  await cp('src/shared/people', join(root, 'src/shared/people'), {
    recursive: true,
  })
  await writeFile(join(root, 'mocks/people.json'), JSON.stringify([person]))
  return root
}

/** Runs the command with the same working directory a publisher uses. */
function runBuild(root) {
  return spawnSync(process.execPath, [script, 'output'], {
    cwd: root,
    encoding: 'utf8',
  })
}

/** Records approved inputs so later local edits remain distinguishable. */
function commitFixture(root) {
  /** Uses a private throwaway index and checks each Git operation. */
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' })
    assert.equal(result.status, 0, result.stderr)
  }
  git('init', '--quiet')
  git('add', 'mocks', 'src')
  git(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.org',
    'commit',
    '-qm',
    'Public fixture',
  )
}

test('Only the content server, validation contract and approved portraits enter the upload', async (t) => {
  const root = await prepareMock(t)
  const source = join(root, 'mocks/profile-assets/portrait.webp')
  await cp('mocks/profile-assets/joao-henriques.webp', source)
  commitFixture(root)
  await writeFile(join(root, 'mocks/profile-assets/other.webp'), 'unlisted')
  await writeFile(join(root, 'mocks/.env'), 'excluded')
  const result = runBuild(root)
  assert.equal(result.status, 0, result.stderr)
  const output = join(root, 'output')
  assert.deepEqual((await readdir(output, { recursive: true })).sort(), [
    'api',
    'api/public',
    'api/public/v1',
    'api/public/v1/people.mjs',
    'mocks',
    'mocks/hosted-people.mjs',
    'package.json',
    'public',
    'public/profile-assets',
    'public/profile-assets/portrait.webp',
    'src',
    'src/shared',
    'src/shared/people',
    'src/shared/people/contract.ts',
    'src/shared/people/sections.ts',
    'vercel.json',
  ])
  assert.deepEqual(
    await readFile(join(output, 'public/profile-assets/portrait.webp')),
    await readFile(source),
  )
})

test('The CLI rejects private fields without reporting or writing their values', async (t) => {
  const root = await prepareMock(t, {
    ...example,
    internalId: 'sensitive-value',
  })
  await cp(
    'mocks/profile-assets/joao-henriques.webp',
    join(root, 'mocks/profile-assets/portrait.webp'),
  )
  const result = runBuild(root)
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /Invalid public People fixture/)
  assert.doesNotMatch(result.stderr + result.stdout, /sensitive-value/)
  await assert.rejects(readdir(join(root, 'output')), { code: 'ENOENT' })
})

test('An existing file in the deployment directory stops the build without overwriting anything', async (t) => {
  const root = await workspace(t)
  await writeFile(join(root, '.env'), 'not for deployment')
  await assert.rejects(buildContentMock(root), /empty directory/)
  assert.deepEqual(await readdir(root), ['.env'])
})

test('An approved portrait path cannot link to an outside file', async (t) => {
  const root = await prepareMock(t)
  await writeFile(join(root, 'local-only'), 'must not publish')
  await symlink(
    join(root, 'local-only'),
    join(root, 'mocks/profile-assets/portrait.webp'),
  )
  const result = runBuild(root)
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /regular file/)
  await assert.rejects(readdir(join(root, 'output')), { code: 'ENOENT' })
})

test('The mock asset directory itself cannot link out of the public fixture', async (t) => {
  const root = await prepareMock(t)
  const assets = join(root, 'mocks/profile-assets')
  await rm(assets, { recursive: true })
  await symlink(root, assets, 'dir')
  await writeFile(join(root, 'portrait.webp'), 'not a public asset')
  const result = runBuild(root)
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /directory/)
  await assert.rejects(readdir(join(root, 'output')), { code: 'ENOENT' })
})

test('Remote API images cannot select local files with the same basename', async (t) => {
  const root = await prepareMock(t, {
    ...example,
    image: 'https://example.org/portrait.webp',
  })
  await writeFile(
    join(root, 'mocks/profile-assets/portrait.webp'),
    'unrelated local file',
  )
  const result = runBuild(root)
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /local portrait/)
  await assert.rejects(readdir(join(root, 'output')), { code: 'ENOENT' })
})

test('The mock declares JSON at the extensionless route and disables indexing and caching', async (t) => {
  const root = await workspace(t)
  await buildContentMock(root)
  const config = JSON.parse(await readFile(join(root, 'vercel.json'), 'utf8'))
  /** Makes response headers easy to check without relying on header order. */
  const headers = (source) =>
    Object.fromEntries(
      config.headers
        .find((rule) => rule.source === source)
        .headers.map(({ key, value }) => [key.toLowerCase(), value]),
    )
  assert.match(
    headers('/api/public/v1/people')['content-type'],
    /^application\/json/,
  )
  const all = headers('/(.*)')
  assert.equal(all['cache-control'], 'no-store')
  assert.match(all['x-robots-tag'], /noindex/)
  assert.equal(all['x-content-type-options'], 'nosniff')
})

test('A symlink cannot redirect a deployment into another directory', async (t) => {
  const root = await workspace(t)
  const other = join(root, 'other')
  await mkdir(other)
  await symlink(other, join(root, 'deploy'), 'dir')
  await assert.rejects(
    buildContentMock(join(root, 'deploy')),
    /empty directory/,
  )
  assert.deepEqual(await readdir(other), [])
})

test('The deploy command requires exactly one explicit output directory', () => {
  const result = spawnSync(process.execPath, [script], { encoding: 'utf8' })
  assert.notEqual(result.status, 0)
  assert.match(
    result.stderr,
    /Usage: node scripts\/build-content-mock.mjs <output-directory>/,
  )
})

test('A non-image file named like a portrait cannot enter the deployment', async (t) => {
  const root = await prepareMock(t)
  await writeFile(
    join(root, 'mocks/profile-assets/portrait.webp'),
    'sensitive-value',
  )
  const result = runBuild(root)
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /portrait format/)
  assert.doesNotMatch(result.stderr, /sensitive-value/)
  await assert.rejects(readdir(join(root, 'output')), { code: 'ENOENT' })
})

test('An unpublished local profile edit cannot enter the hosted mock', async (t) => {
  const root = await prepareMock(t)
  await cp(
    'mocks/profile-assets/joao-henriques.webp',
    join(root, 'mocks/profile-assets/portrait.webp'),
  )
  commitFixture(root)
  await writeFile(
    join(root, 'mocks/people.json'),
    JSON.stringify([{ ...example, bio: 'Unpublished' }]),
  )
  const result = runBuild(root)
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /committed fixture/)
  await assert.rejects(readdir(join(root, 'output')), { code: 'ENOENT' })
})

test('The content upload rejects a local replacement of the approved handler', async (t) => {
  const root = await prepareMock(t)
  await cp(
    'mocks/profile-assets/joao-henriques.webp',
    join(root, 'mocks/profile-assets/portrait.webp'),
  )
  commitFixture(root)

  // A local edit must never become server code during a routine release.
  await writeFile(join(root, 'mocks/hosted-people.mjs'), 'unpublished')
  const result = runBuild(root)
  assert.notEqual(result.status, 0)
  await assert.rejects(readdir(join(root, 'output')), { code: 'ENOENT' })
})

test('The upload rejects a locally modified public contract', async (t) => {
  const root = await prepareMock(t)
  await cp(
    'mocks/profile-assets/joao-henriques.webp',
    join(root, 'mocks/profile-assets/portrait.webp'),
  )
  commitFixture(root)

  // Keep the schema valid so the check must catch the change to the source.
  const schema = join(root, 'src/shared/people/contract.ts')
  await writeFile(schema, `${await readFile(schema, 'utf8')}\n// unpublished\n`)
  const result = runBuild(root)
  assert.notEqual(result.status, 0)
  await assert.rejects(readdir(join(root, 'output')), { code: 'ENOENT' })
})
