import './news.css'
import { useState } from 'react'
import { EmptyState } from '@/client/components/EmptyState'
import { PageHero } from '@/client/components/PageHero'
import { ArticleCard } from '@/client/news/ArticleCard'
import { FilterBar } from '@/client/news/FilterBar'
import { SearchInput } from '@/client/news/SearchInput'
import { SectionHeader } from '@/client/news/SectionHeader'
import type { NewsPostType } from '@/shared/news/content'
import {
  filterNewsPosts,
  getFeaturedNews,
  getNewsTypeOptions,
} from '@/shared/news/news'

/** Keeps featured posts visible while visitors filter the news archive. */
export function NewsPage() {
  return (
    <>
      <PageHero
        eyebrow="News"
        title="News"
        description="Read the latest articles, announcements, research updates, and stories from the lab."
      />
      <FeaturedNews />
      <NewsArchive />
    </>
  )
}

/** Gives the first featured post the lead position. */
function FeaturedNews() {
  return (
    <section className="section-band page-content">
      <SectionHeader
        eyebrow="Featured"
        title="Latest from the lab."
        description="Selected updates from the launch, research, and engineering programmes."
      />
      <div className="featured-news-layout">
        {getFeaturedNews().map((post, index) => (
          <ArticleCard featured={index === 0} key={post.slug} post={post} />
        ))}
      </div>
    </section>
  )
}

/** Shows posts matching both the search text and the selected content type. */
function NewsArchive() {
  const [type, setType] = useState<NewsPostType | 'all'>('all')
  const [query, setQuery] = useState('')
  const archivePosts = filterNewsPosts({ query, type })

  return (
    <section className="section-band muted-band page-content">
      <SectionHeader
        eyebrow="Archive"
        title="Browse all updates."
        description="Filter by content type or search across titles, excerpts, and tags."
      />
      <NewsFilters
        query={query}
        type={type}
        onQueryChange={setQuery}
        onTypeChange={setType}
      />
      {archivePosts.length > 0 ? (
        <div className="article-grid archive-grid">
          {archivePosts.map((post) => (
            <ArticleCard key={post.slug} post={post} />
          ))}
        </div>
      ) : (
        <EmptyState message="No news posts match the selected filters." />
      )}
    </section>
  )
}

/** Passes text and content type changes to the archive independently. */
function NewsFilters({
  query,
  type,
  onQueryChange,
  onTypeChange,
}: {
  query: string
  type: NewsPostType | 'all'
  onQueryChange: (query: string) => void
  onTypeChange: (type: NewsPostType | 'all') => void
}) {
  return (
    <div className="filter-panel archive-filters">
      <SearchInput
        id="news-search"
        label="Search news"
        value={query}
        onChange={onQueryChange}
        placeholder="Search news"
      />
      <FilterBar
        label="Content type"
        options={getNewsTypeOptions()}
        value={type}
        onChange={(next) => onTypeChange(next as NewsPostType | 'all')}
      />
    </div>
  )
}
