import { SocialLinks } from '@/client/components/SocialLinks'
import type { PersonListing as PersonListingViewModel } from '@/shared/people/directory'
import { Avatar } from './Avatar'

/** Shows a compact listing and links the name if given a profile URL. */
export function PersonListing({
  imagePriority = 'auto',
  listing,
  profileHref,
}: {
  imagePriority?: 'auto' | 'high'
  profileHref?: string
  listing: PersonListingViewModel
}) {
  return (
    <article className="person-listing">
      <h3>
        {profileHref ? (
          <a className="person-profile-link" href={profileHref}>
            {listing.name}
          </a>
        ) : (
          listing.name
        )}
      </h3>
      <Avatar person={listing} imagePriority={imagePriority} />
      {listing.phdStartYear !== undefined && (
        <p className="person-phd-start-year">{listing.phdStartYear}</p>
      )}
      {listing.piRole && <p className="person-pi-role">{listing.piRole}</p>}
      {!listing.piRole && listing.peopleSection === 'Associate Faculty' && (
        <p className="person-pi-role">{listing.role}</p>
      )}
      {listing.affiliation && (
        <p className="person-affiliation">{listing.affiliation}</p>
      )}
      <div className="person-listing-social-slot">
        <SocialLinks links={listing.links} personName={listing.name} compact />
      </div>
    </article>
  )
}
