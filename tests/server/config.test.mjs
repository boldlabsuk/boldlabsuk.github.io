import assert from 'node:assert/strict'
import test from 'node:test'
import {
  contentEnvironment,
  publicApiBaseUrl,
} from '../../src/server/config.ts'

const bases = {
  BOLD_OS_LOCAL_API_BASE_URL: 'http://127.0.0.1:4100',
  BOLD_OS_STAGING_API_BASE_URL: 'https://staging.example.org/publicContent',
  BOLD_OS_PRODUCTION_API_BASE_URL: 'https://production.example.org',
}

/**
 * Overrides just one environment so accidental fallback remains detectable.
 * @param {string} target Content environment to select.
 * @param {string|undefined} base Candidate API base URL or a missing setting.
 * @return {string} The validated base URL for the selected environment.
 * @throws {Error} If the environment or its URL violates content isolation.
 */
function endpointWithBase(target, base) {
  const key = `BOLD_OS_${target.toUpperCase()}_API_BASE_URL`
  return publicApiBaseUrl({ ...bases, BOLD_CONTENT_ENV: target, [key]: base })
}

test('Each content environment uses only its own public People endpoint', () => {
  for (const [target, base] of [
    ['local', bases.BOLD_OS_LOCAL_API_BASE_URL],
    ['staging', bases.BOLD_OS_STAGING_API_BASE_URL],
    ['production', bases.BOLD_OS_PRODUCTION_API_BASE_URL],
  ]) {
    const env = { ...bases, BOLD_CONTENT_ENV: target }
    assert.equal(publicApiBaseUrl(env), base)
    for (const missing of [undefined, '   ']) {
      assert.throws(() => endpointWithBase(target, missing), /Set BOLD_OS_/)
    }
  }
})

test('Local development preserves a Firebase emulator function prefix', () => {
  for (const host of ['localhost', '127.0.0.1', '[::1]']) {
    const prefix = `http://${host}:5001/demo-bold/europe-west2/publicContent`
    assert.equal(endpointWithBase('local', ` ${prefix}/ `), prefix)
  }
  assert.throws(
    () => endpointWithBase('local', 'https://localhost.example.org'),
    /loopback/,
  )
})

test('Vercel previews select staging and conflicting overrides fail closed', () => {
  for (const [deployment, target] of [
    ['preview', 'staging'],
    ['staging', 'staging'],
    ['production', 'production'],
  ]) {
    const env = { VERCEL_ENV: deployment }
    assert.equal(contentEnvironment(env), target)
    for (const override of ['local', 'staging', 'production']) {
      const configured = { ...env, BOLD_CONTENT_ENV: override }
      if (override === target)
        assert.equal(contentEnvironment(configured), target)
      else assert.throws(() => contentEnvironment(configured), /conflict/)
    }
  }
  assert.equal(
    contentEnvironment({
      VERCEL_ENV: 'development',
      BOLD_CONTENT_ENV: 'local',
    }),
    'local',
  )
})

test('Missing and unrecognised environments cannot select a backend', () => {
  for (const env of [
    {},
    { BOLD_CONTENT_ENV: 'prod' },
    { VERCEL_ENV: 'unrecognised', BOLD_CONTENT_ENV: 'production' },
  ]) {
    assert.throws(() => publicApiBaseUrl({ ...bases, ...env }), /environment/)
  }
})

test('Staging and production require distinct hosted HTTPS endpoints', () => {
  for (const target of ['staging', 'production']) {
    const env = { ...bases, BOLD_CONTENT_ENV: target }

    // Case, a default port and a trailing slash still identify the same API.
    assert.throws(
      () =>
        publicApiBaseUrl({
          ...env,
          BOLD_OS_STAGING_API_BASE_URL: 'https://PRODUCTION.example.org:443/',
        }),
      /separate public APIs/,
    )

    for (const base of [
      'http://api.example.org',
      'https://localhost:5001',
      'https://localhost.',
      'https://127.0.0.1',
      'https://127.0.0.2',
      'https://0.0.0.0',
      'https://[::1]',
    ]) {
      assert.throws(() => endpointWithBase(target, base), /hosted HTTPS/, base)
    }
  }
})

test('Invalid or credentialed API URLs fail without disclosing the input', () => {
  for (const base of [
    'api.example.org',
    'https:api.example.org',
    'file:///path',
    'https://user:secret@api.example.org',
    'https://api.example.org/path?token=secret',
    'https://api.example.org/path#secret',
    'https://api.example.org/bad path',
    'https://api.example.org\\secret',
  ]) {
    assert.throws(
      () => endpointWithBase('staging', base),
      (error) =>
        error.message.includes('BOLD_OS_STAGING_API_BASE_URL') &&
        !error.message.includes(base) &&
        !error.message.includes('secret'),
    )
  }
})
