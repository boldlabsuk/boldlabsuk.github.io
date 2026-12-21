import './news.css'
import { ExternalLink } from '@/client/components/ExternalLink'
import { NotFoundPage } from '@/client/components/NotFoundPage'
import { PageHero } from '@/client/components/PageHero'
import { TagList, TagPill } from '@/client/components/TagList'
import { ArticleCard } from '@/client/news/ArticleCard'
import { SectionHeader } from '@/client/news/SectionHeader'
import { type NewsPost, newsTypeLabels } from '@/shared/news/content'
import { formatDate, getNewsPost, getRelatedPosts } from '@/shared/news/news'

/** Displays a post by slug or the missing page for an unknown slug. */
export function NewsPostPage({ slug }: { slug: string }) {
  const post = getNewsPost(slug)

  if (!post) {
    return <NotFoundPage />
  }

  return (
    <>
      <PageHero
        eyebrow={newsTypeLabels[post.type]}
        title={post.title}
        description={post.excerpt}
      />
      <NewsArticle post={post} />
      <RelatedNews post={post} />
    </>
  )
}

/** Presents the article alongside links to any original external sources. */
function NewsArticle({ post }: { post: NewsPost }) {
  return (
    <article className="section-band article-detail">
      <NewsArticleHeader post={post} />
      {post.socialEmbedUrl && (
        <div className="social-embed">
          <span>Social post</span>
          <p>
            This announcement is available as an external public social post.
          </p>
          <ExternalLink href={post.socialEmbedUrl}>
            Open social post
          </ExternalLink>
        </div>
      )}
      <NewsArticleBody post={post} />
      {post.externalUrl && (
        <a
          className="button button-primary"
          href={post.externalUrl}
          rel="noreferrer"
          target="_blank"
        >
          Read external article
        </a>
      )}
    </article>
  )
}

/** Shows publication details and includes a byline when authors are listed. */
function NewsArticleHeader({ post }: { post: NewsPost }) {
  const authors = post.authors ?? []

  return (
    <header className="article-detail-header">
      <div className="article-meta-line">
        <TagPill>{newsTypeLabels[post.type]}</TagPill>
        <time dateTime={post.date}>{formatDate(post.date)}</time>
        {authors.length > 0 && <span>{authors.join(', ')}</span>}
      </div>
      <TagList tags={post.tags} />
    </header>
  )
}

/** Splits the article at blank lines or uses the excerpt for a short update. */
function NewsArticleBody({ post }: { post: NewsPost }) {
  const paragraphs = post.content ? post.content.split('\n\n') : [post.excerpt]

  return (
    <div className="article-body">
      {paragraphs.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </div>
  )
}

/** Shows a related section only when another post shares a tag. */
function RelatedNews({ post }: { post: NewsPost }) {
  const relatedPosts = getRelatedPosts(post)

  if (relatedPosts.length === 0) {
    return null
  }

  return (
    <section className="section-band muted-band">
      <SectionHeader
        eyebrow="Related"
        title="More from the lab."
        description="Related posts selected by shared tags."
      />
      <div className="article-grid">
        {relatedPosts.map((relatedPost) => (
          <ArticleCard key={relatedPost.slug} post={relatedPost} compact />
        ))}
      </div>
    </section>
  )
}
