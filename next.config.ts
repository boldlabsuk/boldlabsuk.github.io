import type { NextConfig } from 'next'

const config: NextConfig = {
  // Keep this repository's AGENTS.md under manual control.
  agentRules: false,
  // The previous host permanently redirected /people to /people/ and likewise
  // for other pages. Serve both forms to avoid reversing a cached redirect.
  skipTrailingSlashRedirect: true,
  experimental: { agentUpgrade: false, serverComponentsHmrCache: false },
  /** Keeps the public review hostname out of search results. */
  async headers() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'staging\\.bold-lab\\.ai' }],
        headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
      },
    ]
  },
  // Sandboxed macOS sessions can lack access to native file events.
  watchOptions: process.env.WATCHPACK_POLLING
    ? { pollIntervalMs: 1000 }
    : undefined,
}

export default config
