# BOLD website — repository cleanup and engineering implementation plan

**Status:** Proposed implementation plan  
**Repository:** `boldlabsuk/boldlabsuk.github.io`  
**Current branch:** `dev`  
**Baseline commit:** `1c23c42`  
**Implementation methodology:** Test-driven development  
**Scope:** Website repository, associated development tooling, historical data remediation and deployment cleanup

---

# 1. Objective

The objective is to transform `bold_website` into an exceptionally clean, minimal, maintainable and efficient full-stack Next.js repository.

The resulting repository should contain everything required to develop, test, maintain and deploy the BOLD public website, alongside the deliberately retained News and Papers implementations.

Every remaining file should have a clear purpose.

The cleanup will preserve the existing production website, its functionality, its appearance, its performance and its deployment infrastructure.

The architectural decisions established in [ADR 0003](docs/adr/0003-nextjs-and-bold-os-public-content.md) remain applicable.

## 1.1 Confirmed decisions

Your answers supersede the corresponding recommendations in the previous research report.

| Decision | Final direction |
|---|---|
| Sandcastle | Completely remove |
| Sandcastle Old | Completely remove |
| Portrait cropper | Preserve as an independent external tool |
| Logo tracing utility | Remove from website repository |
| News implementation | Preserve, inactive |
| Papers implementation | Preserve, inactive |
| News and Papers public routes | Remain unavailable |
| Historical private data | Remove from Git history |
| Current public mock | Preserve until BOLD.OS integration |
| Future local mock | Small synthetic HTTP fixture |
| Additional CMS resources | Defer |
| BOLD.OS implementation | Defer |
| Firebase provisioning | Defer |
| Monorepo | Do not introduce |
| Framework | Keep Next.js |
| Frontend | Keep React |
| Language | Keep TypeScript |
| Styling | Keep existing CSS technology |
| Hosting | Keep Vercel |
| Testing | Existing tooling with TDD |
| Runtime performance | Maintain or improve |
| Algorithmic complexity | Maintain or improve |
| Maximum code file length | 800 code lines |
| Maximum function length | 50 code lines |

---

# 2. Non-negotiable engineering requirements

These requirements apply to every implementation phase.

## 2.1 Runtime performance

The cleanup must preserve or improve the asymptotic time and space complexity of every affected operation.

This applies individually to each operation. An improvement in one area cannot justify a regression elsewhere.

The implementation must:

- Avoid unnecessary iterations.
- Avoid repeatedly processing unchanged information.
- Avoid unnecessary intermediate arrays and objects.
- Avoid nested iteration where existing sets or maps can provide membership checks.
- Avoid additional API requests.
- Avoid unnecessary React rerenders.
- Avoid increasing browser JavaScript unnecessarily.
- Avoid speculative caching or indexing infrastructure.
- Avoid combinatorial enumeration and exhaustive solution-search algorithms.
- Reuse the existing runtime and data processing machinery.

Existing visitor-facing name search, exact profile lookup and directory filtering remain supported. I interpret your prohibition on search algorithms as excluding additional computational exploration, brute-force approaches and combinatorial optimisation.

Publication eligibility, validation and privacy checks must remain deterministic and exact.

Where an operation can be implemented directly in constant or linear time, we should do so.

## 2.2 Performance verification

Before refactoring begins, establish a reproducible performance baseline.

| Measurement | Acceptance requirement |
|---|---|
| Server-side roster retrieval | No additional API requests |
| Profile resolution | Same or better complexity |
| Directory filtering | Same or better complexity |
| Filter option generation | Same or better complexity |
| Directory rendering | No material runtime regression |
| Search submission | No material latency regression |
| Browser JavaScript | No unexplained increase |
| Browser CSS | Maintain or reduce |
| Initial page delivery | No material regression |
| Build performance | Investigate any regression |
| Test execution | Maintain or improve |

Use the existing Node.js runtime, browser profiling capabilities, Next.js build output and integration tests.

Measurements should use the same inputs, runtime version, production build configuration and machine where possible. Repeat measurements to separate normal timing variation from genuine regressions.

**No performance regression should be accepted simply because the resulting code looks cleaner.**

## 2.3 Coding standards

Apply the [Google TypeScript Style Guide](https://google.github.io/styleguide/tsguide.html) and [Google JavaScript Style Guide](https://google.github.io/styleguide/jsguide.html), together with your additional project-specific requirements.

| Rule | Requirement |
|---|---|
| File length | Maximum 800 code lines |
| Function length | Maximum 50 code lines |
| Excluded from line counts | Blank lines, comments and documentation |
| Function documentation | Google-style JSDoc |
| Internal comments | Plain-English explanations of the logical steps |
| Naming | Descriptive, readable, unambiguous |
| Function responsibility | One coherent responsibility |
| Duplication | Centralise genuinely shared behaviour |
| Formatting | Existing Biome configuration |
| Dependencies | Introduce none unless demonstrably necessary |

Functions should read naturally from beginning to end, with whitespace separating meaningful steps.

Comments should explain the purpose of each operation and why it exists. Documentation should explain the function's contract, relevant inputs, output and failure conditions.

For TypeScript, use the existing type system to describe types and JSDoc to explain behaviour.

Apply these requirements to existing maintained application code, scripts and tests throughout the cleanup, including retained inactive features.

### Existing violations identified

A preliminary inspection using the existing TypeScript compiler identified five functions exceeding your 50-line requirement.

| File | Function | Approximate code lines |
|---|---|---:|
| `tests/integration/check-next-people.mjs` | `checkPages` | 148 |
| `scripts/verify-deployment.mjs` | `verifyWebsite` | 97 |
| `src/client/features/opportunities/PhdSections.tsx` | Application section renderer | 88 |
| `scripts/build-content-mock.mjs` | `buildContentMock` | 56 |
| `tests/scripts/verify-deployment.test.mjs` | `publicSite` | 53 |

These should be split according to their existing responsibilities.

The inspected TypeScript and JavaScript files already satisfy the 800-line file requirement. The external cropper's embedded HTML and JavaScript require a separate review.

## 2.4 Simplicity

The following architectural rules should guide the implementation.

- Prefer direct functions over additional classes.
- Prefer ordinary React components over component factories.
- Prefer direct imports over large barrel exports.
- Prefer existing browser and Node.js capabilities over new dependencies.
- Keep feature-specific code inside its feature.
- Centralise logic once multiple features genuinely need it.
- Avoid generic abstractions for hypothetical future requirements.
- Keep configuration explicit and easy to inspect.
- Avoid creating directories containing a single trivial utility.
- Remove obsolete implementations completely.
- Improve existing code instead of creating parallel versions.

There should be no new state management library, ORM, dependency injection framework, component framework, build system, monorepo manager or architectural layer.

---

# 3. Target repository architecture

This is the updated structure incorporating your decisions to retain News and Papers.

```text
bold_website/
│
├── .github/
│   ├── CODEOWNERS
│   └── workflows/
│       └── ci.yml
│
├── docs/
│   ├── adr/
│   │   ├── 0001-real-people-roster-and-profile-assets.md
│   │   ├── 0002-tally-for-expression-of-interest-intake.md
│   │   └── 0003-nextjs-and-bold-os-public-content.md
│   ├── agents/
│   │   ├── domain.md
│   │   ├── issue-tracker.md
│   │   ├── tally-expression-of-interest.md
│   │   └── triage-labels.md
│   ├── deployment.md
│   └── people-api.md
│
├── mocks/
│   ├── people-api.mjs
│   ├── people.json
│   └── profile-assets/
│
├── public/
│   ├── bold_full_vector_logo.svg
│   ├── bold_full_vector_logo_white_no_background.svg
│   ├── butterfly_swam.png
│   ├── logo_only_b_no_background_white_outline.svg
│   └── research-pillar.svg
│
├── scripts/
│   ├── build-content-mock.mjs
│   ├── build-website-source.mjs
│   ├── run-site.mjs
│   ├── verify-deployment.mjs
│   └── verify-tally-expression-of-interest.mjs
│
├── src/
│   │
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── not-found.tsx
│   │   ├── robots.ts
│   │   ├── sitemap.ts
│   │   │
│   │   ├── people/
│   │   │   ├── page.tsx
│   │   │   ├── error.tsx
│   │   │   └── [slug]/
│   │   │       └── page.tsx
│   │   │
│   │   └── opportunities/
│   │       ├── page.tsx
│   │       └── phd/
│   │           └── page.tsx
│   │
│   ├── client/
│   │   ├── components/
│   │   │   ├── SiteShell.tsx
│   │   │   ├── SiteHeader.tsx
│   │   │   ├── SiteFooter.tsx
│   │   │   ├── ExternalLink.tsx
│   │   │   ├── SocialLinks.tsx
│   │   │   ├── PageHero.tsx
│   │   │   ├── SelectFilter.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   └── TagList.tsx
│   │   │
│   │   ├── home/
│   │   │   ├── HomePage.tsx
│   │   │   ├── HeroLogo.tsx
│   │   │   └── home.css
│   │   │
│   │   ├── people/
│   │   │   ├── PeopleDirectory.tsx
│   │   │   ├── PeopleFilters.tsx
│   │   │   ├── PersonListing.tsx
│   │   │   ├── PersonDetailPage.tsx
│   │   │   ├── Avatar.tsx
│   │   │   ├── usePeopleDirectoryFilters.ts
│   │   │   └── people.css
│   │   │
│   │   ├── opportunities/
│   │   │   ├── OpportunitiesPage.tsx
│   │   │   ├── PhdPage.tsx
│   │   │   ├── PhdSections.tsx
│   │   │   ├── PhdSummary.tsx
│   │   │   ├── useInitialFragment.ts
│   │   │   ├── opportunities.css
│   │   │   └── phd.css
│   │   │
│   │   ├── news/                       Inactive
│   │   │   ├── NewsPage.tsx
│   │   │   ├── NewsPostPage.tsx
│   │   │   ├── ArticleCard.tsx
│   │   │   └── news.css
│   │   │
│   │   ├── papers/                     Inactive
│   │   │   ├── PapersPage.tsx
│   │   │   ├── PaperCard.tsx
│   │   │   ├── PaperItem.tsx
│   │   │   ├── PaperLinks.tsx
│   │   │   └── papers.css
│   │   │
│   │   └── styles/
│   │       ├── globals.css
│   │       ├── layout.css
│   │       └── components.css
│   │
│   ├── server/
│   │   ├── config.ts
│   │   └── people.ts
│   │
│   └── shared/
│       ├── people/
│       │   ├── contract.ts
│       │   ├── directory.ts
│       │   ├── filters.ts
│       │   └── sections.ts
│       │
│       ├── opportunities/
│       │   ├── opportunities.ts
│       │   └── expression-of-interest.ts
│       │
│       ├── news/                       Inactive
│       ├── papers/                     Inactive
│       └── site.ts
│
├── tests/
│   ├── client/
│   ├── server/
│   ├── shared/
│   ├── integration/
│   ├── scripts/
│   └── fixtures/
│
├── .env.example
├── .gitignore
├── .vercelignore
├── AGENTS.md
├── CONTEXT.md
├── README.md
├── biome.jsonc
├── next.config.ts
├── package.json
├── package-lock.json
├── tsconfig.json
└── vercel.json
```

The tree is illustrative at the individual component level. Existing shared controls required by inactive features, test helpers and meaningful supporting functions should be preserved where necessary.

The important permanent decision is the ownership of each directory.

## 3.1 Source dependencies

```text
                       src/app
                  Next.js routing
                    /         \
                   /           \
                  ▼             ▼
            src/client      src/server
           Presentation     Data access
                  \             /
                   \           /
                    ▼         ▼
                     src/shared
               Contracts and rules
```

| Directory | Permitted internal dependencies |
|---|---|
| `app` | `app`, `client`, `server`, `shared` |
| `client` | `client`, `shared` |
| `server` | `server`, `shared` |
| `shared` | `shared` |

Keep the existing architectural dependency test.

The application must never import directly from `mocks`, `tests`, private source material or external maintenance tooling.

---

# 4. Implementation roadmap

I would execute the cleanup through ten phases.

| Phase | Work | Priority |
|---|---|---|
| 0 | Baseline, inventory and preservation | Critical |
| 1 | Remove private source material from the active tree | Critical |
| 2 | Completely remove Sandcastle | Critical |
| 3 | Remediate historical private data | Critical |
| 4 | Extract maintenance tools and remove retired assets | High |
| 5 | Refactor frontend and shared architecture | High |
| 6 | Simplify testing and enforce coding standards | High |
| 7 | Improve runtime efficiency | High |
| 8 | Simplify deployment and documentation | High |
| 9 | Verify, release and retire previous infrastructure | Critical |

Each phase should produce an independently reviewable result.

The history rewrite receives its own controlled maintenance window because it changes commit identities and affects all existing clones.

---

# Phase 0 — Baseline, inventory and preservation

## Objective

Establish exactly what exists before anything is removed.

### 0.1 Establish the implementation branch

Create a dedicated working branch from the current `dev` branch.

Recommended name:

```text
refactor/repository-cleanup
```

Preserve the established promotion direction.

```text
refactor/repository-cleanup
            │
            ▼
           dev
            │
            ▼
         staging
            │
            ▼
           main
```

Continue using the current `dev`, `staging` and `main` branches.

Do not create additional permanent branches.

### 0.2 Record the current engineering baseline

Capture:

- Current Git commit identifiers.
- Tracked file count and size.
- Application source file count.
- Dependency versions.
- Existing test coverage by behaviour.
- Production and staging deployment identifiers.
- Environment configuration names.
- Current public API endpoints.
- Public route inventory.
- Website deployment allowlist.
- Installed development commands.

### 0.3 Record the performance baseline

Using the existing application and controlled fixtures, measure:

- Production build time.
- Development startup time.
- Directory initial rendering.
- Profile server rendering.
- Name filtering.
- Combined filtering.
- Browser back and forward navigation.
- Filter option generation.
- Browser JavaScript and CSS sizes.
- Number of upstream requests per rendered page.
- Memory allocation in frequently executed directory operations.

Test the current 130-person roster and larger synthetic datasets to identify growth behaviour.

Synthetic scaling checks should reuse the existing test infrastructure.

### 0.4 Capture the visual baseline

Record desktop and mobile views of:

- Homepage.
- People directory.
- Filtered People directory.
- Individual profile.
- Opportunities.
- PhD advert.
- Missing profile.
- Empty search results.
- API unavailable state.

Include the recently fixed behaviour:

- No doubled navbar border.
- Blue name on hover.
- No hover underline.
- Correct keyboard focus treatment.
- Clickable portraits.
- No Vercel toolbar on staging or production.

### 0.5 Inventory preservation requirements

Classify existing material into four categories.

| Category | Treatment |
|---|---|
| Website-owned implementation | Retain |
| Private operational information | Preserve securely outside repository |
| Independently useful developer tools | Extract |
| Regenerable or obsolete material | Remove |

The untracked `temp-full-stack-engineer-search/` directory must be preserved independently.

Existing `.env.local` configuration, local authentication state and required developer settings must remain functional.

### Completion criteria

- [ ] Implementation branch established.
- [ ] Current test and performance results recorded.
- [ ] Current deployments identified.
- [ ] Visual baseline captured.
- [ ] Required private material classified.
- [ ] Recovery arrangements documented.

---

# Phase 1 — Remove private source material

## Objective

Make the active website repository contain exclusively publishable website material.

## 1.1 Preserve private originals

Move required originals into an approved, access-controlled BOLD storage location.

The website repository should cease to be responsible for storing source spreadsheets, membership information, internal contact details or original intake archives.

The approved storage location must be confirmed before destroying the existing copies.

## 1.2 Remove the following tracked material

```text
incoming/
our_people.json
BOLD Sign-up form (Responses).xlsx
phd_student_start_years.csv
```

| Material | Files |
|---|---:|
| Incoming directory | 158 |
| Root roster JSON | 1 |
| Root signup spreadsheet | 1 |
| Root PhD CSV | 1 |
| **Total** | **161** |

Preserve:

```text
mocks/people.json
mocks/profile-assets/
```

These contain the approved public representations used by the current development and mock deployment architecture.

## 1.3 Remove obsolete Git LFS configuration

The existing `.gitattributes` file contains a rule for the historical signup ZIP archive.

Following the source-material removal:

- Confirm no remaining website files require LFS.
- Remove the obsolete tracking rule.
- Remove `.gitattributes` if it becomes empty.
- Include the old LFS object in the historical remediation inventory.

## 1.4 Strengthen prevention

Using existing Git configuration and validation tooling:

- Retain ignore patterns for historical source material.
- Prevent known private intake directories and filenames from being tracked again.
- Keep the explicit Vercel deployment allowlist.
- Verify raw inputs cannot enter the application import graph.
- Require review of changes to deployment packaging and public data contracts.

CI provides a backstop. Private material should be kept outside the checkout in the first place, because CI only sees files after they have been pushed.

## 1.5 Verification

Confirm the website operates successfully when none of the 161 historical files are present.

Verify:

- Local startup.
- Production build.
- People directory.
- Individual profiles.
- Mock API.
- Portrait loading.
- Sitemap.
- Deployment packaging.
- Existing privacy tests.

### Completion criteria

- [ ] All 161 historical inputs removed from the active tracked tree.
- [ ] Required originals preserved privately.
- [ ] No runtime dependency on removed files.
- [ ] No deployment dependency on removed files.
- [ ] Obsolete LFS rule removed.
- [ ] Reintroduction safeguards working.
- [ ] Approved mock content unchanged.

**Projected tracked size after this phase: 9.15 MiB.**

---

# Phase 2 — Completely remove Sandcastle

## Objective

Eliminate Sandcastle from the website codebase and its associated local development infrastructure.

There will be no external Sandcastle repository or retained Sandcastle installation specifically for this project.

## 2.1 Inspect all associated worktrees

The current inventory is significant.

| Resource | Count |
|---|---:|
| Main working checkout | 1 |
| Additional Sandcastle worktrees | 48 |
| Branch-attached worktrees | 24 |
| Detached worktrees | 24 |
| Sandcastle branch references | 31 |
| Worktree disk usage | 8.4 GB |

For every additional worktree:

1. Determine its checked-out commit.
2. Identify uncommitted changes.
3. Identify untracked files.
4. Determine whether its changes are already represented in `dev`.
5. Identify valuable website work that exists nowhere else.
6. Preserve only genuinely valuable website changes.

Six worktree tips require particular attention because they are outside the current `dev` ancestry.

Preservation of valuable website changes does not require preserving Sandcastle itself.

## 2.2 Remove worktrees and branches

Once inspected:

- Remove the 48 Sandcastle worktrees through Git's worktree management commands.
- Remove Sandcastle issue branches.
- Remove Sandcastle merge branches.
- Remove obsolete worktree administrative records.
- Remove project-specific Sandcastle artifacts and logs.
- Check for associated project-specific Docker resources.
- Remove only resources demonstrably owned by this project's Sandcastle implementation.

Git supports explicit worktree removal and distinguishes clean checkouts from those containing uncommitted work. [Git worktree documentation](https://git-scm.com/docs/git-worktree)

## 2.3 Remove tracked Sandcastle implementation

Delete both directories.

```text
.sandcastle/
.sandcastle.old/
```

Remove:

- Agent orchestration implementation.
- Dockerfile.
- Agent prompts.
- Smoke-test prompts.
- Sandcastle-specific tests.
- Merge automation.
- Sandcastle-specific configuration.
- Obsolete ignore rules.
- Documentation references.

## 2.4 Remove dependencies

Remove from `package.json` and regenerate the lockfile consistently.

| Dependency | Action |
|---|---|
| `@ai-hero/sandcastle` | Remove |
| `@commander-js/extra-typings` | Remove |
| `commander` | Remove |
| `tsx` | Keep |

`tsx` is required by the current client testing infrastructure independently of Sandcastle.

Remove the `npm run sandcastle` command.

## 2.5 Clean related configuration

Review:

- `biome.jsonc`
- `.gitignore`
- `.vercelignore`
- `package.json`
- `package-lock.json`
- `AGENTS.md`
- README and operational documentation

Remove configuration that exists exclusively for Sandcastle.

Include the two historical Sandcastle directory paths in the planned history cleanup so obsolete tooling and potentially sensitive agent configuration do not remain in those historical paths.

### Completion criteria

- [ ] No `.sandcastle/`.
- [ ] No `.sandcastle.old/`.
- [ ] No Sandcastle npm command.
- [ ] No Sandcastle dependencies.
- [ ] No Sandcastle worktrees.
- [ ] No Sandcastle branches belonging to this project.
- [ ] No project-specific Sandcastle infrastructure left behind.
- [ ] Valuable website changes preserved.
- [ ] One primary website checkout remains.

**Expected local disk recovery: approximately 8.4 GB, subject to preserved work and filesystem accounting.**

---

# Phase 3 — Remove historical private data

## Objective

Remove historical private material from the Git repository and address separately retained copies.

This is the most operationally sensitive phase.

## 3.1 Preserve the repository identity

Retain:

```text
github.com/boldlabsuk/boldlabsuk.github.io
```

The existing repository identity is used by:

- GitHub Actions.
- Vercel OIDC permissions.
- Production reviewer controls.
- Deployment workflow conditions.
- Branch rules.
- Existing repository references.

Creating an entirely new repository would require rebuilding and validating those relationships.

## 3.2 Prepare historical remediation

Inventory:

- All relevant branches and tags.
- Historical filenames and renamed copies.
- Historical roster blobs.
- Original spreadsheets.
- Original photographs and intake archives.
- Git LFS object identifiers.
- Historical public profile asset paths.
- Previous deployment artifacts.
- Pull request references.
- Existing clones and forks.
- Relevant cached pages.

Identify any historical material that must be retained privately before rewriting.

Avoid creating permanent, unrestricted backup branches containing the affected data.

## 3.3 Rehearse the rewrite privately

Use a separate restricted working copy for the history rewrite rehearsal.

I recommend the established `git-filter-repo` tooling for this operation, following GitHub's remediation guidance.

The rehearsal must demonstrate:

- All identified private file paths are removed.
- Historical renamed copies are addressed.
- Identified sensitive Git objects are no longer reachable from intended published references.
- Required source history is preserved where possible.
- All active branches retain their intended state.
- Current approved website data remains intact.
- The production implementation remains buildable.

## 3.4 Coordinate the actual rewrite

Before publishing rewritten references:

- Pause concurrent repository changes.
- Record current branch heads.
- Record deployment and workflow state.
- Prevent accidental deployment during maintenance.
- Confirm the affected developers and clones are accounted for.
- Arrange any necessary temporary branch-protection adjustments.
- Establish a restricted recovery copy and retention period.

Then publish the verified rewritten history.

Immediately restore any temporarily modified protections.

The ordinary feature-development promotion convention remains `dev → staging → main`. The coordinated replacement of historical references is a separate maintenance operation.

## 3.5 Remove residual copies

Address:

- Remote Git LFS storage.
- GitHub cached views.
- Affected pull request references.
- Obsolete GitHub Actions artifacts.
- Old local clones and worktrees.
- Historical staging and production deployments.
- Identified public forks where cooperation is available.

GitHub documents that rewriting history alone does not necessarily remove remote LFS objects, cached views or copies held in other clones and forks.

[GitHub sensitive data removal guidance](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository) · [GitHub LFS removal guidance](https://docs.github.com/en/repositories/working-with-files/managing-large-files/removing-files-from-git-large-file-storage)

We should coordinate with GitHub Support where required and avoid deleting the repository as a shortcut.

## 3.6 Replace local checkouts

After the remote rewrite is verified:

- Establish a fresh working clone.
- Restore approved local configuration.
- Re-establish `dev` as the working branch.
- Verify the clean installation.
- Check Vercel CLI integration.
- Verify production and staging permissions.
- Retire obsolete clones containing historical references.

### Completion criteria

- [ ] Private source material absent from the current tree.
- [ ] Identified private historical paths removed from published Git references.
- [ ] Remote LFS remediation completed or outstanding provider actions explicitly recorded.
- [ ] Old clones prevented from accidentally reintroducing history.
- [ ] Repository identity preserved.
- [ ] Branch protections restored.
- [ ] CI/CD operational.
- [ ] Production availability preserved throughout.

Historical third-party copies cannot be guaranteed to disappear. The completion report should distinguish verified removals from outstanding external copies.

---

# Phase 4 — Extract maintenance tools and remove obsolete assets

## 4.1 Create an independent portrait cropper

I recommend placing the cropper here on your machine:

```text
~/Documents/bold-tools/profile-cropper/
```

It should be an independent utility with its own lifecycle.

```text
bold-tools/
└── profile-cropper/
    ├── README.md
    ├── package.json
    ├── .gitignore
    ├── src/
    │   ├── server.mjs
    │   └── index.html
    └── tests/
        └── cropper.test.mjs
```

This would be outside `bold_website` and outside BOLD.OS.

I would keep it private and locally maintained initially.

### Required extraction work

The existing cropper cannot simply be moved unchanged.

It currently:

- Imports `mocks/people.json`.
- Imports the website's Zod contract.
- Uses `mocks/profile-assets/` as its default output destination.
- Writes crop records into `context/profile-crops.json`.
- Assumes the website's directory structure.

Remove those dependencies.

The independent version should support:

- An explicit input directory.
- An explicit output directory.
- An optional independently supplied public portrait manifest.
- Private local crop records.
- The existing ImageMagick processing implementation.
- Local browser-based cropping.
- Filename matching.
- Ambiguous-name rejection.
- Duplicate-output prevention.
- Safe output paths.
- Existing square-crop behaviour.

The tool should remain usable when the website repository is completely absent.

Its source repository must contain no actual researchers' private information or original photographs.

Once verified independently, remove:

```text
scripts/profile-cropper.mjs
scripts/profile-cropper.html
tests/scripts/profile-cropper.test.mjs
```

Remove its website npm command and README instructions.

## 4.2 Remove the logo tracer

Remove:

```text
scripts/trace-logo.mjs
```

This is an unreferenced design maintenance utility. Preserve an external copy alongside the cropper if it has continuing design value, without adding any integration into the website.

## 4.3 Remove retired assets

Remove:

```text
legacy/
```

Preserve any valuable original design material in an approved external design asset location first.

## 4.4 Simplify public assets

Review the following four candidates.

```text
bold_full_vector_logo_no_background.svg
favicon.svg
logo_only_b_no_background.svg
logo_only_b_white_no_background.svg
```

Confirm historical external references and browser icon behaviour before removal.

Keep the five currently referenced assets.

Update the deployment allowlist at the same time.

## 4.5 Clean local generated material

Remove obsolete generated Vite material, including `dist/`, once its contents have been classified.

Retain or regenerate standard active development directories as appropriate.

```text
node_modules/
.next/
.vercel/
```

These are normal local development artifacts. They should remain outside version control.

Move `temp-full-stack-engineer-search/` to an appropriate independent location, preserving its contents.

Classify and relocate the ignored `context/` directory, including any crop records required by the external tool.

### Completion criteria

- [ ] Cropper operates independently.
- [ ] Cropper tests pass outside the website.
- [ ] Website contains no cropper integration.
- [ ] No obsolete logo-processing script.
- [ ] No `legacy/`.
- [ ] Remaining public assets are justified.
- [ ] No accidental loss of local development credentials or unrelated work.

---

# Phase 5 — Refactor the frontend and shared architecture

## 5.1 Retain the Next.js application structure

Keep:

```text
src/app/
src/client/
src/server/
src/shared/
```

These are the permanent structural boundaries.

The existing `src/app/` organisation is already close to the desired result. Most work should happen inside `client/` and `shared/`.

## 5.2 Flatten the frontend

Remove unnecessary intermediate directories.

| Current | Target |
|---|---|
| `client/features/home/` | `client/home/` |
| `client/features/people/` | `client/people/` |
| `client/features/opportunities/` | `client/opportunities/` |
| `client/features/news/` | `client/news/` |
| `client/features/papers/` | `client/papers/` |
| `client/components/cards/` | Appropriate feature or shared components |
| `client/components/forms/` | Appropriate feature or shared components |
| `client/components/layout/` | `client/components/` |
| `client/components/primitives/` | `client/components/` or consuming feature |

Keep meaningful feature-specific controls close to their consumers.

Avoid creating numerous small folders with only one component.

## 5.3 Preserve News and Papers

Your decision to retain these implementations changes the original removal proposal.

Keep their:

- Page components.
- Detail components.
- Article and paper components.
- Search and filtering controls.
- Data types.
- Existing public sample content.
- Domain logic.
- Feature-specific styles.
- Existing behavioural tests.

I checked their current dependencies again. The following components are required by those implementations and should be retained.

```text
ArticleCard.tsx
PaperCard.tsx
PaperItem.tsx
PaperLinks.tsx
FilterBar.tsx
SearchInput.tsx
SectionHeader.tsx
```

The following shared components are also used by active and inactive functionality.

```text
PageHero.tsx
EmptyState.tsx
SelectFilter.tsx
TagList.tsx
ExternalLink.tsx
```

### How inactive functionality should work

```text
src/client/news/       Exists
src/shared/news/       Exists

src/client/papers/     Exists
src/shared/papers/     Exists
```

There will be no corresponding entries within `src/app/`.

| URL | Expected response |
|---|---|
| `/news` | 404 |
| `/news/example` | 404 |
| `/papers` | 404 |
| `/publications` | 404 |

There should also be:

- No navigation links to inactive features.
- No homepage links to unavailable pages.
- No corresponding sitemap entries.
- No inactive feature CSS loaded globally.
- No inactive JavaScript imported by active pages.
- No inactive data initialisation on visitor requests.
- No Firebase or CMS integration for these features.

The existing deployment builder exports all matching TypeScript and CSS files beneath the four `src` boundaries. Narrow its existing selection to exclude inactive feature-owned directories from the deployment upload, and verify that the exported application still builds independently.

The complete development checkout should continue to type-check and test the retained code.

This gives us a clean, inexpensive way to preserve future work without adding feature-flag infrastructure.

## 5.4 Remove genuinely unused components

After the revised dependency inspection, three components remain candidates for complete removal.

```text
PersonCard.tsx
OpportunityCard.tsx
FeatureCard.tsx
```

These have no identified consumers in the active website or the preserved News and Papers implementations.

Also remove:

- Obsolete placeholder opportunity records.
- Unused opportunity types.
- Unused labels.
- Unused imports.
- Unused helper functions.
- Corresponding obsolete styles and tests.

Preserve the current Expression of Interest routes and PhD application logic.

## 5.5 Simplify shared content

Replace the existing broad shared content structure with domain-oriented definitions.

```text
shared/
├── people/
├── opportunities/
├── news/
├── papers/
└── site.ts
```

Remove the broad `shared/content/index.ts` re-export module.

Move types alongside the domain that owns them.

For example:

| Information | Owner |
|---|---|
| Public Person schema | `shared/people/contract.ts` |
| People Section taxonomy | `shared/people/sections.ts` |
| Directory grouping | `shared/people/directory.ts` |
| URL filters | `shared/people/filters.ts` |
| PhD deadlines | `shared/opportunities/opportunities.ts` |
| Tally configuration | `shared/opportunities/expression-of-interest.ts` |
| News types | `shared/news/` |
| Paper types | `shared/papers/` |
| Website identity and navigation | `shared/site.ts` |

Retain common utilities only when they have multiple genuine consumers.

## 5.6 Simplify styling

Keep CSS.

Organise styles according to ownership.

```text
client/
├── styles/
│   ├── globals.css
│   ├── layout.css
│   └── components.css
├── home/
│   └── home.css
├── people/
│   └── people.css
├── opportunities/
│   ├── opportunities.css
│   └── phd.css
├── news/
│   └── news.css
└── papers/
    └── papers.css
```

Move responsive styles alongside the components or features they affect.

Retain global CSS for global design tokens, typography, resets, shared navigation and common layout behaviour.

### Specific CSS migration requirements

| Existing file | Required action |
|---|---|
| `papers.css` | Move active profile-detail styling into People |
| `cards.css` | Separate active grid and tag styles from inactive cards |
| `pages.css` | Preserve shared search controls |
| `responsive.css` | Distribute responsive rules by feature |
| `news.css` | Retain with inactive News implementation |
| `people.css` | Remove unused historical PersonCard styles |
| `site.css` | Simplify or eliminate unnecessary global imports |

Review CSS cascade order and responsive breakpoints after each move.

### Completion criteria

- [ ] Four permanent source boundaries maintained.
- [ ] Frontend hierarchy flattened.
- [ ] News and Papers retained and tested.
- [ ] Inactive implementations absent from public routes and active browser bundles.
- [ ] Obsolete components removed.
- [ ] Shared types and helpers placed with their owners.
- [ ] Existing website appearance preserved.

---

# Phase 6 — Simplify testing and enforce engineering standards

## 6.1 Test-driven development methodology

Use the supplied `$tdd` skill throughout implementation.

For each behavioural change:

```text
Agree public interface
          │
          ▼
Write one behavioural test
          │
          ▼
Confirm intended failure
          │
          ▼
Implement smallest complete change
          │
          ▼
Confirm passing behaviour
          │
          ▼
Inspect production implementation
          │
          ▼
Review and simplify
          │
          ▼
Proceed to next behaviour
```

For existing behaviour that is already correct, establish passing characterisation coverage before moving or simplifying the implementation.

Pure refactoring should preserve that coverage continuously. We should not deliberately break correct functionality to manufacture a failing test.

Do not batch-write an entire suite before beginning implementation.

## 6.2 Proposed public interfaces for testing

The previously confirmed deployment and API interfaces remain applicable. Before writing additional tests, document and confirm any newly introduced testing interfaces as required by the TDD skill.

| Public interface | Behaviour to verify |
|---|---|
| `npm run dev` | Starts local website and isolated HTTP content service |
| `npm run staging` | Uses only configured staging content |
| `npm run production` | Uses only configured production content |
| `GET /api/public/v1/people` | Public response contract and approved photographs |
| `/people` | Grouping, search, filters and ordering |
| `/people/[slug]` | Profile rendering, metadata and withdrawal |
| `/opportunities` | Expression of Interest and route selection |
| `/opportunities/phd` | Deadlines and Formal Application Path |
| `/news` and `/papers` | Remain unavailable |
| External cropper CLI | Independent input, output and crop processing |
| Website deployment command | Approved application inputs only |
| Mock deployment command | Approved snapshot and referenced portraits only |
| Deployment verifier | Correct environment, routes and content |
| GitHub release workflow | Branch isolation and approval behaviour |

Repository hygiene and Git history operations require additional operational verification outside the application test suite.

## 6.3 Consolidate client tests

Current client tests frequently follow this pattern.

```text
.test.mjs
    │
    ▼
Spawn separate TSX process
    │
    ▼
-case.tsx
```

I identified ten wrappers launching 21 separate TSX scenarios.

Consolidate these into directly executable tests using the existing Node test runner and `tsx`.

Preserve:

- Browser-style DOM simulation.
- Existing static asset loader.
- Time mocking for deadline tests.
- Independent scenario state.
- Cleanup between tests.
- Existing assertions covering inactive News and Papers.

Avoid introducing Jest, Vitest or another test framework.

## 6.4 Simplify test data

Separate three responsibilities.

| Data | Purpose |
|---|---|
| Approved public snapshot | Current mock service and publication parity |
| Small synthetic fixtures | Domain and behavioural testing |
| Mutable synthetic HTTP responses | Publication, withdrawal and error behaviour |

Tests verifying directory functionality should primarily use small, understandable synthetic examples.

Keep the current 130-person snapshot verification as a publication-specific check.

A future legitimately modified roster must be able to pass behavioural tests.

## 6.5 Enforce source standards

Use existing Biome formatting and linting alongside source review through the existing TypeScript compiler where useful.

Check:

- File length.
- Function length.
- Documentation.
- Clear parameter names.
- Function cohesion.
- Unused exports.
- Duplicate logic.
- Dependency boundaries.
- Comment accuracy.
- Error handling.
- Runtime complexity.

Keep these checks outside visitor-facing runtime paths.

### Completion criteria

- [ ] Existing meaningful behavioural coverage retained.
- [ ] Redundant test wrappers removed.
- [ ] Inactive feature tests retained.
- [ ] Production paths contain no test-specific behaviour.
- [ ] All maintained code files satisfy the 800-line rule.
- [ ] All maintained functions satisfy the 50-line rule.
- [ ] Function documentation and explanatory comments meet the agreed standard.

---

# Phase 7 — Runtime efficiency improvements

This phase deserves particular attention given your strict performance requirement.

The inspection identified several concrete improvements that can be made using the existing machinery.

## 7.1 Optimise supervisor filtering

Current implementation:

[src/shared/domain/people.ts](src/shared/domain/people.ts)

The existing directory option generator builds a set of supervisors and an ordered array of Principal Investigator supervisors.

It then performs repeated array membership checks to exclude already-listed Principal Investigators.

Let:

- `P` represent the number of Principal Investigator supervisors.
- `S` represent the number of unique supervisors.

The existing exclusion step can require work proportional to `P × S`.

### Planned improvement

Reuse the existing supervisor set.

Remove each prioritised supervisor from it once, then retain the existing alphabetical ordering for remaining supervisors.

| Operation | Current | Target |
|---|---:|---:|
| Supervisor exclusion | O(P × S) | Expected O(P + S) |
| Existing result ordering | Preserved | Preserved |
| Additional indexing infrastructure | None | None |

The existing final sorting cost remains applicable.

## 7.2 Optimise portrait prioritisation

Current implementation:

[src/client/features/people/PeopleDirectory.tsx](src/client/features/people/PeopleDirectory.tsx)

The directory currently flattens every visible Person Listing into an intermediate array to select the first six portraits for priority loading.

Only six entries are needed.

### Planned improvement

Collect the first six visible listing slugs directly from the existing ordered sections and stop immediately once six have been collected.

| Operation | Current | Target |
|---|---:|---:|
| Priority selection time | O(N) | O(1) with fixed six-image and section limits |
| Temporary listing allocation | O(N) | O(1) |
| Number of prioritised portraits | 6 | 6 |

The complete directory render remains proportional to the number of listings rendered.

## 7.3 Avoid unnecessary directory rerenders

The current filter hook holds the draft name input alongside the committed directory filters.

Changing the draft text can therefore cause the parent directory to execute its filtering and rendering work again.

Measure the current behaviour.

If confirmed, localise draft input state to the relevant search control while preserving:

- Explicit search submission.
- URL updates.
- Browser history.
- Active filter pills.
- Input clearing.
- Keyboard interactions.

Prefer ordinary React state locality before adding memoisation.

## 7.4 Preserve efficient profile retrieval

The current server retrieves the published directory and resolves a profile by slug.

For the present collection-based API, this is appropriate.

| Operation | Current approach |
|---|---|
| Retrieve published directory | One upstream request |
| Validate directory | Linear in response data size |
| Resolve one profile | Linear scan |
| Generate metadata | Reuses request-level result |
| Render page | Reuses request-level result |

Do not build an additional map for every request when only one lookup is required.

Do not introduce a persistent profile index or another database.

A dedicated upstream profile endpoint can be evaluated during BOLD.OS integration if the collection size eventually justifies it.

## 7.5 Preserve efficient directory filtering

The current directory already performs a single primary pass over the roster.

Retain:

- Existing section grouping.
- Supplied display order.
- Early rejection for non-matching entries.
- Existing normalisation.
- Exact filter matching.
- No generation of combinations of possible filters.

Account for the lengths of names, research area arrays and supervisor lists when evaluating real operation costs.

## 7.6 Improve retained Papers grouping

The inactive Papers implementation currently groups papers by repeatedly copying previously constructed arrays.

When numerous papers belong to the same year, this can produce quadratic copying behaviour.

Replace repeated copying with a single accumulation pass over the existing collection.

| Operation | Current worst case | Target |
|---|---:|---:|
| Group papers by year | O(N²) | O(N) |

Also move invariant query normalisation outside per-paper filtering where applicable.

This keeps the preserved code ready for future activation.

## 7.7 Reduce browser-side responsibilities

Investigate isolating the interactive reading-position behaviour of the PhD advert from the static page content.

The existing page contains a substantial amount of static presentation that is currently imported through a Client Component.

Use existing Next.js Server Component capabilities where the change reduces browser implementation complexity and delivered JavaScript.

Preserve deadline-sensitive rendering and interactive navigation.

## 7.8 Performance approval

Every optimisation must be evaluated independently.

A proposed optimisation should be discarded if it:

- Makes the implementation substantially more complicated.
- Increases asymptotic runtime or memory consumption.
- Introduces additional network operations.
- Produces an unexplained measurable regression.
- Requires additional runtime infrastructure for negligible benefit.

### Completion criteria

- [ ] No increase in Big-O complexity.
- [ ] Supervisor exclusion simplified.
- [ ] Portrait prioritisation bounded.
- [ ] Unnecessary directory recomputation investigated.
- [ ] Existing profile request deduplication retained.
- [ ] Quadratic Papers grouping removed.
- [ ] Browser bundle measurements reviewed.
- [ ] Runtime results compared against the Phase 0 baseline.

---

# Phase 8 — Simplify deployment and documentation

## 8.1 Retain existing environment isolation

```text
Local development
    └── Local HTTP mock

Development preview
    └── Staging mock API

Staging
    └── Staging mock API

Production
    └── Independent production mock API
```

Keep the existing Vercel projects.

| Project | Responsibility |
|---|---|
| `bold-website` | Protected previews and public staging |
| `bold-website-production` | Public production website |
| `bold-content-mock` | Staging public content |
| `bold-content-mock-production` | Production public content |

No Firebase infrastructure changes during this cleanup.

## 8.2 Retire migration-specific infrastructure

The migration branch is already an ancestor of the current `dev`, `staging` and `main` branches.

Remove its:

- Special CI trigger.
- Preview deployment exception.
- Vercel OIDC deployment permission.
- Documentation references.
- Local and remote branch references after verification.

Keep the normal long-lived branches.

```text
dev
staging
main
```

## 8.3 Simplify the CI workflow

Preserve one primary workflow.

```text
.github/workflows/ci.yml
```

Retain the following behaviour.

```text
Validation
    │
    ├── Dependency installation
    ├── Formatting and linting
    ├── Behavioural tests
    ├── Production build
    └── Integration checks
             │
             ▼
      Deployment decision
             │
     ┌───────┼──────────┐
     ▼       ▼          ▼
    dev   staging      main
     │       │          │
 Protected  Public    Reviewer
 preview   staging    approval
                         │
                         ▼
                   Production
                    candidate
                         │
                         ▼
                     Promotion
```

Remove obsolete setup conditions that were necessary before Vercel was configured.

Retain:

- Short-lived deployment credentials.
- Separate production permissions.
- Production environment reviewer gate.
- Current-branch-head checks.
- Isolated application uploads.
- Protected candidate verification.
- Explicit production promotion.
- Rollback procedures.

The existing `github-pages` environment name should remain until a deliberate identity migration is justified.

## 8.4 Decouple website verification from the mock snapshot

This is an important prerequisite for the eventual BOLD.OS integration.

The current verifier assumes a specific researcher, roster and hosted mock configuration.

Separate its responsibilities within the existing verification script.

| Verification | Required behaviour |
|---|---|
| Mock publication | Exact approved JSON and portrait parity |
| Website deployment | Correctly renders the configured environment's published data |
| API contract | Valid schema, fields, slugs and assets |
| Preview protection | Anonymous access is appropriately challenged |
| Content changes | Legitimate additions and withdrawals remain compatible |

The website deployment verifier must support:

- Different staging and production rosters.
- A valid empty directory.
- Legitimately withdrawn researchers.
- Changed profile names.
- Absolute HTTPS portrait URLs.
- Relative API-hosted portrait paths.
- API base URLs containing function prefixes.
- Correct missing-profile handling.

Use the existing map and set membership machinery.

Retrieve the environment's published collection once per verification operation, and check a bounded selection of individual profiles during ordinary deployment verification.

Keep complete snapshot and portrait verification associated with deliberate mock publication.

This avoids introducing an unnecessary number of full-directory API requests into every deployment.

## 8.5 Consolidate documentation

Target:

```text
docs/
├── adr/
├── agents/
├── deployment.md
└── people-api.md
```

Consolidate:

```text
docs/vercel-previews.md
docs/production.md
```

Into:

```text
docs/deployment.md
```

Remove the superseded Cloudflare hosting research document after preserving any still-relevant recovery information in the operational runbook.

Update ADR 0003 with a dated implementation-status section identifying the completed Vercel migration.

Preserve the historical rationale.

Simplify `README.md` so that it covers:

1. What the project is.
2. Required development tools.
3. How to start the website.
4. How to run validation.
5. Repository structure.
6. Environment selection.
7. Deployment workflow.
8. Links to detailed documentation.

Update `AGENTS.md` with the agreed engineering standards, including performance, simplicity, documentation, line limits and TDD requirements.

### Completion criteria

- [ ] One clear deployment workflow.
- [ ] No special migration branch handling.
- [ ] Production approval gate preserved.
- [ ] Existing OIDC security boundaries preserved.
- [ ] Deployment checks support legitimate roster changes.
- [ ] One consolidated deployment runbook.
- [ ] Current architecture accurately documented.
- [ ] No changes to live content or environment ownership.

---

# Phase 9 — Final verification and release

## 9.1 Clean installation

Perform the final verification from an independently clean checkout.

The intended developer experience remains:

```bash
npm ci
npm run dev
```

The website must start locally without:

- Firebase credentials.
- A running BOLD.OS checkout.
- Access to production data.
- Vercel authentication.
- Original roster spreadsheets.
- Portrait-processing utilities.
- Sandcastle.

The main validation command remains:

```bash
npm run check
```

## 9.2 Functional acceptance matrix

| Behaviour | Required outcome |
|---|---|
| Homepage | Existing content and design preserved |
| People directory | All 130 currently published profiles |
| Name search | Existing matching behaviour |
| Role filtering | Correct results |
| Supervisor filtering | Existing ordering and grouping |
| Research area filtering | Correct results |
| Affiliation filtering | Correct results |
| Combined filters | Correct results |
| Browser history | Filters restored correctly |
| Profile hover | Blue name without underline |
| Portrait click | Correct individual profile |
| Keyboard navigation | Accessible focus and activation |
| Missing profile | HTTP 404 |
| Profile withdrawal | Removed without rebuilding |
| API failure | Controlled unavailable state |
| Opportunities | Existing functionality preserved |
| PhD advert | Correct deadline handling |
| Tally | Existing intake contract preserved |
| News | Unavailable publicly |
| Papers | Unavailable publicly |
| Sitemap | Current published routes |
| Production indexing | Enabled |
| Staging indexing | Disabled |
| Vercel toolbar | Absent on staging and production |
| Private inputs | Absent from website and deployment outputs |

## 9.3 Release sequence

### Development

- Merge the reviewed cleanup into `dev`.
- Confirm validation passes.
- Inspect the protected Vercel preview.
- Compare performance and presentation against the baseline.

### Staging

- Promote `dev` to `staging`.
- Verify the deployment completes.
- Open the actual `https://staging.bold-lab.ai` domain in Chrome.
- Exercise the complete visitor experience.
- Confirm the staging content source.
- Review desktop and mobile presentation.

### Production

- Promote the verified `staging` revision to `main`.
- Retain production reviewer approval.
- Create the protected production candidate.
- Verify its production configuration.
- Promote the exact reviewed candidate.
- Inspect the actual `https://bold-lab.ai` domain in Chrome.
- Verify the production content source.
- Confirm `www` redirection.
- Confirm no runtime errors.

No domain or GoDaddy changes are anticipated.

## 9.4 Retire previous hosting infrastructure

The previous GitHub Pages origin and Cloudflare snapshot were still returning pages during the earlier inspection.

Once clean Vercel rollback targets have been established:

- Unpublish the old GitHub Pages deployment.
- Review and remove historical Cloudflare Pages snapshots and previews.
- Retire obsolete Cloudflare deployment configuration.
- Address stale deployment artifacts containing superseded content.
- Verify previous hosting endpoints no longer serve the retired websites.
- Preserve unrelated DNS, account settings and services.

Retain current Vercel staging and production infrastructure.

## 9.5 Rollback strategy

| Failure | Recovery |
|---|---|
| Application refactor breaks a feature | Revert the relevant implementation commit |
| Development preview fails | Correct on the working branch |
| Staging release fails | Restore the previous verified staging deployment |
| Production candidate fails | Leave current production domains unchanged |
| Promoted production deployment fails | Restore the previous verified clean Vercel deployment |
| History rewrite verification fails | Stop before publication and correct the restricted rehearsal |
| Public content verification fails | Preserve the last authorised mock deployment |

A rollback must never republish historical private information.

---

# 5. Revised dependency target

Following the cleanup, I would expect the following direct dependencies to remain.

## Runtime dependencies

| Dependency | Purpose |
|---|---|
| `next` | Full-stack framework |
| `react` | React frontend |
| `react-dom` | React rendering |
| `zod` | Public API validation |
| `server-only` | Server module boundary |
| `@next/env` | Environment loading |
| `@fortawesome/fontawesome-svg-core` | Icons |
| `@fortawesome/free-brands-svg-icons` | Professional links |
| `@fortawesome/free-solid-svg-icons` | Interface icons |
| `@fortawesome/react-fontawesome` | React icon rendering |

## Development dependencies

| Dependency | Purpose |
|---|---|
| `typescript` | Type checking |
| `@types/node` | Node.js definitions |
| `@types/react` | React definitions |
| `@types/react-dom` | React DOM definitions |
| `@biomejs/biome` | Formatting and linting |
| `jsdom` | DOM testing and deployment verification |
| `tsx` | TypeScript and JSX test execution |

**Total target: 17 direct dependencies.**

The existing lockfile should remain committed.

---

# 6. Revised cleanup estimates

Retaining News and Papers changes the original estimates.

I would now expect approximately the following result.

| Cumulative cleanup | Tracked files | Tracked size |
|---|---:|---:|
| Current baseline | 503 | 251.65 MiB |
| Remove historical intake material | 342 | 9.15 MiB |
| Remove legacy, old Sandcastle and LFS rule | 312 | 8.47 MiB |
| Completely remove current Sandcastle | 303 | 8.41 MiB |
| Extract maintenance utilities and remove obsolete research | 298 | 8.34 MiB |
| Remove three genuinely unused components | 295 | 8.34 MiB |
| Remove four unnecessary public assets | **291** | **8.28 MiB** |
| Consolidate tests and supporting modules | ~275–285 | ~8.3 MiB |
| Eventually replace real-person mock with synthetic fixtures | ~150–165 | ~1–2 MiB |

These are planning estimates. Documentation additions, function splitting, test consolidation and retained supporting modules will affect the exact result.

## Expected outcome

| Metric | Current | Target |
|---|---:|---:|
| Tracked repository contents | 251.65 MiB | ~8.3 MiB |
| Tracked files | 503 | ~280 |
| Local worktrees | 49 | 1 |
| Sandcastle branches | 31 | 0 |
| Sandcastle infrastructure | 8.4 GB | 0 |
| Direct development dependencies | 10 | 7 |
| Direct runtime dependencies | 10 | 10 |
| Website-integrated portrait utilities | 2 implementation files | 0 |
| Active public content areas | 3 | 3 |
| Preserved inactive content areas | 2 | 2 |
| Additional frameworks | — | 0 |

The Git history and LFS remediation will affect actual clone size independently from these tracked-tree measurements.

---

# 7. Future BOLD.OS integration

The following remains explicitly outside this cleanup implementation.

- Modifying the BOLD.OS repository.
- Creating Firebase projects.
- Configuring hosted Firestore databases.
- Deploying Firebase Cloud Functions.
- Implementing editorial approval.
- Creating additional public CMS endpoints.
- Introducing persistent website content caching.
- Replacing the current production mock.

However, the cleanup must leave the website prepared for the eventual transition.

## Intended final architecture

```text
                BOLD.OS
          Authenticated editing
                    │
                    ▼
           Publication policy
                    │
                    ▼
            Approved content
                    │
          ┌─────────┴─────────┐
          ▼                   ▼
      Firestore          Cloud Storage
          │                   │
          └─────────┬─────────┘
                    ▼
          Firebase HTTPS Function
                    │
                    ▼
         GET /api/public/v1/people
                    │
                    ▼
           Next.js server layer
                    │
              Zod validation
                    │
                    ▼
              React website
                    │
                    ▼
                Visitors
```

When this integration is completed:

1. Switch the staging API configuration.
2. Verify content edits, withdrawals and photographs.
3. Switch production through the existing release workflow.
4. Retire both hosted mock projects.
5. Remove the full approved roster snapshot and real portraits from the website source.
6. Preserve a small synthetic local HTTP fixture.
7. Remove hosted mock publication tooling that is no longer required.

No additional website architecture should be necessary to achieve this transition, apart from any changes required by the final agreed API contract.

---

# 8. Definition of done

The repository cleanup is complete only when all of the following are satisfied.

### Repository hygiene

- [ ] Historical private inputs removed from active website source.
- [ ] Historical Git remediation completed and independently verified.
- [ ] Sandcastle completely removed.
- [ ] Sandcastle Old completely removed.
- [ ] Additional Sandcastle worktrees removed.
- [ ] Unrelated local work preserved externally.
- [ ] Retired assets removed.
- [ ] Portrait cropper preserved independently.
- [ ] Obsolete tooling removed.

### Architecture

- [ ] Four permanent source boundaries maintained.
- [ ] Feature-oriented frontend structure.
- [ ] Minimal server-side implementation.
- [ ] Shared domain logic centralised.
- [ ] News and Papers preserved.
- [ ] News and Papers inaccessible publicly.
- [ ] No unnecessary architectural layers.
- [ ] No additional runtime dependencies.

### Code quality

- [ ] Maximum 800 code lines per file.
- [ ] Maximum 50 code lines per function.
- [ ] Google-style function documentation.
- [ ] Clear narrative comments.
- [ ] Descriptive naming.
- [ ] Appropriate whitespace.
- [ ] Obsolete abstractions removed.
- [ ] No duplicated implementations where one shared implementation suffices.

### Performance

- [ ] No increase in asymptotic time complexity.
- [ ] No increase in asymptotic memory complexity.
- [ ] No additional upstream network calls.
- [ ] No material measured runtime regression.
- [ ] Existing efficient operations preserved.
- [ ] Identified unnecessary processing removed.
- [ ] No combinatorial or speculative search machinery.

### Testing and deployment

- [ ] Test-driven implementation completed.
- [ ] Clean installation verified.
- [ ] `npm run dev` verified.
- [ ] `npm run check` passing.
- [ ] Development preview verified.
- [ ] Staging verified through its actual domain.
- [ ] Production verified through its actual domain.
- [ ] Existing production approval protections preserved.
- [ ] Production rollback verified.
- [ ] Previous hosting infrastructure retired.
- [ ] Documentation reflects the resulting architecture.

---

## Final recommendation

I would treat this as **one comprehensive repository cleanup project, with a separately controlled Git history remediation operation**.

The permanent engineering structure should remain exceptionally straightforward.

```text
bold_website/
├── src/          Application implementation
├── public/       Website-owned public assets
├── mocks/        Temporary public content service
├── tests/        Behavioural verification
├── scripts/      Required operational tooling
├── docs/         Architecture and operations
└── .github/      Continuous integration and deployment
```

The portrait cropper will survive independently. News and Papers will remain available for future development. Sandcastle will be removed completely. BOLD.OS remains deferred.

The website should look and behave exactly as it does today, with substantially less surrounding complexity and several measurable opportunities for improved runtime efficiency.

**This is the implementation plan. No files, Git references, private data or infrastructure have been modified during this planning pass.**
