# BOLD Website

Static Vite and React website for BOLD, a unified AI research lab in the UK
formed from three university AI labs.

## Getting Started

Install dependencies once:

```bash
npm install
```

Start the local development server:

```bash
npm run dev
```

Vite prints the local URL after the server starts, usually
`http://localhost:5173/`.

## Useful Commands

```bash
npm run dev      # start the local development server
npm test         # run the node test suite
npm run lint     # run Biome linting
npm run format   # format supported files with Biome
npm run check    # run Biome, tests, and production build
npm run build    # type-check, build, and generate static routes
npm run preview  # preview the production build locally
```

## Routes

- `/` - homepage and hero landing page
- `/people` - people directory
- `/people/[slug]` - optional person profile pages
- `/opportunities` - current adverts and the embedded Expression of Interest form
- `/opportunities/phd` - BOLD PhD Advert and formal application instructions

The homepage’s “Express interest” link goes directly to
`/opportunities#express-interest`. See the [intake guide](docs/agents/tally-expression-of-interest.md#website-invitation)
for how the PhD deadline affects the advert and available form options.

News and papers modules/content are retained in `src`, but those routes are not
enabled for the launch site.

## Deployment

The repository uses three long-lived branches and a one-direction promotion
flow:

| Branch | Purpose | Deployment |
| --- | --- | --- |
| `dev` | Local development and integration | None |
| `staging` | Supervisor review | [staging.bold-lab.ai](https://staging.bold-lab.ai) through Cloudflare Pages |
| `main` | Public production | `https://bold-lab.ai` through GitHub Pages |

Routine work starts on `dev`. Promote a reviewed commit from `dev` to
`staging`; after approval, promote the same commit from `staging` to `main`.
Do not merge `dev` directly into `main`.

A push to `main` starts the production workflow. The existing `github-pages`
environment protection then requires approval from `ravihammond` or
`boldlabsuk` before that deployment becomes live.

`.github/workflows/ci.yml` validates pushes to all three long-lived branches.
`.github/workflows/deploy.yml` builds only `main` and publishes `dist` to
GitHub Pages. The separate Cloudflare Pages project `bold-lab-preview` builds
only `staging`. Cloudflare calls this the project's production branch because
[custom domains with external DNS](https://developers.cloudflare.com/pages/how-to/custom-branch-aliases/)
serve that branch. GoDaddy points the `staging` CNAME to `bold-lab-preview.pages.dev`.
The Cloudflare build adds `X-Robots-Tag: noindex` to the review site.
Staging is publicly accessible. Share the custom domain for reviews.

The workflow has a deploy-job guard so only these GitHub actors can start or
rerun the Pages deployment from the current workflow definition:

- `ravihammond`
- the current repository owner, via `github.repository_owner`

Other collaborators can still commit, push, create branches, and submit pull
requests. If another user pushes to `main` or manually starts the deploy
workflow, the deploy job is skipped and no GitHub Pages deployment is created.

This workflow guard is not a substitute for repository-level protection: a user
with direct permission to change workflow files on `main` could edit the guard.
GitHub repository settings should also protect the `github-pages` environment
with `ravihammond` and `boldlabsuk` as required reviewers, admin bypass disabled
for strict enforcement, and deployment branches limited to `main`.

## Project Structure

- `src/app` - application shell and document metadata
- `src/features` - route-level feature pages
- `src/ui` - shared layout, cards, forms, and primitive components
- `src/content` - structured site content
- `src/domain` - domain types and content shaping
- `public` - static assets served directly
- `scripts` - build and maintenance scripts

The GitHub Pages workflow publishes the Vite build output from `dist`. The
Vercel rewrite in `vercel.json` is retained for hosting environments that need
all direct route visits to serve `index.html`.

## Profile Cropping

```bash
npm run profile-cropper
npm run profile-cropper -- --source-dir path/to/replacement-photos
```

The cropper opens a local browser UI for manual square crops. Full roster mode
loads the Website Roster sources. `--source-dir` mode loads only the images in
that folder, matches them to known people by filename/name/slug when possible,
and writes the cropped outputs to `public/profile-assets/`.
