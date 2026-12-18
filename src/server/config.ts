export type ContentEnvironment = 'local' | 'staging' | 'production'
type Settings = Record<string, string | undefined>

const urlKeys = {
  local: 'BOLD_OS_LOCAL_API_BASE_URL',
  staging: 'BOLD_OS_STAGING_API_BASE_URL',
  production: 'BOLD_OS_PRODUCTION_API_BASE_URL',
} as const

export function contentEnvironment(env: Settings): ContentEnvironment {
  const hosted = env.VERCEL_ENV
  const configured = env.BOLD_CONTENT_ENV
  if (hosted && hosted !== 'development') {
    const target = hosted === 'preview' ? 'staging' : hosted
    if (target !== 'staging' && target !== 'production') {
      throw new Error('Unknown deployment environment')
    }
    if (configured && configured !== target) {
      throw new Error('Content environment conflicts with the deployment')
    }
    return target
  }
  if (
    configured === 'local' ||
    configured === 'staging' ||
    configured === 'production'
  ) {
    return configured
  }
  throw new Error(
    'Choose a content environment with npm run dev, staging or production',
  )
}

function normalizeBase(input: string) {
  return input.trim().replace(/\/+$/, '')
}

export function publicApiBaseUrl(env: Settings): string {
  const target = contentEnvironment(env)
  const key = urlKeys[target]
  const base = normalizeBase(env[key] ?? '')
  if (!base)
    throw new Error(`Set ${key} to the ${target} BOLD.OS public API base URL`)
  const url = URL.parse(base)
  if (
    !url ||
    !/^https?:\/\/[^/\s@]+(\/[^\s]*)?$/.test(base) ||
    /[?#\\]/.test(base) ||
    url.username ||
    url.password
  ) {
    throw new Error(
      `Invalid ${key}. Use an HTTP(S) base URL without credentials, query or fragment`,
    )
  }
  const host = url.hostname.replace(/\.$/, '')
  const loopback =
    host === 'localhost' ||
    host === '[::1]' ||
    /^127\.\d+\.\d+\.\d+$/.test(host)
  if (target === 'local') {
    if (!loopback)
      throw new Error(`${key} must point to a local loopback address`)
  } else {
    if (
      loopback ||
      host === '0.0.0.0' ||
      host === '[::]' ||
      url.protocol !== 'https:'
    )
      throw new Error(`${key} must use a hosted HTTPS endpoint`)
    const other = target === 'staging' ? 'production' : 'staging'
    const otherUrl = URL.parse(normalizeBase(env[urlKeys[other]] ?? ''))
    if (otherUrl?.href === url.href) {
      throw new Error('Staging and production must use separate public APIs')
    }
  }
  // The base may include an emulator project, region and function name.
  return normalizeBase(url.href)
}
