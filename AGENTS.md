## Agent skills

### Issue tracker

Issues and PRDs are tracked in GitHub Issues on `boldlabsuk/boldlabsuk.github.io`. See `docs/agents/issue-tracker.md`.

### Triage labels

The repo uses the default mattpocock/skills triage label vocabulary. See `docs/agents/triage-labels.md`.

### Domain docs

This repo uses a single-context domain-doc layout. See `docs/agents/domain.md`.

### Deployment branches

- `dev` is the working and integration branch. Pushes generate a protected
  Vercel preview after checks pass. Find the URL in the CI run summary.
- `staging` is the supervisor-review branch. A successful deployment updates
  the public, non-indexed https://staging.bold-lab.ai alias on Vercel.
- `main` still serves https://bold-lab.ai from GitHub Pages under the existing
  production approval process. Keep Next.js off `main` until the independent
  production migration and reviewer controls are ready.

Promote in order from `dev` to `staging`, then to `main` only after a separate
cutover decision. Never promote `dev` directly to `main`. Use the isolated
uploads in [the Vercel runbook](docs/vercel-previews.md). Do not deploy the
repository root or import it into Vercel.
