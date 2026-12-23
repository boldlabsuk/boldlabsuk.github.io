import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import {
  faBluesky,
  faGithub,
  faGoogleScholar,
  faReddit,
  faSquareLinkedin,
  faXTwitter,
} from '@fortawesome/free-brands-svg-icons'
import { faInstagram } from '@fortawesome/free-brands-svg-icons/faInstagram'
import { faHouseChimney } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { ExternalLink } from '@/client/components/ExternalLink'
import {
  getPersonSocialLinkItems,
  type SocialLinkOptions,
} from './socialLinkItems'

const socialLinkIcons: Record<string, IconDefinition> = {
  website: faHouseChimney,
  googleScholar: faGoogleScholar,
  twitter: faXTwitter,
  linkedin: faSquareLinkedin,
  reddit: faReddit,
  github: faGithub,
  bluesky: faBluesky,
  instagram: faInstagram,
}

/**
 * Shows the available accounts in the order chosen for this part of the site.
 *
 * @param props Destinations, account owner and optional compact presentation.
 * @returns Labelled links or icons, or nothing when no links are public.
 */
export function SocialLinks(props: SocialLinkOptions & { compact?: boolean }) {
  // The footer and directory share the same accessible labels and icons.
  const items = getPersonSocialLinkItems(props)
  if (items.length === 0) return null

  const { compact } = props
  return (
    <div
      className={compact ? 'social-links social-links-compact' : 'social-links'}
    >
      {items.map((item) => {
        const content = compact ? (
          <SocialLinkIcon key={item.key} icon={item.key} />
        ) : (
          item.label
        )
        const title = compact ? item.label : undefined

        return (
          <ExternalLink
            ariaLabel={item.accessibleName}
            href={item.href}
            key={item.key}
            title={title}
          >
            <span data-social-link-key={item.key}>{content}</span>
          </ExternalLink>
        )
      })}
    </div>
  )
}

/** Leaves the accessible name to the enclosing link. */
function SocialLinkIcon({ icon }: { icon: string }) {
  const iconDefinition = socialLinkIcons[icon]

  return (
    <span
      className={`social-link-icon social-link-icon-fontawesome social-link-icon-${icon}`}
      aria-hidden="true"
    >
      <FontAwesomeIcon
        icon={iconDefinition}
        aria-hidden="true"
        focusable="false"
      />
    </span>
  )
}
