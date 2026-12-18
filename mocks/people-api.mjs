import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname } from 'node:path'
import {
  peoplePath,
  publicPeopleSchema,
} from '../src/shared/contracts/people.ts'

const database = new URL('./people.json', import.meta.url)
const imageTypes = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
}

// Recheck the file on every request, including portrait withdrawals. Reuse
// validation for the burst of portrait requests after a directory loads.
let current
async function readPeople() {
  const text = await readFile(database, 'utf8')
  if (text !== current?.text) {
    const people = publicPeopleSchema.parse(JSON.parse(text))
    current = { text, people }
  }
  return current.people
}

export async function startPeopleStub(port = 0) {
  const server = createServer(async (request, response) => {
    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('X-Content-Type-Options', 'nosniff')
    const path = request.url
    const directory = path === peoplePath
    if (!directory && !path.startsWith('/profile-assets/')) {
      return response.writeHead(404).end()
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return response.writeHead(405, { Allow: 'GET, HEAD' }).end()
    }
    try {
      const people = await readPeople()
      if (directory) {
        response.setHeader('Content-Type', 'application/json; charset=utf-8')
        return response.end(JSON.stringify(people))
      }
      // Only exact paths from validated public profiles can select a file.
      const portrait = people.find(({ image }) => image === path)?.image
      if (!portrait) return response.writeHead(404).end()
      const bytes = await readFile(new URL(`.${portrait}`, import.meta.url))
      response.setHeader('Content-Type', imageTypes[extname(portrait)])
      response.end(bytes)
    } catch {
      console.error(
        'Check the public People fixture and portraits with npm test.',
      )
      response.writeHead(500).end()
    }
  })
  server.listen(port, '127.0.0.1')
  await once(server, 'listening')
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  }
}

if (import.meta.main) {
  const stub = await startPeopleStub(4100)
  console.log(`People stub listening on ${stub.baseUrl}${peoplePath}`)
}
