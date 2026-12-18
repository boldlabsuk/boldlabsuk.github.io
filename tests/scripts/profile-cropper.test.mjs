import assert from 'node:assert/strict'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'

const example = {
  slug: 'cropper-example',
  name: 'Cráfter Example',
  role: 'Postdoc',
  section: 'Postdoc',
  image: '/profile-assets/original.webp',
  bio: '',
  researchAreas: [],
}

async function createCropperWorkspace(context, people = [example]) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'bold-cropper-test-'))
  context.after(() => rm(directory, { recursive: true, force: true }))
  await Promise.all(
    [
      'scripts',
      'src/shared/contracts',
      'mocks/profile-assets',
      'public',
      'input',
    ].map((name) => mkdir(path.join(directory, name), { recursive: true })),
  )
  for (const name of [
    'scripts/profile-cropper.mjs',
    'scripts/profile-cropper.html',
  ]) {
    await cp(name, path.join(directory, name))
  }

  // Reuse the real validator with a temporary snapshot and isolated portraits.
  const schema = 'src/shared/contracts/people.ts'
  await symlink(path.resolve(schema), path.join(directory, schema))
  await writeFile(
    path.join(directory, 'mocks/people.json'),
    JSON.stringify(people),
  )
  return directory
}

function listManifest(directory, ...args) {
  return spawnSync(
    process.execPath,
    ['scripts/profile-cropper.mjs', '--list', ...args],
    {
      cwd: directory,
      encoding: 'utf8',
    },
  )
}

test('Roster mode defaults to mock portraits and preserves the declared filename for separate output', async (context) => {
  const directory = await createCropperWorkspace(context)
  const portrait = 'mocks/profile-assets/original.webp'
  await writeFile(path.join(directory, portrait), 'fixture')
  for (const [args, target] of [
    [[], portrait],
    [['--output-dir', 'output'], 'output/original.webp'],
  ]) {
    const { status, stdout, stderr } = listManifest(directory, ...args)
    assert.equal(status, 0, stderr)
    assert.deepEqual(stdout.trim().split('\t'), [
      example.slug,
      example.name,
      'mock-portrait',
      portrait,
      target,
    ])
  }
})

test('Remote portrait URLs cannot become local crop targets', async (context) => {
  const directory = await createCropperWorkspace(context, [
    { ...example, image: 'https://example.org/original.webp' },
  ])
  await writeFile(path.join(directory, 'input/original.webp'), 'fixture')
  const result = listManifest(directory, '--source-dir', 'input')
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /needs a local portrait/)
})

test('Folder mode matches the public image, slug, display name and trailing name', async (context) => {
  const directory = await createCropperWorkspace(context)
  for (const [file, matchedBy] of [
    ['Original.WEBP', 'filename'],
    ['cropper-example.png', 'slug'],
    ['Crafter Example.jpg', 'slug'],
    ['team - Cráfter Example.pdf', 'trailing-name'],
  ]) {
    const input = path.join(directory, 'input', file)
    await writeFile(input, 'fixture')
    const { status, stdout, stderr } = listManifest(
      directory,
      '--source-dir',
      'input',
    )
    assert.equal(status, 0, stderr)
    assert.deepEqual(stdout.trim().split('\t'), [
      example.slug,
      example.name,
      `folder-${matchedBy}`,
      `input/${file}`,
      'mocks/profile-assets/original.webp',
    ])
    await rm(input)
  }
})

test('Unmatched portraits require output outside public and the mock portraits, including symlinks', async (context) => {
  const directory = await createCropperWorkspace(context)
  await writeFile(path.join(directory, 'input/unknown.png'), 'fixture')
  await symlink(
    path.join(directory, 'public'),
    path.join(directory, 'public-alias'),
    'dir',
  )
  await symlink(
    path.join(directory, 'mocks/profile-assets'),
    path.join(directory, 'mock-alias'),
    'dir',
  )
  for (const args of [
    [],
    ['--output-dir', 'public'],
    ['--output-dir', 'public/other'],
    ['--output-dir', 'public-alias'],
    ['--output-dir', 'mocks/profile-assets'],
    ['--output-dir', 'mocks/profile-assets/other'],
    ['--output-dir', 'mock-alias'],
  ]) {
    const result = listManifest(directory, '--source-dir', 'input', ...args)
    assert.notEqual(result.status, 0)
    assert.match(
      result.stderr,
      /Unmatched portrait.*--output-dir outside public and mocks\/profile-assets/,
    )
  }
  const result = listManifest(
    directory,
    '--source-dir',
    'input',
    '--output-dir',
    'output',
  )
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /folder-unmatched.*output\/unknown\.webp/)
})

test('Folder mode refuses ambiguous names and multiple inputs for a single portrait', async (context) => {
  const directory = await createCropperWorkspace(context, [
    example,
    { ...example, slug: 'second-person', image: '/profile-assets/another.png' },
  ])
  const ambiguous = path.join(directory, 'input/Crafter Example.png')
  await writeFile(ambiguous, 'fixture')
  assert.match(
    listManifest(directory, '--source-dir', 'input').stderr,
    /Ambiguous cropper match/,
  )
  await rm(ambiguous)
  await writeFile(path.join(directory, 'input/original.webp'), 'fixture')
  await writeFile(path.join(directory, 'input/cropper-example.jpg'), 'fixture')
  assert.match(
    listManifest(directory, '--source-dir', 'input').stderr,
    /same output asset/,
  )
})

function startCropper(directory) {
  const child = spawn(
    process.execPath,
    ['scripts/profile-cropper.mjs', '--source-dir', 'input', '--port', '24177'],
    { cwd: directory, stdio: ['ignore', 'pipe', 'pipe'] },
  )
  const ready = new Promise((resolve, reject) => {
    let output = ''
    child.stdout.on('data', (chunk) => {
      output += chunk
      const match = output.match(/Profile cropper: (http:\/\/127\.0\.0\.1:\d+)/)
      if (match) resolve(match[1])
    })
    child.once('error', reject)
    child.once('exit', (code) => reject(new Error(`Cropper exited: ${code}`)))
  })
  return { child, ready }
}

async function checkCropperPage(baseUrl) {
  const response = await fetch(baseUrl)
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /text\/html/)
  assert.match(await response.text(), /<title>BOLD Profile Cropper<\/title>/)
  const missing = await fetch(`${baseUrl}/missing`)
  assert.equal(missing.status, 404)
  assert.equal(await missing.text(), 'Not found')
}

async function saveExampleCrop(baseUrl) {
  const response = await fetch(`${baseUrl}/api/save-crop`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: 'cropper-example',
      crop: { x: 100, y: -5, size: 50 },
    }),
  })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), {
    ok: true,
    id: 'cropper-example',
    slug: 'cropper-example',
    saved: true,
    crop: { x: 8, y: 0, size: 24 },
  })
}

test('cropper serves matched images and saves a constrained square crop', {
  skip: spawnSync('magick', ['-version']).status !== 0,
  timeout: 20000,
}, async (context) => {
  const directory = await createCropperWorkspace(context)
  execFileSync('magick', [
    '-size',
    '32x24',
    'xc:red',
    path.join(directory, 'input/original.webp'),
  ])
  const { child, ready } = startCropper(directory)
  context.after(async () => {
    if (child.exitCode === null) {
      child.kill()
      await once(child, 'exit')
    }
  })
  const baseUrl = await ready
  await checkCropperPage(baseUrl)
  const { entries } = await (await fetch(`${baseUrl}/api/manifest`)).json()
  assert.equal(entries.length, 1)
  assert.equal(entries[0].name, example.name)
  assert.equal(entries[0].sourceKind, 'folder-filename')
  assert.equal(entries[0].saved, false)
  const image = await fetch(`${baseUrl}/image/cropper-example`)
  assert.equal(image.status, 200)
  assert.equal(image.headers.get('content-type'), 'image/jpeg')
  await saveExampleCrop(baseUrl)
  assert.deepEqual(await (await fetch(`${baseUrl}/api/status`)).json(), {
    total: 1,
    saved: 1,
    remaining: 0,
  })
  const saved = await (await fetch(`${baseUrl}/api/manifest`)).json()
  assert.deepEqual(saved.entries[0].crop, { x: 8, y: 0, size: 24 })
  const output = path.join(directory, 'mocks/profile-assets/original.webp')
  assert.equal(
    execFileSync('magick', ['identify', '-format', '%wx%h', output], {
      encoding: 'utf8',
    }),
    '640x640',
  )
  assert.ok((await readFile(output)).length > 0)
})
