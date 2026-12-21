import assert from 'node:assert/strict'
import test from 'node:test'
import snapshot from '../../mocks/people.json' with { type: 'json' }
import { startPeopleStub } from '../../mocks/people-api.mjs'
import { publicPeopleSchema } from '../../src/shared/people/contract.ts'

test('The local API serves only the public v1 directory and listed portraits', async (t) => {
  const stub = await startPeopleStub()
  t.after(stub.close)

  const url = `${stub.baseUrl}/api/public/v1/people`
  const response = await fetch(url)
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /^application\/json/)
  const profiles = publicPeopleSchema.parse(await response.json())
  assert.deepEqual(profiles, snapshot)

  // Follow a published path exactly as a browser would.
  const portrait = await fetch(stub.baseUrl + profiles[0].image)
  assert.equal(portrait.status, 200)
  assert.match(portrait.headers.get('content-type'), /^image\//)
  assert.ok((await portrait.arrayBuffer()).byteLength > 0)

  // The stub exposes a read-only API, with no general access to local files.
  assert.equal((await fetch(url, { method: 'POST' })).status, 405)
  for (const path of [
    '/people.json',
    '/api/public/v1/projects',
    '/profile-assets/unlisted.webp',
    '/profile-assets/%2e%2e%2fpeople.json',
  ]) {
    assert.equal((await fetch(stub.baseUrl + path)).status, 404, path)
  }
})
