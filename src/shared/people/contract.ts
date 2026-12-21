import { z } from 'zod'
import { peopleSectionOrder } from './sections.ts'

export const peoplePath = '/api/public/v1/people'

const label = z.string().trim().min(1)

// Require an explicit HTTP(S) origin without embedded credentials.
const publicUrl = z
  .httpUrl()
  .regex(/^https?:\/\/[^/\s?#@\\]+(?:[/?#][^\s\\]*)?$/i)
const publicLinks = z.strictObject({
  website: publicUrl.optional(),
  googleScholar: publicUrl.optional(),
  linkedin: publicUrl.optional(),
  github: publicUrl.optional(),
  twitter: publicUrl.optional(),
  bluesky: publicUrl.optional(),
  instagram: publicUrl.optional(),
})

// Shared by the local HTTP stub and the website. BOLD.OS owns publication eligibility.
const publicPersonSchema = z.strictObject({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: label,
  role: label,
  section: z.enum(peopleSectionOrder),
  piRole: label.optional(),
  affiliation: label.optional(),
  bio: z.string(),
  image: z.union([
    z.string().regex(/^\/profile-assets\/[A-Za-z0-9-]+\.(?:webp|jpe?g|png)$/),
    publicUrl.refine((url) => url.startsWith('https://')),
  ]),
  researchAreas: z.array(label),
  supervisors: z.array(label).optional(),
  phdStartYear: z.int().min(1000).max(9999).optional(),
  links: publicLinks.optional(),
})

export type PublicPerson = z.infer<typeof publicPersonSchema>

export const publicPeopleSchema = z
  .array(publicPersonSchema)
  .refine(
    (people) =>
      new Set(people.map((person) => person.slug)).size === people.length,
    'Public profile slugs must be unique',
  )

export type PersonLinkSet = NonNullable<PublicPerson['links']>
