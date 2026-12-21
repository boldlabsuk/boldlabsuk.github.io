# Next.js website and the BOLD.OS public content API

Accepted on 18 December 2026. This decision describes the target architecture.

## Implementation status on 21 December 2026

The Next.js migration to Vercel is complete. Protected development previews
and [public staging](https://staging.bold-lab.ai) share one website project
and a staging mock API. [Production](https://bold-lab.ai) has its own website
project and independent mock API. The [deployment runbook](../deployment.md)
describes the approval gate, isolated uploads, verification and rollback.

Each hosted People API now reads an independent private Cloud Firestore
database. This amendment supersedes the temporary static hosting and Firebase
deferral in the [original cleanup objective](../cleanup-objective.md).
The Vercel content function reads one ordered publication per request and
serves approved portraits separately. The website still consumes only the
versioned HTTP contract. Local development uses the loopback stub by default.

BOLD.OS integration, editorial policy and the internal data model remain
deferred. The temporary databases contain only the public representation.

## Context

The former Vite site derived the Website Roster from a repository file,
generated profile routes at build time and applied listing rules in
application code. Editing a profile could require a software release.
BOLD.OS already managed overlapping information, so updates could diverge.

A previous production bundle contained entries excluded from the directory.
Hiding an entry in React cannot protect information already delivered to a
visitor. Source material, repository history and previous deployments
require separate review. Changing the application cannot withdraw existing
copies.

## Decision

Redesign the website in its existing repository. Existing UI and domain
behaviour inform the migration. Both products can change their internal
implementations and schemas. They remain independently deployable.

| Owner | Responsibilities |
| --- | --- |
| [BOLD.OS](https://github.com/bold-lab-ai/bold-os) | Authentication, permissions, editing, publication policy, approved public content and the versioned HTTP API |
| Firebase, managed by BOLD.OS | Firestore for content, Cloud Storage for assets and an HTTPS Cloud Function for the initial API |
| Public website | Anonymous visitor experience, server-side retrieval and validation, caching, presentation, metadata and navigation |
| Vercel | Target host for the Next.js application, Node.js runtime, rendered pages and public assets |

Use TypeScript and the Next.js App Router. [React Server Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
load public content through a [server-only data access layer](https://nextjs.org/docs/app/guides/data-security)
and render the initial page and profile metadata. Validate incoming data with
Zod. Client Components receive the public values needed for interactions such
as search and filtering. There is no website login or administration console.

### Publication boundary

BOLD.OS acts as the headless CMS. It decides which people and fields may be
published and constructs an explicit public representation before responding.
A public slug identifies a Person. Approved names, roles, affiliations,
biographies, research interests, photographs and professional links can be
published. Internal identifiers, Slack records, private contacts, permissions,
drafts and administrative metadata stay inside BOLD.OS.

[Firestore rules grant reads at document level](https://firebase.google.com/docs/firestore/security/rules-fields).
The BOLD.OS backend must enforce publication policy when using administrative
clients. Keep restricted originals private and publish only approved assets.
The website receives no internal records or Firebase administrative credentials.
Schema validation is a second check on the public response. It cannot determine
whether a researcher consented to publication.

### First integration and subsequent publication

BOLD.OS will implement **`GET /api/public/v1/people`** in a TypeScript
[Firebase HTTPS Cloud Function](https://firebase.google.com/docs/functions/http-events).
The website consumes that collection for `/people` and `/people/[slug]`.
Profile URLs resolve at request time. The API contract insulates the website
from changes to internal storage. Projects, publications, news and opportunities
are possible later resources under the same versioned API.

After integration, a researcher or administrator edits information in BOLD.OS.
BOLD.OS validates it, applies publication policy and updates the approved
representation. The website refreshes its cached content so additions, edits
and withdrawals can reach visitors without a website commit, build or deployment.

### Local development and rollout

Use the same versioned route, response contract and server reader in every
environment. The local HTTP stub serves only visible profiles, their public
fields and referenced portraits. Treat the mock format as provisional.
The original rollout plan anticipated the following sources after integration.

| Environment | Website | Content |
| --- | --- | --- |
| Local | localhost | Public mock first, then local BOLD.OS endpoints using seeded demo data |
| Staging | staging.bold-lab.ai | Public API backed by isolated staging Firebase data |
| Production | bold-lab.ai | Published BOLD.OS content after integration |

[BOLD.OS development guidance](https://github.com/bold-lab-ai/bold-os/blob/main/AGENTS.md)
documents `npm start` for the demo app and `npm run emulators` for local services.
Use a demo project for [Firestore](https://firebase.google.com/docs/emulator-suite/connect_firestore)
and [Functions](https://firebase.google.com/docs/emulator-suite/connect_functions)
integration. The BOLD.OS `start:real` command connects to live resources.
Keep ordinary development isolated. No complete production database copy to
staging is authorised.

Keep the promotion path **`dev` → `staging` → `main`** and existing review
controls. The original plan kept Cloudflare Pages and GitHub Pages available
through the [Vercel cutover](https://vercel.com/docs/frameworks/full-stack/nextjs).
Configure [environment-specific sources](https://vercel.com/docs/environment-variables)
before enabling hosted integration. Verify the data source when
[promoting a deployment](https://vercel.com/docs/deployments/promoting-a-deployment).

## Consequences and open decisions

The new site needs a server runtime. In return it can render crawlable profiles,
prepare link previews and refresh content independently of software releases.
The stub supports testing changes and withdrawals across the website boundary.
The [working v1 contract](../people-api.md) and failure handling are provisional.
Website uploads exclude the mock, raw inputs and internal tooling.
The public API and portraits remain accessible even when the website
deployment requires sign-in.

- **Contract and storage**. Agree the API host, response schema, slug and
  asset lifecycle, backend storage layout and how approved content is produced.
- **Editorial policy**. Decide on automatic publication or review, permissions,
  drafts, withdrawals, notifications, cache lifetimes and invalidation.
- **Infrastructure**. Verify [staging isolation](https://firebase.google.com/docs/projects/dev-workflows/overview-environments),
  project availability, [IAM responsibilities](https://firebase.google.com/docs/projects/iam/overview)
  and who deploys the function. Staging needs its own Firebase-backed public API.
  Provisioning, sanitised seeding and review access remain open.
- **Hosting**. Review runtime placement when integrating BOLD.OS. Its
  [Firebase configuration](https://github.com/bold-lab-ai/bold-os/blob/main/firebase.json)
  places Firestore in `europe-west2`.

## Website implementation

Use a single [Next.js source tree](https://nextjs.org/docs/app/getting-started/project-structure).
Keep routing in `src/app`, presentation in `src/client`, environment selection
and HTTP data access in `src/server`, and public schemas and domain logic in
`src/shared`. The local stub and its data live in `mocks/` outside the application.
The website always calls the configured content service over HTTP. Local
development starts the stub unless a loopback emulator is configured.
Staging and production require their respective public API URLs.

## Relationship to earlier decisions

This supersedes [ADR 0001](0001-real-people-roster-and-profile-assets.md)
for roster sourcing, eligibility and portrait publication in the redesigned
site. Preserve People Sections and directory behaviour where appropriate.
A non-directory profile requires its own publication decision in BOLD.OS.
This also supersedes the static-hosting assumption of
[ADR 0002](0002-tally-for-expression-of-interest-intake.md).
Tally continues to handle Expression of Interest intake.
