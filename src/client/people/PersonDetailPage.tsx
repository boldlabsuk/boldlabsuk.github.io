import { PageHero } from '@/client/components/PageHero'
import { SocialLinks } from '@/client/components/SocialLinks'
import { TagList } from '@/client/components/TagList'
import { Avatar } from '@/client/people/Avatar'
import type { PublicPerson } from '@/shared/people/contract'

/** Presents the public profile and any published research interests. */
export function PersonDetailPage({ person }: { person: PublicPerson }) {
  return (
    <>
      <PageHero
        eyebrow="Our People"
        title={person.name}
        description={`${person.role}${person.affiliation ? `, ${person.affiliation}` : ''}`}
      />
      <section className="section-band detail-layout person-details">
        <aside className="profile-panel">
          <Avatar person={person} size="large" />
        </aside>
        <div className="detail-main">
          {person.bio && <p className="detail-lede">{person.bio}</p>}
          {person.piRole && <p className="detail-lede">{person.piRole}</p>}
          {person.researchAreas.length > 0 && (
            <>
              <h2>Research interests</h2>
              <TagList tags={person.researchAreas} />
            </>
          )}
          <SocialLinks links={person.links} personName={person.name} />
        </div>
      </section>
    </>
  )
}
