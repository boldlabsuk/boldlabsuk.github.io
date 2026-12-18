import { ExternalLink } from '@/client/components/primitives/ExternalLink'
import { TagPill } from '@/client/components/primitives/TagList'
import type { Opportunity } from '@/shared/content'
import { opportunityTypeLabels } from '@/shared/content'
import { formatDate, titleCase } from '@/shared/lib/format'

export function OpportunityCard({ opportunity }: { opportunity: Opportunity }) {
  return (
    <article className="current-opportunity-card">
      <div>
        <TagPill>{opportunityTypeLabels[opportunity.type]}</TagPill>
        <TagPill>{titleCase(opportunity.status)}</TagPill>
      </div>
      <h3>{opportunity.title}</h3>
      <p>{opportunity.summary}</p>
      <dl>
        {opportunity.location && (
          <div>
            <dt>Location</dt>
            <dd>{opportunity.location}</dd>
          </div>
        )}
        {opportunity.deadline && (
          <div>
            <dt>Deadline</dt>
            <dd>{formatDate(opportunity.deadline)}</dd>
          </div>
        )}
      </dl>
      <div className="inline-links">
        {opportunity.link && (
          <ExternalLink href={opportunity.link}>View details</ExternalLink>
        )}
        {opportunity.contactEmail && (
          <a href={`mailto:${opportunity.contactEmail}`}>Contact</a>
        )}
      </div>
    </article>
  )
}
