import { ExternalLink } from '@/client/components/ExternalLink'
import { TagPill } from '@/client/components/TagList'
import type { Paper } from '@/shared/papers/content'
import { paperTypeLabels } from '@/shared/papers/content'
import { getPrimaryPaperLink } from '@/shared/papers/papers'
import { PaperLinks } from './PaperLinks'

/** Lists a publication with all its research areas and available resources. */
export function PaperItem({ paper }: { paper: Paper }) {
  const primaryLink = getPrimaryPaperLink(paper)

  return (
    <article className="publication-row">
      <div className="publication-date">
        <span>{paper.year}</span>
        <small>{paper.venue ?? paperTypeLabels[paper.paperType]}</small>
      </div>
      <div className="publication-main">
        <h4>
          {primaryLink ? (
            <ExternalLink href={primaryLink}>{paper.title}</ExternalLink>
          ) : (
            paper.title
          )}
        </h4>
        {paper.authors.length > 0 && (
          <p className="authors">{paper.authors.join(', ')}</p>
        )}
        {(paper.summary || paper.abstract) && (
          <p>{paper.summary ?? paper.abstract}</p>
        )}
        <div className="publication-tags">
          <TagPill>{paperTypeLabels[paper.paperType]}</TagPill>
          {paper.researchAreas.map((tag) => (
            <TagPill key={tag}>{tag}</TagPill>
          ))}
        </div>
        <PaperLinks paper={paper} />
      </div>
    </article>
  )
}
