# BOLD Lab website

[bold-lab.ai](https://bold-lab.ai) is a Next.js App Router site built with
React and TypeScript on Node.js. It serves the homepage, Our People, individual
profiles, Opportunities and the PhD advert. News and Papers remain tested and
have no public routes.

## Run locally

Use Git, Node.js 24 LTS and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open [Our People](http://localhost:3000/people), search for a name and follow
a profile. The launcher prints the website and local HTTP API addresses.
Ctrl+C stops both servers. Local development needs no credentials or BOLD.OS
checkout.

The local API reads [the public fixture](mocks/people.json) on each request
and serves only referenced portraits from `mocks/profile-assets/`. Reload the
page to see edits. Keep private inputs outside the checkout. To inspect the
API separately, run `npm run stub` and open
[the People endpoint](http://127.0.0.1:4100/api/public/v1/people).

## Validate

```sh
npm run check
```

This runs Biome, `npm test`, `npm run build` (including type checking) and
`npm run check:people` against local HTTP servers. The build needs no content
service. Run the individual commands for faster feedback during development.

## Choose a content source

Every command below runs the website locally. Set overrides in `.env.local`
using [.env.example](.env.example), then restart. Supply a base URL including
any function prefix and omit `/api/public/v1/people`.

| Command | Website | People API |
| --- | --- | --- |
| `npm run dev` | Development | Bundled stub or loopback `BOLD_OS_LOCAL_API_BASE_URL` |
| `npm run preview` | Built | Same as development |
| `npm run staging` | Development | `BOLD_OS_STAGING_API_BASE_URL` |
| `npm start` or `npm run production` | Built | `BOLD_OS_PRODUCTION_API_BASE_URL` |

Run `npm run build` before starting a built site. Staging and production
require separate HTTPS APIs. Missing or conflicting settings fail closed.
If macOS cannot open an FSEvent stream, set `WATCHPACK_POLLING=1000` in
`.env.local` and restart.

## Repository structure

| Path | Responsibility |
| --- | --- |
| `src/app/` | Routes, layouts, metadata, robots and sitemap |
| `src/client/` | React views, controls and CSS grouped by feature, plus shared components and styles |
| `src/server/` | Environment selection and server-only HTTP access |
| `src/shared/` | Site identity, public contracts and domain rules grouped by feature |
| `public/` | Website-owned public assets |
| `mocks/` | Temporary People API, approved Website Roster and portraits |
| `scripts/`, `tests/` | Local launcher, packaging, verification and behavioural tests |
| `docs/` | Architecture decisions, contracts and operating instructions |

## Deployment

[CI](.github/workflows/ci.yml) validates pull requests and pushes to the
three deployment branches. Review the protected `dev` preview linked in the
run summary, then promote to `staging` for [public, non-indexed review](https://staging.bold-lab.ai).
For an authorised release, promote the reviewed `staging` revision to `main`.
Reviewer approval allows CI to build a protected production candidate.
An operator verifies and explicitly promotes that candidate. Website releases
leave the two hosted content services unchanged. Each content server reads
one private Firestore database using its own short-lived identity. The
website and browser have no database credentials.

See the [deployment and rollback runbook](docs/deployment.md),
[People API v1](docs/people-api.md),
[architecture decision](docs/adr/0003-nextjs-and-bold-os-public-content.md)
and [Expression of Interest intake](docs/agents/tally-expression-of-interest.md).
