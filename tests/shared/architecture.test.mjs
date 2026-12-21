import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, relative, resolve, sep } from 'node:path'
import test from 'node:test'
import ts from 'typescript'

// Check both path aliases and relative imports, including type-only imports.
// In particular, the application must never depend on the HTTP stub or its data.
const allowed = {
  app: ['app', 'client', 'server', 'shared'],
  client: ['client', 'shared'],
  server: ['server', 'shared'],
  shared: ['shared'],
}

test('Source imports respect the client, server and public contract boundaries', async () => {
  const root = resolve('src')
  const files = await readdir(root, { recursive: true })
  for (const file of files.filter((name) => /\.tsx?$/.test(name))) {
    const layer = file.split(sep)[0]
    const text = await readFile(resolve(root, file), 'utf8')
    const { importedFiles } = ts.preProcessFile(text, true, true)
    for (const { fileName: specifier } of importedFiles) {
      if (!specifier.startsWith('.') && !specifier.startsWith('@/')) continue
      const path = specifier.startsWith('@/')
        ? resolve(root, specifier.slice(2))
        : resolve(root, dirname(file), specifier)
      const imported = relative(root, path).split(sep)[0]
      assert.ok(
        allowed[layer]?.includes(imported),
        `${file} imports ${specifier}`,
      )
    }
  }
})

/** Rejects internal intake files even when someone has force-added them. */
test('The website index contains only public roster inputs', () => {
  // Read names only so a failure never prints the private data.
  const index = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  const intake =
    /(?:^|\/)(?:incoming\/|context\/|our_people\.json$|[^/]+\.(?:csv|xlsx|zip)$)/i
  for (const path of index.split('\0')) {
    assert.ok(!intake.test(path), 'Remove private intake material from Git')
  }
})
