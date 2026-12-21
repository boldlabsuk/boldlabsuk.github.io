import type { PublicPerson } from '../../shared/people/contract'

type PersonSocialLinkKey = keyof NonNullable<PublicPerson['links']>

export const personSocialLinkOrder: readonly PersonSocialLinkKey[] = [
  'website',
  'googleScholar',
  'twitter',
  'linkedin',
  'github',
  'bluesky',
  'instagram',
]

const labels: Record<PersonSocialLinkKey, string> = {
  website: 'Website',
  googleScholar: 'Google Scholar',
  linkedin: 'LinkedIn',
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

export function getPersonSocialLinkItems({
  links,
  personName,
}: {
  links?: PublicPerson['links']
  personName: string
}): PersonSocialLinkItem[] {
  if (!links) {
    return []
  }

  return personSocialLinkOrder.flatMap((key) => {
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

export function getPersonPrimaryLinkName({
  personName,
  primaryPersonLink,
}: {
  personName: string
  primaryPersonLink: string | null
}) {
  if (!primaryPersonLink) {
    return null
  }

  return `Visit ${personName} primary profile`
}
