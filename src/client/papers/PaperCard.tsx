import { ExternalLink } from '@/client/components/ExternalLink'
import { TagList, TagPill } from '@/client/components/TagList'
import type { Paper } from '@/shared/papers/content'
import { paperTypeLabels } from '@/shared/papers/content'
import { getPrimaryPaperLink } from '@/shared/papers/papers'
import { PaperLinks } from './PaperLinks'

/** Highlights a paper with its summary or abstract and up to three tags. */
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
