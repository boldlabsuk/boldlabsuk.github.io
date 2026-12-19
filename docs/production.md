# Production release

The public site is a Node.js Next.js application. Use the BOLD Vercel team
(`bold-26f6`). Keep production and [review deployments](vercel-previews.md)
in separate projects. Git import stays disconnected. Never upload this
checkout, its history or a copy of an internal BOLD.OS database.

| Project | Role | Website setting |
| --- | --- | --- |
| `bold-website-production` | Production website and custom domains | Production only, `BOLD_OS_PRODUCTION_API_BASE_URL=https://bold-content-mock-production.vercel.app` |
| `bold-content-mock-production` | Public People snapshot and portraits | Independently deployed static HTTP service |
| `bold-website` | Protected development previews and public staging | Preview only, `BOLD_OS_STAGING_API_BASE_URL=https://bold-content-mock.vercel.app` |

## Release the website

1. Run `npm run check`. Promote `dev` to `staging`, wait for CI and review
   [staging](https://staging.bold-lab.ai). Record the commit and current live
   deployment ID. Verify the production API separately before promotion.
2. Promote the reviewed `staging` commit to `main`. The production job in
   [CI](../.github/workflows/ci.yml) retains the original actor restrictions,
   main-only `github-pages` environment and reviewer approval. It no longer
   uploads a Pages artifact. The job exports only the allowlisted application
   files and runs a production build with `--skip-domain`.
3. Get the protected candidate URL from the approved run summary. Verify the
   SHA still matches `main`, the project is `bold-website-production` and the
   target is Production. In a signed-in browser test Home, the directory,
   search, a profile, opportunities and both forms of trailing slash URLs.
   Check the portrait host against the production API, production canonical
   URLs, sitemap and robots. An anonymous visitor must be challenged at
   the generated deployment URL. Keep bypass tokens out of logs and Git.
4. Promote that exact candidate using the CLI from a clean temporary
   directory linked to the production website. Use Node 24, the versions of
   the CLI and actions pinned in CI, and an authorised operator session.

```sh
team=bold-26f6
liveApi=https://bold-content-mock-production.vercel.app
node scripts/verify-deployment.mjs mock "$liveApi"
work=$(mktemp -d)
vercel link --cwd "$work" --project bold-website-production --scope "$team" --yes
(cd "$work" && vercel inspect "$candidate" --scope "$team")
(cd "$work" && vercel promote "$candidate" --scope "$team")
node scripts/verify-deployment.mjs production https://bold-lab.ai "$liveApi"
curl -sSI 'https://www.bold-lab.ai/people?q=Joao'
```

Expect `www` to issue a 308 to the apex with the original path and query.
Check Vercel runtime logs for API errors and confirm a browser loads all
profiles with the correct portraits. Search indexing must remain enabled
on the apex. Recheck staging separately if its environment changes.

## Access and rollback

The Vercel OIDC policy `bold-production-main` grants only the `deploy`
command for production website project `prj_kRdMjvHxyYKFLwlPdt5Kpt7kBnpN`.
It trusts GitHub Actions with audience `https://github.com/boldlabsuk`,
repository `boldlabsuk/boldlabsuk.github.io` (ID `1276970979`), push event,
ref `refs/heads/main`, the `github-pages` environment and workflow
`boldlabsuk/boldlabsuk.github.io/.github/workflows/ci.yml@refs/heads/main`.
Keep the project IDs public and credentials short-lived. Never grant the
preview policies access to either production project.

If a candidate fails, leave live domains on the current build. If a live
release fails, use `vercel rollback "$previousId" --scope "$team"` from the
linked production directory, then repeat the checks. Verify the previous
deployment still uses approved content. Roll back the mock separately if
necessary. Correct the issue on `dev` and repeat the promotion sequence.

For the first DNS migration retain the existing GitHub Pages site through
the previous 3600-second TTL. The old GoDaddy apex A values were
`185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`.
The old `www` CNAME was `boldlabsuk.github.io.`. Only restore those sets if
the old origin still supports both hostnames, valid TLS and acceptable content.
Check the authoritative answers, then the application via normal DNS.
Do not change mail, nameservers, unrelated TXT records or staging.

## Temporary production content

The public fixture is a release input. The production copy has a separate
deployment and URL, with no live link to staging. Site pushes do not
republish content. Use the commit containing the intended approved snapshot
for the mock checks, which compare all public fields and portrait bytes.
If the two snapshots intentionally diverge, verify production from its own
snapshot revision.

```sh
node scripts/verify-deployment.mjs mock https://bold-content-mock.vercel.app
work=$(mktemp -d)
node scripts/build-content-mock.mjs "$work/mock"
(cd "$work/mock" && vercel deploy --scope bold-26f6 \
  --project bold-content-mock-production --prod --non-interactive)
node scripts/verify-deployment.mjs mock https://bold-content-mock-production.vercel.app
```

Run this publication step only for an authorised content release. Keep the
production mock available until the BOLD.OS public API and assets have been
verified and the website no longer depends on the snapshot.
