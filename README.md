# BOLD Lab website

The public site is a single Next.js App Router application with React, TypeScript
and a Node.js server. People is the first integration with the BOLD.OS public
content API. [ADR 0003](docs/adr/0003-nextjs-and-bold-os-public-content.md)
records the architecture, ownership and rollout decisions.

## Run locally

Use Node.js 24 LTS and npm.

```sh
npm ci
npm run dev
```

Open [Our People](http://localhost:3000/people), try
[a name search](http://localhost:3000/people?q=Joao) and follow a profile.
The command starts Next.js and a loopback HTTP server on an available port.
The terminal prints both addresses. Ctrl+C stops them together. No Firebase
account, credentials, emulators or BOLD.OS checkout are needed.

Edit [mocks/people.json](mocks/people.json) and reload the page to see the
change. Keep the data public. The directory currently contains 130 profiles
in display order. Portraits live under `mocks/profile-assets/`. The stub
serves only the files referenced by the current validated directory.
The mock is intended for a browser on the development machine.

Run `npm run stub` to inspect the local API separately at
[GET /api/public/v1/people](http://127.0.0.1:4100/api/public/v1/people).
To connect a running standalone stub or a local Functions emulator, set
`BOLD_OS_LOCAL_API_BASE_URL` in `.env.local` and restart the site.

If macOS reports an unavailable FSEvent stream in a sandbox, add
`WATCHPACK_POLLING=1000` to `.env.local` and restart.

## Select a content environment

The server always requests `GET /api/public/v1/people`. The base URL can
include a Firebase function prefix. Omit the endpoint path itself.
See [.env.example](.env.example) for examples. Keep these settings server-side.

| Command | Next.js mode | Public API |
| --- | --- | --- |
| `npm run dev` | Development | Bundled local stub or `BOLD_OS_LOCAL_API_BASE_URL` |
| `npm run preview` | Built site | Same local selection as development |
| `npm run staging` | Development | `BOLD_OS_STAGING_API_BASE_URL` for the shared review API |
| `npm start` or `npm run production` | Built site | `BOLD_OS_PRODUCTION_API_BASE_URL` for published content |

Run `npm run build` before preview or production. Building requires no
content service. Staging runs a local website against the shared review API.
It does not publish the website. Hosted URLs must use HTTPS. Local overrides
must use a loopback address. If a required setting is missing, the command
stops. The website never falls back to another environment.

On Vercel, scope the staging URL to Preview and the production URL to
Production. The [server configuration](src/server/config.ts) reads
`VERCEL_ENV` and rejects conflicting overrides. The local launcher sets
`BOLD_CONTENT_ENV` explicitly. `NODE_ENV` controls framework behaviour only.
The website has no Firebase SDK, service account or direct Firestore access.
During review, the staging setting can point to the temporary hosted public
mock. BOLD.OS will provide the eventual Firebase-backed endpoints.

## Project structure

```text
src/
  app/                Next.js routes, layouts, metadata, errors and sitemap
  client/
    components/       Reusable React UI
    features/         Page views, controls and hooks grouped by feature
    styles/           Global and feature CSS
  server/
    config.ts         Environment and endpoint selection
    people.ts         Server-only HTTP reader and public projections
  shared/
    contracts/        Runtime schemas and corresponding TypeScript types
    content/          Public copy, labels and configuration
    domain/           Filtering, grouping and URL behaviour
    lib/              Formatting and URL helpers
mocks/                Development API, public fixture and portraits
public/               Website-owned assets served without access checks
scripts/              Local launcher, portrait tooling and intake verification
tests/                Client, server, shared, script and integration checks
docs/                 Decisions, research and operational notes
```

Use `@/` for cross-folder imports in the Next.js application. Direct Node.js
scripts and tests use relative file paths with extensions. Routes compose the
UI and server data. Modules under `client` and `server` may depend on
`shared`. Only interactive React entry points need `'use client'`. A
presentation component can render on the server even when it lives in
`client`. An [import test](tests/shared/architecture.test.mjs) checks these
dependencies, including type imports.

## Public routes

- `/` presents the lab, its research and its mission.
- `/people` renders the directory, including shared query filters, before
  browser-side search, filtering and history navigation take over.
- `/people/[slug]` renders one published Person, canonical URL and link
  preview. An unknown or withdrawn profile returns HTTP 404.
- `/opportunities` includes the [Expression of Interest intake](docs/agents/tally-expression-of-interest.md).
- `/opportunities/phd` presents the formal PhD application path.
- `/sitemap.xml` reflects the current public roster. `/robots.txt` discourages
  crawling outside production.

News and papers remain inactive. BOLD.OS owns authentication, publication
and editing. See the [People v1 contract](docs/people-api.md) for the HTTP
format, portrait handling and failure behaviour.

## Validation

```sh
npm test               # Unit, UI, script and contract tests
npm run build          # Next.js production build and type check
npm run check:people   # Check a built site against loopback HTTP servers
npm run check          # Biome, tests, production build and integration checks
```

The integration checks exercise server-rendered HTML, metadata, portraits,
the client bundle, updates and withdrawals without a rebuild, and failures.
They do not need a hosted project. CI runs the same checks on the migration
branch, pull requests and the three long-lived branches.

## Deployment

Work on `dev` and promote reviewed changes to `staging`. Wait for the
GitHub Actions **Deploy website for review** job before sharing a change.

| Branch | Result after checks |
| --- | --- |
| `migration/nextjs-people` and `dev` | A protected Vercel preview in the run summary |
| `staging` | [Public staging](https://staging.bold-lab.ai) on Vercel, with indexing disabled |
| `main` | Reviewer-gated Vercel production candidate for [bold-lab.ai](https://bold-lab.ai) |

The [Vercel runbook](docs/vercel-previews.md) covers isolated uploads,
verification and rollback. Staging and previews use the same hosted mock
API and approved portraits. Local `npm run staging` uses the review API
without publishing anything. Keep the checkout disconnected from Git import.

The [production runbook](docs/production.md) covers candidate checks, promotion
and rollback. The production website has a separate Vercel project and
temporary public API, initialised from the verified staging snapshot. Later
changes to staging content do not update production. Promote the reviewed
`staging` commit to `main`. Never promote `dev` directly to `main`.

The original source roster, spreadsheets, intake files, repository history
and previously deployed bundles require a separate privacy review. They are
outside the application dependency graph. Ignore patterns do not remove
files already tracked by Git. Do not place internal inputs under `public/`
or `mocks/`.

## Local portrait maintenance

```sh
npm run profile-cropper -- --list
npm run profile-cropper
npm run profile-cropper -- --source-dir path/to/approved-images
```

The cropper uses ImageMagick for previews and crops. It matches the public
fixture by slug, display name or portrait filename. It writes to
`mocks/profile-assets/` by default. Unmatched files require an explicit
`--output-dir` outside the mock portrait directory and `public/`.
