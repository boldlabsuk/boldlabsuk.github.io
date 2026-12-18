import type { NextConfig } from 'next'

const config: NextConfig = {
  // Keep this repository's AGENTS.md under manual control.
  agentRules: false,
  experimental: { agentUpgrade: false, serverComponentsHmrCache: false },
  // Sandboxed macOS sessions can lack access to native file events.
  watchOptions: process.env.WATCHPACK_POLLING
    ? { pollIntervalMs: 1000 }
    : undefined,
}

export default config
