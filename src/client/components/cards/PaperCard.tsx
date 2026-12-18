import { ExternalLink } from '@/client/components/primitives/ExternalLink'
import { TagList, TagPill } from '@/client/components/primitives/TagList'
import type { Paper } from '@/shared/content'
import { paperTypeLabels } from '@/shared/content'
import { getPrimaryPaperLink } from '@/shared/domain/papers'
import { PaperLinks } from './PaperLinks'

export function PaperCard({ paper }: { paper: Paper }) {
  const primaryLink = getPrimaryPaperLink(paper)

  return (
    <article className="paper-card">
      <div className="paper-card-top">
        <TagPill>{paperTypeLabels[paper.paperType]}</TagPill>
        <span>{paper.year}</span>
      </div>
      <h3>
        {primaryLink ? (
          <ExternalLink href={primaryLink}>{paper.title}</ExternalLink>
        ) : (
          paper.title
        )}
      </h3>
      {paper.authors.length > 0 && (
        <p className="authors">{paper.authors.join(', ')}</p>
      )}
      <p>{paper.summary ?? paper.abstract}</p>
      <TagList tags={paper.researchAreas.slice(0, 3)} />
      <PaperLinks paper={paper} />
    </article>
  )
}
