import type { NewsPost, NewsPostType } from './content.ts'
import { newsPosts, newsTypeLabels } from './content.ts'

export type NewsFilters = {
  query: string
  type: NewsPostType | 'all'
}

export const sortedNews = [...newsPosts].sort((a, b) =>
  b.date.localeCompare(a.date),
)

/** Returns up to the requested number of featured posts, newest first. */
export function getFeaturedNews(limit = 3) {
  return sortedNews.filter((post) => post.featured).slice(0, limit)
}

/**
 * Returns posts of the selected type in descending date order.
 * A nonblank query narrows the results by title, excerpt or tag, ignoring case.
 */
export function filterNewsPosts({ query, type }: NewsFilters) {
  return sortedNews.filter((post) => {
    const normalizedQuery = query.trim().toLowerCase()
    const matchesType = type === 'all' || post.type === type
    const matchesQuery =
      normalizedQuery.length === 0 ||
      [post.title, post.excerpt, ...post.tags]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery)

    return matchesType && matchesQuery
  })
}

/** Selects the newest other posts sharing at least one tag, up to the limit. */
export function getRelatedPosts(post: NewsPost, limit = 3) {
  return sortedNews
    .filter(
      (candidate) =>
        candidate.slug !== post.slug &&
        candidate.tags.some((tag) => post.tags.includes(tag)),
    )
    .slice(0, limit)
}

/** Finds an exact slug match or returns undefined for an unknown post. */
export function getNewsPost(slug: string) {
  return newsPosts.find((post) => post.slug === slug)
}

/** Links directly to an external source only for posts without local detail. */
export function getNewsHref(post: NewsPost) {
  if (post.externalUrl && !post.content && !post.socialEmbedUrl) {
    return post.externalUrl
  }

  return `/news/${post.slug}`
}

/** Puts the unrestricted option before the labelled content types. */
export function getNewsTypeOptions() {
  return [
    { label: 'All', value: 'all' },
    ...Object.entries(newsTypeLabels).map(([value, label]) => ({
      label,
      value,
    })),
  ]
}

/**
 * Formats a YYYY-MM-DD publication date for a British English byline.
 * @throws RangeError if the date cannot be parsed.
 */
export function formatDate(date: string) {
  // Local midnight keeps the byline on the same day west of UTC.
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${date}T00:00:00`))
}
