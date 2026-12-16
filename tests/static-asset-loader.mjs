import { registerHooks } from 'node:module'

const staticAssetPattern = /\.(css|jpe?g|png|svg|webp)$/i

registerHooks({
  /** Resolve static files relative to their importing component. */
  resolve(specifier, context, nextResolve) {
    // Node can leave bundler-managed assets to the loader below.
    if (staticAssetPattern.test(specifier)) {
      return {
        format: 'module',
        shortCircuit: true,
        url: new URL(specifier, context.parentURL).href,
      }
    }

    return nextResolve(specifier, context)
  },
  /** Provide the asset reference when rendering outside a browser. */
  load(url, context, nextLoad) {
    // Only static assets skip the regular TypeScript and JavaScript loaders.
    if (staticAssetPattern.test(url)) {
      return {
        format: 'module',
        shortCircuit: true,
        source: `export default ${JSON.stringify(url)};`,
      }
    }

    return nextLoad(url, context)
  },
})
