import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import nextEnv from '@next/env'
import { publicApiBaseUrl } from '../src/server/config.ts'
import { peoplePath } from '../src/shared/contracts/people.ts'

const [mode, ...args] = process.argv.slice(2)
const dev = mode === 'dev' || mode === 'staging'
const local = mode === 'dev' || mode === 'preview'
const target = local ? 'local' : mode
nextEnv.loadEnvConfig(process.cwd(), dev)
process.env.BOLD_CONTENT_ENV = target

let stub
try {
  if (local && !process.env.BOLD_OS_LOCAL_API_BASE_URL?.trim()) {
    const { startPeopleStub } = await import('../mocks/people-api.mjs')
    stub = await startPeopleStub()
    process.env.BOLD_OS_LOCAL_API_BASE_URL = stub.baseUrl
  }
  const endpoint = publicApiBaseUrl(process.env) + peoplePath
  console.log(
    local
      ? `Local People API at ${endpoint}`
      : `Using the ${target} BOLD.OS public API`,
  )
  const cli = fileURLToPath(import.meta.resolve('next/dist/bin/next'))
  const child = spawn(process.execPath, [cli, dev ? 'dev' : 'start', ...args], {
    stdio: 'inherit',
  })
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => child.kill(signal))
  }
  const [code, signal] = await once(child, 'exit')
  process.exitCode = code ?? (signal === 'SIGINT' ? 0 : 1)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  await stub?.close()
}
