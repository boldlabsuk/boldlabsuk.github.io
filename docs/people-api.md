# People API v1

This is the working contract between the [local stub](../mocks/people-api.mjs)
and the [website server](../src/server/people.ts). BOLD.OS will own the hosted
endpoint. The final contract still needs agreement with that team.

## Request

```http
GET /api/public/v1/people
Accept: application/json
```

Append the path to the environment's public API base URL. No browser cookies,
user credentials or Firebase keys are sent. The server follows no redirects.

## Response

Return HTTP 200 with `Content-Type: application/json` and an ordered array.
An empty array is a valid published directory. This example uses synthetic data.

```json
[
  {
    "slug": "alex-example",
    "name": "Alex Example",
    "role": "Postdoctoral researcher",
    "section": "Postdoc",
    "affiliation": "Oxford",
    "bio": "Alex studies learning in groups of agents.",
    "image": "https://images.example.org/alex-example.webp",
    "researchAreas": ["Multi-Agent Systems"],
    "links": { "website": "https://example.org/alex" }
  }
]
```

The executable [Zod contract](../src/shared/contracts/people.ts) validates
each response at both ends of the local integration.

| Field | Requirement |
| --- | --- |
| `slug` | Unique lowercase ASCII letters and digits separated by single hyphens |
| `name`, `role` | Nonempty public display text |
| `section` | One [People Section](../src/shared/content/people.ts) |
| `bio` | Public text, possibly empty |
| `image` | Approved absolute HTTPS URL or `/profile-assets/<filename>` on the API origin |
| `researchAreas` | Array of public labels, possibly empty |
| `piRole`, `affiliation` | Optional nonempty public labels |
| `supervisors`, `phdStartYear` | Optional array of public names and optional four-digit integer year |
| `links` | Optional object of public HTTP(S) URLs for the professional services allowed by the schema |

The supplier chooses which profiles, fields and assets may be published,
including supervisor names. It normalises labels and supplies the display
order within each section. The website groups listings by People Section.
Do not send private identifiers, publication flags, private emails, internal
photo URLs or drafts. Unknown keys and duplicate slugs invalidate the response.
A parser cannot establish consent.

Relative portrait URLs resolve against the API origin, independently of
any function path prefix. They accept a single filename with a WebP, JPEG
or PNG extension. Hosted content can point to an approved public asset host.
The browser requests portraits directly. BOLD.OS must also withdraw the asset
and account for asset caches when a photograph is unpublished.

## Freshness and failure

Each new page request reads the API. Metadata and the page share the same
result within the request. A five-second timeout, invalid JSON, a rejected
schema or a non-200 response produces an unavailable page. The website
does not reuse the last roster or substitute mock data. A successful response
without a requested slug produces a 404. The sitemap uses the same reader.

The timeout and per-request caching are initial implementation choices.
Longer cache lifetimes, publication notifications and withdrawal guarantees
remain open under [ADR 0003](adr/0003-nextjs-and-bold-os-public-content.md).
