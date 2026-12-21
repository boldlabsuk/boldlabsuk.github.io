import { execFileSync } from 'node:child_process'
import { lstat, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import {
  peoplePath,
  publicPeopleSchema,
} from '../src/shared/people/contract.ts'

const mock = new URL('../mocks/', import.meta.url)
const config = {
  framework: null,
  outputDirectory: 'public',
  headers: [
    {
      source: '/(.*)',
      headers: [
        { key: 'Cache-Control', value: 'no-store' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Robots-Tag', value: 'noindex' },
      ],
    },
    {
      source: peoplePath,
      headers: [
        { key: 'Content-Type', value: 'application/json; charset=utf-8' },
      ],
    },
  ],
  rewrites: [{ source: peoplePath, destination: '/people.json' }],
}

/** Resolves a mock input and rejects symlinks before opening its contents. */
async function regularFile(path) {
  const file = new URL(path, mock)
  if (!(await lstat(file)).isFile())
    throw new Error('Expected a regular file in the mock directory')
  return file
}

/** Checks that the bytes have the signature advertised by the image name. */
function matchesPortraitFormat(name, bytes) {
  if (name.endsWith('.webp')) {
    return (
      bytes.toString('latin1', 0, 4) === 'RIFF' &&
      bytes.toString('latin1', 8, 12) === 'WEBP'
    )
  }
  if (name.endsWith('.png')) {
    return bytes.toString('hex', 0, 8) === '89504e470d0a1a0a'
  }
  return /\.jpe?g$/.test(name) && bytes.toString('hex', 0, 3) === 'ffd8ff'
}

/** Reads the public roster without disclosing invalid fields in build logs. */
async function readRoster() {
  // Check the parent directories too, as lstat only inspects the last segment.
  for (const directory of ['../mocks', 'profile-assets']) {
    if (!(await lstat(new URL(directory, mock))).isDirectory()) {
      throw new Error('Expected a real directory in the public mock')
    }
  }
  const text = await readFile(await regularFile('people.json'), 'utf8')
  try {
    return publicPeopleSchema.parse(JSON.parse(text))
  } catch {
    throw new Error('Invalid public People fixture')
  }
}

/** Collects only the referenced local portraits, rejecting invalid images. */
async function readPortraits(people) {
  const portraits = new Map()
  for (const { image } of people) {
    // An external URL must never select a local file with a matching name.
    if (!image.startsWith('/profile-assets/'))
      throw new Error('Each mock profile needs a local portrait')
    const name = basename(image)
    if (portraits.has(name)) continue
    const portrait = await readFile(await regularFile(`profile-assets/${name}`))
    if (!matchesPortraitFormat(name, portrait))
      throw new Error('Unexpected portrait format')
    portraits.set(name, portrait)
  }
  return portraits
}

/** Rejects untracked images and local changes to any publication input. */
function requireCommittedInputs(portraits) {
  const paths = [
    'people.json',
    ...Array.from(portraits.keys(), (name) => `profile-assets/${name}`),
  ]
  const options = { cwd: mock, stdio: 'ignore' }
  try {
    execFileSync(
      'git',
      ['ls-files', '--error-unmatch', '--', ...paths],
      options,
    )
    execFileSync('git', ['diff', '--quiet', 'HEAD', '--', ...paths], options)
  } catch {
    throw new Error(
      'Build the hosted mock from the committed fixture and portraits',
    )
  }
}

/** Builds an isolated static API in a new or empty output directory. */
export async function buildContentMock(outputDirectory) {
  // Validate every input before writing anything to the deployment.
  const people = await readRoster()
  const portraits = await readPortraits(people)
  requireCommittedInputs(portraits)

  // Reusing a populated directory could publish unrelated files.
  await mkdir(outputDirectory, { recursive: true })
  if (
    !(await lstat(resolve(outputDirectory))).isDirectory() ||
    (await readdir(outputDirectory)).length
  ) {
    throw new Error('Choose a new or empty directory for the content mock')
  }
  const site = join(outputDirectory, 'public')
  const assets = join(site, 'profile-assets')
  await mkdir(assets, { recursive: true })
  for (const [name, portrait] of portraits) {
    await writeFile(join(assets, name), portrait)
  }
  await writeFile(join(site, 'people.json'), JSON.stringify(people))
  await writeFile(join(outputDirectory, 'vercel.json'), JSON.stringify(config))
}

if (import.meta.main) {
  if (process.argv.length !== 3 || !process.argv[2].trim()) {
    console.error(
      'Usage: node scripts/build-content-mock.mjs <output-directory>',
    )
    process.exitCode = 1
  } else {
    await buildContentMock(process.argv[2])
  }
}
