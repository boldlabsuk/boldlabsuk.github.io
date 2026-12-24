# Deploy and recover the BOLD website

Promote reviewed work in order from **`dev` → `staging` → `main`**. A production
release requires both reviewer approval and explicit promotion of the verified
candidate. Website pushes never republish the Website Roster or its directory
portraits.

Use the BOLD Vercel team (`bold-26f6`). Keep all four projects disconnected
from Git import. **Never deploy the checkout.** Use only the isolated outputs
of the [website builder](../scripts/build-website-source.mjs) and
[mock builder](../scripts/build-content-mock.mjs).

| Project | Target and access | Content |
| --- | --- | --- |
| `bold-website` | Preview, Vercel Authentication on all deployments with a single public exception for `staging.bold-lab.ai` | Preview variable `BOLD_OS_STAGING_API_BASE_URL` |
| `bold-content-mock` | Public staging API at `https://bold-content-mock.vercel.app` | Approved staging snapshot and portraits |
| `bold-website-production` | Production, protected generated URLs and public domains after promotion | Production variable `BOLD_OS_PRODUCTION_API_BASE_URL` |
| `bold-content-mock-production` | Public production API at `https://bold-content-mock-production.vercel.app` | Independent production snapshot and portraits |

The exported website and both content APIs run in London (`lhr1`) so a
People page can read the directory without a transatlantic round trip.
Check the function region on each new deployment, especially if the
upstream service moves. Static assets still use Vercel's global CDN.

## Homepage faculty thumbnails

The seven 160 × 160 WebP images in `public/faculty/` are independently
approved editorial assets. Updating or withdrawing a directory portrait does
not change the static homepage. Check both publications when approval changes.

- For a replacement, verify approval with the content owners. Use the approved
  square WebP without embedded metadata and check its crop at 64 and 48 px.
- For withdrawal, remove the thumbnail, its website builder entry and the
  corresponding homepage reference. Review the name, profile link and shared
  text separately. Keep any other approved faculty member in the same entry.
- Update the homepage and packaging tests with the reviewed asset list.
  Keep filenames explicit. After the normal release, verify the page and each
  changed image URL, purge withdrawn cached copies and restrict old deployments
  that still expose them. Never restore withdrawn portraits during rollback.

## Prepare for a release

Use a clean, reviewed checkout, Git, Node.js 24, npm, jq and the Vercel CLI
version pinned in [CI](../.github/workflows/ci.yml). Sign in with an authorised
operator account. Keep credentials, CLI configuration and protection bypass
links out of Git, upload directories, logs and job summaries.

```sh
npm ci
npm run check
team=bold-26f6
work=$(mktemp -d)
stagingApi=https://bold-content-mock.vercel.app
liveApi=https://bold-content-mock-production.vercel.app
vercel whoami
vercel teams ls
vercel project ls --scope "$team"
```

Run the commands below from the same shell. Confirm the API addresses against
the current Vercel settings and [CI variables](#ci-access-and-configuration).
Supply the HTTPS base including any function prefix, omitting
`/api/public/v1/people`. Scope each website's setting to its own environment.
The server selects content using `VERCEL_ENV`. Keep Firebase credentials and
private data out of the website.

Record the release commit, current deployment IDs and approved content
revisions for rollback. Confirm the previous targets still serve only
authorised content. A deployment that includes withdrawn material is unsafe
to restore.

## Review development and staging

1. Merge reviewed changes into `dev`. After validation, CI exports the indexed,
   allowlisted application sources, build configuration and public assets.
   The upload excludes mocks, tests, tooling, News and Papers. Open the
   protected preview linked in the run summary and sign in to review it.
2. Promote `dev` to `staging`. CI creates another protected Preview deployment,
   checks anonymous access and confirms the commit still heads `staging`
   before assigning [staging.bold-lab.ai](https://staging.bold-lab.ai).
   Wait for the public checks to pass before sharing the URL.
3. Test the public hostname in Chrome at desktop and mobile sizes. Check Home,
   directory search and combined filters, back and forward navigation, keyboard
   focus, portraits and profiles, the Opportunities Index and PhD advert.
   Check for browser errors and the absence of the Vercel Toolbar.

To repeat the checks, set `url` to the protected preview URL from CI and run

```sh
node scripts/verify-deployment.mjs preview "$url"
node scripts/verify-deployment.mjs staging https://staging.bold-lab.ai "$stagingApi"
```

The preview check requires a 401, 403 or Vercel sign-in redirect with a
nonce and the correct return URL on each probed route. It verifies protection
only. Check rendered content separately in the signed-in browser.

The public [verifier](../scripts/verify-deployment.mjs) accepts the API base
as the last argument or from the matching shell environment variable.
It reads the [published collection](people-api.md) once, checks directory
names, slugs, portraits and sitemap membership, and samples one profile if
available. It accepts a valid empty directory and requires an unpublished
slug and blocked source paths to return HTTP 404. Both trailing-slash forms
must work because older browsers may have cached permanent redirects.
Staging must send `noindex` and disallow crawlers.

## Verify and promote production

1. After staging approval, promote the reviewed `staging` revision to `main`.
   Keep the actor restrictions and required reviewers on the main-only
   `github-pages` environment. This gate authorises a Vercel production
   build with `--prod --skip-domain`. CI checks the head of `main` before
   and after the protected build. Live domains stay unchanged.
2. Set `candidate` to the generated URL in the approved run summary. Confirm
   the deployment ID, project, Production target and reviewed SHA. Check
   that the current `main` head still matches that SHA.

```sh
mkdir "$work/production"
vercel link --cwd "$work/production" --project bold-website-production --scope "$team" --yes
(cd "$work/production" && vercel inspect "$candidate" --scope "$team")
node scripts/verify-deployment.mjs preview "$candidate"
```

3. Repeat the browser checks signed in on the candidate. Compare the rendered
   directory and sample profile with the **production** API, including the
   portrait and link preview. Check the apex canonical URLs, sitemap and
   robots policy. Stop on any mismatch or a superseding commit.
4. Promote that exact candidate from the linked directory. Verify the public
   site immediately. The production verifier also requires
   `BOLD_OS_STAGING_API_BASE_URL` in its process to confirm the production API
   host differs from both staging and the website. Keep this extra setting
   local to the verification command.

```sh
(cd "$work/production" && vercel promote "$candidate" --scope "$team")
BOLD_OS_STAGING_API_BASE_URL="$stagingApi" \
  node scripts/verify-deployment.mjs production https://bold-lab.ai "$liveApi"
curl -sSI 'https://www.bold-lab.ai/people?q=Example'
```

Expect a 308 to `https://bold-lab.ai/people?q=Example`. Confirm indexing is
enabled and repeat the browser checks on [bold-lab.ai](https://bold-lab.ai).
Inspect runtime logs for API errors.

## Temporary People publication

The two content services run in London. Each uses a separate Google Cloud
project with one private, free-tier Firestore Native database in
`europe-west2`. Billing is disabled. Manage these databases in Google Cloud.

| Environment | Content server | Firestore project |
| --- | --- | --- |
| Staging | `bold-content-mock` | [bold-people-stage-26f6](https://console.cloud.google.com/firestore/databases/-default-/data?project=bold-people-stage-26f6) |
| Production | `bold-content-mock-production` | [bold-people-prod-26f6](https://console.cloud.google.com/firestore/databases/-default-/data?project=bold-people-prod-26f6) |

The only publication is `publicContent/people-v1` in `(default)`. The
`people` field is the ordered array in the [v1 contract](people-api.md).
Each collection request costs one document read. The document must fit the
[1 MiB limit](https://firebase.google.com/docs/firestore/quotas). Monitor
reads and outbound transfer separately. Quota exhaustion can interrupt
service. Private originals, account data, drafts and signup files must stay
outside these projects.

### Access

Keep client reads and writes disabled. The [server function](../mocks/hosted-people.mjs)
uses [Vercel OIDC](https://vercel.com/docs/oidc/gcp) and Google Workload
Identity Federation. Its custom role `approvedDirectoryReader` grants only
`datastore.entities.get`. Use these projects solely for approved data.

In each project, pool `bold-api` has provider `vercel`. Check the team issuer
`https://oidc.vercel.com/bold-26f6` and audience `https://vercel.com/bold-26f6`.
Map `google.subject` to `assertion.project_id`. Require the BOLD team ID, the
matching content project ID and the `production` deployment environment.
Both mock projects publish from their own Vercel production target. Bind the
reader role only to that exact pool subject. Verify anonymous reads, list
queries and writes are denied. Never grant database roles to the Next.js
projects or issue a long-lived service account key.

### Update a publication

An authorised operator writes a validated array using a separate Google
identity. For a one-off edit, use the project link above and preserve the
ordered `people` field. Verify on staging first. Check the previous document
revision and keep a private recovery copy of the last approved snapshot
before replacing it. The public HTTP server cannot write. Do not expose a
write route. Once BOLD.OS publishes v1 directly, switch the two website
base URLs independently and retire these temporary services.

The development fixture is also the reference for deliberate mock parity
checks. A Git push never changes Firestore. Publish new approved portraits
before referring to them. Remove withdrawn files and invalidate outstanding
copies when withdrawing a portrait. Keep all private source files outside
the checkout.

### Release a content server or portraits

Select one environment and its approved revision. For production substitute
`bold-content-mock-production` and `$liveApi` for the staging values below.
The isolated upload contains the read-only function, schema, runtime
manifest, headers and referenced portrait files. It contains no roster JSON.
The function dependencies are installed only in that deployment.

```sh
project=bold-content-mock
api="$stagingApi"
node scripts/build-content-mock.mjs "$work/mock"
(cd "$work/mock" && vercel deploy --scope "$team" --project "$project" --dry)
(cd "$work/mock" && vercel deploy --scope "$team" --project "$project" \
  --prod --skip-domain --non-interactive)
```

Review the isolated file list and signed-in candidate. Check its v1 response
and portraits against the approved publication. Record the previous ID for
rollback. Set `candidate` to the verified deployment ID and recheck the
target before promoting.

```sh
(cd "$work/mock" && vercel link --scope "$team" --project "$project" --yes)
(cd "$work/mock" && vercel promote --scope "$team" "$candidate")
node scripts/verify-deployment.mjs mock "$api"
```

The mock check compares every field and portrait byte with the local
approved snapshot. Website verification instead uses the current API and
accepts legitimate publication changes. Changing a Vercel alias does not
revert a Firestore edit.

## Rollback

Pause further releases to the affected target. If a protected candidate
fails, leave the current domains in place. If staging fails after assignment,
check which deployment now serves traffic. Set `previousId` to a verified,
clean **Preview** deployment of `bold-website` before restoring the alias.

```sh
vercel api /v4/aliases/staging.bold-lab.ai --scope "$team" | jq '{alias, deploymentId, projectId}'
vercel api "/v2/deployments/$previousId/aliases" --scope "$team" \
  -X POST -f alias=staging.bold-lab.ai
node scripts/verify-deployment.mjs staging https://staging.bold-lab.ai "$stagingApi"
```

For a failed live release, set `previousId` to the previous verified clean
deployment of `bold-website-production` and use the linked production directory.

```sh
(cd "$work/production" && vercel rollback "$previousId" --scope "$team")
BOLD_OS_STAGING_API_BASE_URL="$stagingApi" \
  node scripts/verify-deployment.mjs production https://bold-lab.ai "$liveApi"
```

For a failed content publication, link a separate empty directory to the
affected mock project, roll back its last authorised deployment and verify
against that content revision. Repeat the browser checks and correct the
fault on `dev` before resuming releases.

Normal recovery uses Vercel and leaves GoDaddy DNS unchanged. The old
GitHub Pages origin (`boldlabsuk.github.io`) and Cloudflare Pages snapshot
(`bold-lab-preview.pages.dev`) can serve stale or withdrawn content. Keep
automatic builds paused. After confirming clean Vercel recovery targets,
retire the old deployments and previews separately and check that the
original URLs no longer serve them. Preserve unrelated DNS, nameservers,
mail and account settings.

For diagnosing legacy DNS answers, the former apex A records were
`185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`.
The `www` CNAME pointed to the GitHub origin and the `staging` CNAME to
the Cloudflare snapshot. The previous TTL was 3600 seconds. Compare
authoritative answers with normal DNS and verify TLS and both URL forms.
Never republish historical private data during recovery.

## CI access and configuration

Pull requests run validation only. Deployment jobs run on successful pushes
to the original repository. Set GitHub repository variables `VERCEL_ORG_ID`
and `VERCEL_PROJECT_ID` to the team and review website identifiers. Set
`BOLD_OS_STAGING_API_BASE_URL` to the same value as the Vercel Preview
setting for the public staging check. Both `dev` and `staging` jobs require
all three variables. Use the separate production project ID pinned in CI.
Keep the production reviewer gate and both actor checks when updating the
workflow.

Review the [OIDC policies](https://vercel.com/docs/cli/oidc-policies) with
`vercel oidc-policies list --scope "$team"`. CI exchanges its GitHub identity
for short-lived credentials. Never store a personal Vercel token in GitHub.

| Push branch | Vercel project | Allowed commands | Additional constraint |
| --- | --- | --- | --- |
| `dev` | `bold-website` | `deploy` | Protected Preview |
| `staging` | `bold-website` | `deploy`, `alias set` | Preview with the staging alias |
| `main` | `bold-website-production` | `deploy` | `github-pages` environment, policy `bold-production-main` |

Each policy must match issuer `https://token.actions.githubusercontent.com`,
audience `https://github.com/boldlabsuk`, repository `boldlabsuk/boldlabsuk.github.io`
(ID `1276970979`), event `push`, exact `refs/heads/<branch>` and workflow
`boldlabsuk/boldlabsuk.github.io/.github/workflows/ci.yml@refs/heads/<branch>`.
Remove policies for retired branches. Keep mock publication and production
promotion outside CI permissions.

For an authorised manual preview, inspect `git diff --cached` first. The
website builder exports the Git index, excluding unstaged edits. Use a new
or empty destination and inspect the dry run before deploying.

```sh
node scripts/build-website-source.mjs "$work/site"
(cd "$work/site" && vercel deploy --scope "$team" --project bold-website --dry)
```

After confirming the file list and protection settings, publish the preview.

```sh
(cd "$work/site" && vercel deploy --scope "$team" --project bold-website \
  --environment preview --non-interactive)
```

Confirm the target is Preview, then verify protection and review signed in.
For staging and production builds CI passes both
`--build-env VERCEL_PREVIEW_FEEDBACK_ENABLED=0` and
`--env VERCEL_PREVIEW_FEEDBACK_ENABLED=0`. Keep both on any manual rebuild.
The isolated upload has no Git metadata for branch overrides.
