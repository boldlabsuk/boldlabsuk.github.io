# Working on the BOLD website

## Project context

Read [CONTEXT.md](CONTEXT.md) and relevant [architecture decisions](docs/adr/)
before changing domain behaviour. See the [domain guide](docs/agents/domain.md).
Track issues and PRDs in GitHub Issues on `boldlabsuk/boldlabsuk.github.io`.
Follow the [issue tracker guide](docs/agents/issue-tracker.md) and the
[triage labels](docs/agents/triage-labels.md).

## Development and verification

- Use Node.js 24 and `npm ci`. Start the local site with `npm run dev`.
- Use the `$tdd` skill. Agree the public interface, write one behavioural
  test, confirm the intended failure, implement the smallest complete change
  and rerun the test. Review and simplify while green before the next change.
- Before a refactor, establish passing coverage for the behaviour to preserve.
  Keep it passing throughout. Prefer small synthetic examples for behaviour
  and the approved fixture for mock publication checks.
- Run `npm run check` for Biome, tests, the production build and integration
  checks. Check desktop and mobile layouts, keyboard use and browser history
  when changing the UI.

## Engineering standards

- Follow the Google [TypeScript](https://google.github.io/styleguide/tsguide.html)
  and [JavaScript](https://google.github.io/styleguide/jsguide.html) style
  guides and the repository's Biome configuration. Use descriptive names.
- Limit each file to 800 code lines and each function to 50, excluding blank
  lines, comments and documentation. Apply this to scripts, tests and inactive
  features too. Give each function one responsibility.
- Use Google-style JSDoc for function behaviour, inputs, results and failure
  conditions. Let TypeScript describe types. Separate logical steps with
  whitespace and explain their purpose in plain English comments.
- Prefer direct imports, simple functions, ordinary React components and
  existing platform APIs. Keep feature code and styles together. Share code
  when multiple callers need the same behaviour. Justify any new dependency.
- Preserve or improve time and space complexity for **each** operation.
  Reuse existing maps, sets and request results. Avoid extra network calls,
  repeated work, intermediate collections, unnecessary renders, speculative
  caching and combinatorial search. Keep validation and privacy checks exact.
- Compare repeated before and after measurements with the same runtime,
  inputs and production build settings. Investigate regressions in latency,
  request count, memory, browser JS or CSS size, build time and test time.
  Resolve material regressions before merging.

## Source and publication boundaries

- Routes in `src/app/` compose presentation and data. Within `src/`, client
  and server modules may import their own layer and `shared/`. Shared modules
  may import only other shared modules. These rules include type imports.
- Keep API selection and retrieval on the server. Never import mocks, tests,
  private source data or maintenance tools into the application. Keep original
  intake material, private contacts and credentials outside the checkout.
  Publish only approved public fields and portraits.
- Keep News and Papers tested and inactive. Exclude them from routes,
  navigation, sitemap, active styles and scripts, and deployment uploads.
- Review changes to the [People contract](docs/people-api.md), approved
  content, packaging and release controls with the [code owners](.github/CODEOWNERS).

## Deployment branches

- `dev` is the integration branch. Its protected Vercel preview URL appears
  in the CI run summary after validation.
- `staging` updates [public, non-indexed staging](https://staging.bold-lab.ai)
  for supervisor review.
- `main` uses the main-only `github-pages` environment and reviewer gate.
  Verify the protected production candidate before explicitly promoting it
  to [bold-lab.ai](https://bold-lab.ai).

Promote authorised releases in order from `dev` to `staging`, then `staging`
to `main`. Never promote `dev` directly to `main`. Follow the
[deployment runbook](docs/deployment.md) for isolated uploads. Never deploy
the repository root or import it into Vercel.
