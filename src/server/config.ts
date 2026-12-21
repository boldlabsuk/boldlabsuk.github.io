export type ContentEnvironment = 'local' | 'staging' | 'production'
type Settings = Record<string, string | undefined>

const urlKeys = {
  local: 'BOLD_OS_LOCAL_API_BASE_URL',
  staging: 'BOLD_OS_STAGING_API_BASE_URL',
  production: 'BOLD_OS_PRODUCTION_API_BASE_URL',
} as const

/**
 * Selects the public content source for a deployment or local command.
 * @throws If the target is missing, unknown or conflicts with Vercel.
 */
export function contentEnvironment(env: Settings): ContentEnvironment {
  const hosted = env.VERCEL_ENV
  const configured = env.BOLD_CONTENT_ENV

  // Vercel previews share the staging API, regardless of the branch name.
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

  // Outside a hosted deployment the launch command must choose the source.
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

/** Trims whitespace and trailing slashes before appending API paths. */
function normalizeBase(input: string) {
  return input.trim().replace(/\/+$/, '')
}

/**
 * Returns the chosen API base URL, preserving any function path prefix.
 * @throws If the environment or endpoint violates the content isolation rules.
 */
export function publicApiBaseUrl(env: Settings): string {
  const target = contentEnvironment(env)
  const key = urlKeys[target]
  const base = normalizeBase(env[key] ?? '')
  if (!base)
    throw new Error(`Set ${key} to the ${target} BOLD.OS public API base URL`)

  // Check the original spelling too, since URL.parse can repair malformed URLs.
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

  // Local content uses loopback. Hosted sources need separate HTTPS URLs.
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
