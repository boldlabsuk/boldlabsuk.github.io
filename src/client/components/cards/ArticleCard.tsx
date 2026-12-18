import { TagList, TagPill } from '@/client/components/primitives/TagList'
import type { NewsPost } from '@/shared/content'
import { newsTypeLabels } from '@/shared/content'
import { getNewsHref } from '@/shared/domain/news'
import { formatDate } from '@/shared/lib/format'
import { isExternalUrl } from '@/shared/lib/url'

export function ArticleCard({
  post,
  featured = false,
  compact = false,
}: {
  post: NewsPost
  featured?: boolean
  compact?: boolean
}) {
  const href = getNewsHref(post)
  const isExternal = isExternalUrl(href)
  const authors = post.authors ?? []

  return (
    <article
      className={[
        'article-card',
        featured ? 'article-card-featured' : '',
        compact ? 'article-card-compact' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="card-visual" aria-hidden="true">
        <span>{newsTypeLabels[post.type]}</span>
      </div>
      <div className="card-body">
        <div className="article-card-meta">
          <TagPill>{newsTypeLabels[post.type]}</TagPill>
          <time dateTime={post.date}>{formatDate(post.date)}</time>
        </div>
        <h3>
          <a
            href={href}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noreferrer' : undefined}
          >
            {post.title}
          </a>
        </h3>
        <p>{post.excerpt}</p>
        {authors.length > 0 && (
          <p className="byline">By {authors.join(', ')}</p>
        )}
        <TagList tags={post.tags.slice(0, compact ? 2 : 3)} />
      </div>
    </article>
  )
}
