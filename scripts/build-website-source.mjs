import { execFileSync } from 'node:child_process'
import { lstat, mkdir, readdir } from 'node:fs/promises'
import { resolve, sep } from 'node:path'

const cwd = resolve(import.meta.dirname, '..')
const configFiles = [
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'next.config.ts',
  'vercel.json',
]
const publicAssets = new Set([
  'public/bold_full_vector_logo.svg',
  'public/bold_full_vector_logo_white_no_background.svg',
  'public/butterfly_swam.png',
  'public/logo_only_b_no_background_white_outline.svg',
  'public/research-pillar.svg',
  // The seven editorial thumbnails have separate approval from the live directory.
  'public/faculty/jakob-foerster.webp',
  'public/faculty/tim-rocktaschel.webp',
  'public/faculty/antoine-cully.webp',
  'public/faculty/ani-calinescu.webp',
  'public/faculty/laura-toni.webp',
  'public/faculty/roberta-raileanu.webp',
  'public/faculty/shimon-whiteson.webp',
])
const sourceFile =
  /^src\/(?:app|client|server|shared)\/(?:[\w[\]-]+\/)*[\w-]+\.(?:tsx?|css)$/

/**
 * Exports the website upload from the Git index, excluding unstaged changes.
 * @param {string} outputDirectory A new or empty directory for the upload.
 * @return {Promise<void>} Resolves when Git has written the approved files.
 * @throws {Error} If inputs fail review, the destination is unsafe or the
 *     export fails.
 */
export async function buildWebsiteSource(outputDirectory) {
  const output = resolve(outputDirectory)

  // NUL delimiters preserve filenames that contain spaces or line breaks.
  const index = execFileSync(
    'git',
    ['ls-files', '--stage', '-z', '--', ...configFiles, 'src', 'public'],
    { cwd, encoding: 'utf8' },
  )

  // Accept regular files at stage zero only, excluding symlinks and conflicts.
  const files = []
  for (const entry of index.split('\0').filter(Boolean)) {
    const file = /^100(?:644|755) [0-9a-f]+ 0\t(.+)$/.exec(entry)?.[1]
    if (!file)
      throw new Error(
        'Website inputs must be regular files without merge conflicts',
      )
    if (
      !configFiles.includes(file) &&
      !publicAssets.has(file) &&
      !sourceFile.test(file)
    ) {
      throw new Error('Unapproved file in the website upload')
    }

    // Keep dormant feature code out of the remote build context.
    if (/^src\/(?:client|shared)\/(?:news|papers)\//.test(file)) continue
    files.push(file)
  }

  // An absent configuration file never appears in the index listing.
  for (const name of configFiles) {
    if (!files.includes(name)) throw new Error(`Missing website input: ${name}`)
  }

  // Prevent redirects through an output symlink and stale files in an upload.
  await mkdir(output, { recursive: true })
  if (!(await lstat(output)).isDirectory() || (await readdir(output)).length) {
    throw new Error('Choose an empty website output directory')
  }

  // Read the approved paths from the index, leaving local edits untouched.
  execFileSync(
    'git',
    ['checkout-index', '--stdin', '-z', `--prefix=${output}${sep}`],
    { cwd, input: files.join('\0') },
  )
}

if (import.meta.main) {
  await buildWebsiteSource(process.argv[2])
}
