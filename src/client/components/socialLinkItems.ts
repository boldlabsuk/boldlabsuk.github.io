import type { PersonLinkSet } from '../../shared/people/contract'

// The lab publishes a community link separately from the People directory.
type SocialLinkSet = PersonLinkSet & { reddit?: string }

export type SocialLinkOptions = {
  links?: SocialLinkSet
  personName: string
  order?: readonly (keyof SocialLinkSet)[]
}

const personSocialLinkOrder: readonly (keyof PersonLinkSet)[] = [
  'website',
  'googleScholar',
  'twitter',
  'linkedin',
  'github',
  'bluesky',
  'instagram',
]

const labels: Record<keyof SocialLinkSet, string> = {
  website: 'Website',
  googleScholar: 'Google Scholar',
  linkedin: 'LinkedIn',
  reddit: 'Reddit',
  github: 'GitHub',
  twitter: 'X',
  bluesky: 'Bluesky',
  instagram: 'Instagram',
}

export type PersonSocialLinkItem = {
  key: string
  href: string
  label: string
  accessibleName: string
}

/** Returns nonblank links in display order with a name for each destination. */
export function getPersonSocialLinkItems({
  links,
  personName,
  order = personSocialLinkOrder,
}: SocialLinkOptions): PersonSocialLinkItem[] {
  if (!links) {
    return []
  }

  // Keep the same order regardless of how the API serialises the links.
  return order.flatMap((key) => {
    const href = links[key]

    if (!href?.trim()) {
      return []
    }

    return [
      {
        key,
        href,
        label: labels[key],
        accessibleName: `${labels[key]} for ${personName}`,
      },
    ]
  })
}
