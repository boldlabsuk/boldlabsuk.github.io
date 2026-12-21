import { execFileSync } from 'node:child_process'
import {
  copyFile,
  lstat,
  mkdir,
  readdir,
  readFile,
  writeFile,
} from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import {
  peoplePath,
  publicPeopleSchema,
} from '../src/shared/people/contract.ts'

const mock = new URL('../mocks/', import.meta.url)
const contractFiles = ['contract.ts', 'sections.ts']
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
  regions: ['lhr1'],
  functions: {
    'api/public/v1/people.mjs': { includeFiles: 'src/shared/people/*.ts' },
  },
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
    'hosted-people.mjs',
    ...contractFiles.map((name) => `../src/shared/people/${name}`),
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

/** Packages only the read-only function, its validation contract and runtime. */
async function writeContentServer(output) {
  // These dependencies belong to the isolated content server alone.
  const manifest = {
    private: true,
    type: 'module',
    engines: { node: '24.x' },
    dependencies: {
      '@google-cloud/firestore': '9.4.1',
      '@vercel/oidc': '6.0.6',
      'google-auth-library': '11.4.1',
      zod: '4.4.3',
    },
  }
  await writeFile(join(output, 'package.json'), JSON.stringify(manifest))
  const handler = join(output, 'api/public/v1')
  const shared = join(output, 'src/shared/people')
  await mkdir(handler, { recursive: true })
  await mkdir(shared, { recursive: true })
  await mkdir(join(output, 'mocks'))
  await copyFile(
    await regularFile('hosted-people.mjs'),
    join(output, 'mocks/hosted-people.mjs'),
  )
  for (const name of contractFiles) {
    await copyFile(
      await regularFile(`../src/shared/people/${name}`),
      join(shared, name),
    )
  }
  await writeFile(
    join(handler, 'people.mjs'),
    "export { default } from '../../../mocks/hosted-people.mjs'\n",
  )
}

/** Builds an isolated Firestore API in a new or empty output directory. */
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
  await writeContentServer(outputDirectory)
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
