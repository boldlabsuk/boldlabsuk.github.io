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
  'public/bold_full_vector_logo_no_background.svg',
  'public/bold_full_vector_logo_white_no_background.svg',
  'public/butterfly_swam.png',
  'public/favicon.svg',
  'public/logo_only_b_no_background.svg',
  'public/logo_only_b_no_background_white_outline.svg',
  'public/logo_only_b_white_no_background.svg',
  'public/research-pillar.svg',
])
const sourceFile =
  /^src\/(?:app|client|server|shared)\/(?:[\w[\]-]+\/)*[\w-]+\.(?:tsx?|css)$/

// Export indexed content only. Local edits and untracked files stay on disk.
export async function buildWebsiteSource(outputDirectory) {
  const output = resolve(outputDirectory)
  const index = execFileSync(
    'git',
    ['ls-files', '--stage', '-z', '--', ...configFiles, 'src', 'public'],
    { cwd, encoding: 'utf8' },
  )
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
    files.push(file)
  }
  for (const name of configFiles) {
    if (!files.includes(name)) throw new Error(`Missing website input: ${name}`)
  }
  await mkdir(output, { recursive: true })
  if (!(await lstat(output)).isDirectory() || (await readdir(output)).length) {
    throw new Error('Choose an empty website output directory')
  }
  execFileSync(
    'git',
    ['checkout-index', '--stdin', '-z', `--prefix=${output}${sep}`],
    { cwd, input: files.join('\0') },
  )
}

if (import.meta.main) {
  await buildWebsiteSource(process.argv[2])
}
