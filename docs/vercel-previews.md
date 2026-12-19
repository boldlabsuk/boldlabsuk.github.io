# Vercel review deployments

The review setup uses two projects in the BOLD team. Keep both disconnected
from Git import. The repository still contains historical material that must
stay out of deployments. Use the packaging commands below for every upload.
Never run `vercel deploy` against the checkout.

| Project | Access | Upload | Content source |
| --- | --- | --- | --- |
| `bold-content-mock` | Public production alias on `vercel.app`, other deployments protected | Validated public JSON and referenced portraits | Committed public fixture |
| `bold-website` | Vercel Authentication with one public exception for `staging.bold-lab.ai` | Next.js sources and approved website assets | Preview variable `BOLD_OS_STAGING_API_BASE_URL` |

Use the separate [production projects](production.md) for `bold-lab.ai`.
Keep production configuration out of the review projects. Do not import
Firebase credentials or promote a preview. BOLD.OS will eventually replace the public mock under the same
[People contract](people-api.md).

## Prepare uploads

Use Node.js 24, Git, jq and Vercel CLI 69.5.0. Sign in with `vercel login` and
check the account with `vercel whoami` and `vercel teams ls`. Keep tokens and
CLI configuration outside the upload directories. Run from a reviewed checkout.

```sh
npm ci
npm run check
work=$(mktemp -d)
node scripts/build-content-mock.mjs "$work/mock"
node scripts/build-website-source.mjs "$work/site"
```

The mock builder requires the committed fixture and portraits. It rejects
unexpected fields, symlinks, remote portrait references and invalid image
signatures. The website builder exports files from the Git index. Check
`git diff --cached` before packaging. Unstaged edits stay local. Both builders
require new or empty output directories.

## Initialise new projects once

Check the team and existing projects first. Use the following commands for
new, empty projects only. Set `team` to the BOLD team slug from the CLI.

```sh
vercel project ls --scope "$team"
vercel project create bold-content-mock --scope "$team"
vercel project create bold-website --scope "$team"
vercel project protection enable bold-content-mock --scope "$team" \
  --vercel-authentication --deployment-type standard --yes
vercel project protection enable bold-website --scope "$team" \
  --vercel-authentication --deployment-type all --yes
vercel project protection status bold-website --scope "$team"
```

Confirm [All Deployments](https://vercel.com/docs/deployment-protection)
is active on the website before sending files. The
[first deployment of a new project](https://vercel.com/docs/cli/deploy)
targets production. Reserve that slot with an empty 404 response and skip
automatic domain assignment. Do this only on the new protected website
project with no custom domains.

```sh
mkdir -p "$work/empty/public"
printf '%s\n' 'Unavailable' > "$work/empty/public/404.html"
printf '%s\n' '{"framework":null,"outputDirectory":"public"}' > "$work/empty/vercel.json"
(cd "$work/empty" && vercel deploy --scope "$team" --project bold-website \
  --prod --skip-domain --non-interactive)
```

## Publish the reviewed mock

The mock project's stable alias serves the public API and portrait URLs.
Publishing this alias is a separate content operation. Website previews
never update it. Check the file list from the dry run before publishing.

```sh
(cd "$work/mock" && vercel deploy --scope "$team" --project bold-content-mock --dry)
mockDeployment=$(cd "$work/mock" && vercel deploy --scope "$team" \
  --project bold-content-mock --prod --non-interactive --json | jq -er .deployment.url)
vercel inspect "$mockDeployment" --scope "$team"
```

Set `mockOrigin` to the HTTPS production alias listed by `inspect`, without a
path or trailing slash. Check the returned profiles, portrait bytes and
unavailable paths. Add the website variable on the first setup only.

```sh
node scripts/verify-deployment.mjs mock "$mockOrigin"
vercel env add BOLD_OS_STAGING_API_BASE_URL --scope "$team" --project bold-website \
  --environment preview --type config --value "$mockOrigin" --yes
```

## Deploy and verify a preview

```sh
(cd "$work/site" && vercel deploy --scope "$team" --project bold-website --dry)
url=$(cd "$work/site" && vercel deploy --scope "$team" --project bold-website \
  --environment preview --non-interactive --json | \
  jq -er '.deployment | select(.environment == "preview") | .url')
vercel inspect "$url" --scope "$team"
node scripts/verify-deployment.mjs preview "$url"
```

Confirm the target is Preview and the deployment is ready. The anonymous
check requires HTTP 401, HTTP 403 or a redirect to Vercel sign-in with a
nonce and the correct return URL on each checked route. Check the rendered site separately with a signed-in
account. For CLI checks link an empty directory to the same website project.

```sh
mkdir "$work/review"
vercel link --cwd "$work/review" --scope "$team" --project bold-website --yes
(cd "$work/review" && vercel curl /people --deployment "$url" -- --fail --silent --show-error)
(cd "$work/review" && vercel curl /people/joao-henriques --deployment "$url" -- --fail --silent --show-error)
```

The CLI can create a project-wide automation bypass secret during these
checks. Revoke any temporary bypass once checks are complete.
Check that the directory and profile contain the expected researcher and a
portrait from the mock origin. For public reviews use [staging](https://staging.bold-lab.ai). Keep credentials, access links and protection bypass values out of
job summaries and Git.

## Enable continuous previews

[CI](../.github/workflows/ci.yml) validates pull requests and branch pushes.
On pushes to the migration branch, `dev` or `staging` in the original
repository, the second job packages the website. Missing project identifiers stop staging. Other branches report a packaging-only run. Pull requests, forks and
`main` cannot run that job.

After the first working preview, use the team ID and website project ID from
`vercel project inspect bold-website --scope "$team" --json`. Set `teamId` to
the canonical `team_…` identifier and `projectId` to the `prj_…` identifier.
Use [OIDC policies](https://vercel.com/docs/cli/oidc-policies) to limit
GitHub Actions to deployment of the website. Check existing policies before
creating new ones. Each branch has a separate trust rule.

```sh
repo=boldlabsuk/boldlabsuk.github.io
vercel oidc-policies list --scope "$team"
for branch in migration/nextjs-people dev staging
do
  ref="refs/heads/$branch"
  set -- --command deploy
  if [ "$branch" = staging ]; then
    set -- "$@" --command "alias set"
  fi
  vercel oidc-policies create --scope "$team" --project "$projectId" \
    --name "bold-preview-${branch##*/}" "$@" \
    --issuer https://token.actions.githubusercontent.com \
    --claim aud=https://github.com/boldlabsuk --claim repository="$repo" \
    --claim repository_id=1276970979 --claim event_name=push --claim ref="$ref" \
    --claim workflow_ref="$repo/.github/workflows/ci.yml@$ref"
done
gh variable set VERCEL_ORG_ID --repo "$repo" --body "$teamId"
gh variable set VERCEL_PROJECT_ID --repo "$repo" --body "$projectId"
```

The two repository variables are identifiers. The authentication action
exchanges the job identity for temporary credentials. No personal Vercel
token belongs in GitHub. Restrict write access to trusted branches. Review
changes to the workflow before merging. Remove a branch's policy when the
branch is retired. For another feature branch use the manual preview command.

## Public staging and rollback

Only pushes to `staging` assign the verified preview to `staging.bold-lab.ai`.
The staging job disables the [Vercel Toolbar](https://vercel.com/docs/vercel-toolbar/managing-toolbar)
with `--build-env VERCEL_PREVIEW_FEEDBACK_ENABLED=0 --env VERCEL_PREVIEW_FEEDBACK_ENABLED=0`.
Include both flags when rebuilding staging by hand. The isolated upload has
no Git branch metadata. Development previews retain the project defaults.
The public checks look for the feedback loader in HTML and Next.js scripts.

The job checks the live branch head before calling Vercel's deployment alias
API. The staging policy grants both deployment and alias assignment on this
project. Keep the other policies limited to deployment. Keep Vercel Authentication
on all deployments with a single [domain exception](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/deployment-protection-exceptions)
for the staging hostname. Generated deployment URLs remain protected.

The custom domain uses the Preview environment and the public mock.
The HTTP checks verify the directory, a profile, opportunities, sitemap,
indexing controls and blocked source paths. Page URLs must work with and
without a trailing slash. Some browsers cached permanent redirects from
the old Pages site to the slash form. Redirecting back causes a loop.
A failure after alias assignment requires checking which deployment is
serving traffic.

```sh
node scripts/verify-deployment.mjs staging https://staging.bold-lab.ai
node scripts/verify-deployment.mjs mock https://bold-content-mock.vercel.app
vercel api /v4/aliases/staging.bold-lab.ai --scope "$team" | jq '{alias, deploymentId, projectId}'
```

For a bad release, pause pushes to staging. Check a known-good deployment
belongs to `bold-website` and targets Preview, then reassign the same alias
and rerun both checks. Revert the faulty change on `dev` and promote the fix.

```sh
vercel api "/v2/deployments/$previousId/aliases" --scope "$team" \
  -X POST -f alias=staging.bold-lab.ai
```

During the DNS cutover, `bold-lab-preview` served a static copy of the
public Vercel pages from `78eddf9` to visitors still reaching Cloudflare.
It does not receive subsequent updates or reflect server-side content changes.
For a hosting outage, check the snapshot for withdrawn content, confirm
its TLS and test both URL forms on the staging hostname before restoring
just the GoDaddy `staging` CNAME to
`bold-lab-preview.pages.dev` with TTL 3600. Check authoritative DNS and HTTPS.
Keep automatic Cloudflare builds paused while `staging` contains Next.js.
Re-enable them only with a compatible static branch. Never change the apex,
nameservers, mail records or production branch during staging recovery.
