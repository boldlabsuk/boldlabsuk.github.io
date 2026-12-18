import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:http'
import test from 'node:test'
import { promisify } from 'node:util'
import { startPeopleStub } from '../../mocks/people-api.mjs'
import {
  verifyHostedMock,
  verifyProtectedPreview,
} from '../../scripts/verify-deployment.mjs'

test('A hosted mock must match the published directory and serve its portrait data', async (t) => {
  const api = await startPeopleStub()
  t.after(api.close)
  assert.equal(await verifyHostedMock(api.baseUrl), 130)
})

async function hostedSite(t, handler) {
  const server = createServer(handler)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  return `http://127.0.0.1:${server.address().port}`
}

test('The preview check fails for anonymously accessible website content', async (t) => {
  const origin = await hostedSite(t, (_, res) => res.end('Welcome'))
  await assert.rejects(verifyProtectedPreview(origin), /protection/)
})

test('A protected homepage cannot hide an unprotected People directory', async (t) => {
  const origin = await hostedSite(t, (req, res) =>
    res.writeHead(req.url === '/people' ? 200 : 401).end(),
  )
  await assert.rejects(verifyProtectedPreview(origin), /protection/)
})

test('The preview command confirms protected routes without sending credentials', async (t) => {
  const origin = await hostedSite(t, (req, res) =>
    res.writeHead(req.headers.authorization ? 200 : 401).end(),
  )
  const { stdout } = await promisify(execFile)(process.execPath, [
    'scripts/verify-deployment.mjs',
    'preview',
    origin,
  ])
  assert.match(stdout, /Preview protection confirmed/)
})

test('The mock deployment command reports how many portraits it verified', async (t) => {
  const api = await startPeopleStub()
  t.after(api.close)
  const { stdout } = await promisify(execFile)(process.execPath, [
    'scripts/verify-deployment.mjs',
    'mock',
    api.baseUrl,
  ])
  assert.match(stdout, /130 profiles and portraits/)
})

test('A working API with an exposed source file fails verification', async (t) => {
  const api = await startPeopleStub()
  t.after(api.close)
  const origin = await hostedSite(t, async (req, res) => {
    if (req.url === '/our_people.json') return res.end('unexpected source file')
    const response = await fetch(api.baseUrl + req.url)
    res.writeHead(response.status, {
      'Content-Type': response.headers.get('content-type') ?? 'text/plain',
    })
    res.end(Buffer.from(await response.arrayBuffer()))
  })
  await assert.rejects(verifyHostedMock(origin), /unexpected public path/i)
})

test('A protected preview may redirect to Vercel sign-in for the exact requested route', async (t) => {
  const origin = await hostedSite(t, (req, res) => {
    const signIn = new URL('https://vercel.com/sso-api')
    signIn.searchParams.set('url', origin + req.url)
    signIn.searchParams.set('nonce', 'verification')
    res.writeHead(302, { location: signIn.href }).end()
  })
  await verifyProtectedPreview(origin)
})
