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
- `main` is the production branch. The main-only `github-pages` environment
  retains the reviewer gate for staging a protected Vercel production build.
  Verify the candidate before explicitly promoting it to https://bold-lab.ai.

Promote in order from `dev` to `staging`, then from `staging` to `main` for
an authorised release. Never promote `dev` directly to `main`. Use the isolated
uploads in the [review](docs/vercel-previews.md) and [production](docs/production.md)
runbooks. Do not deploy the repository root or import it into Vercel.
