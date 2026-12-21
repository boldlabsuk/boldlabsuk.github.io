import type { ReactNode } from 'react'

/** Preserves tag order and omits the container when there are no tags. */
export function TagList({ tags }: { tags: string[] }) {
  if (tags.length === 0) {
    return null
  }

  return (
    <div className="tag-list">
      {tags.map((tag) => (
        <TagPill key={tag}>{tag}</TagPill>
      ))}
    </div>
  )
}

/** Displays a single category or topic within a card or article. */
export function TagPill({ children }: { children: ReactNode }) {
  return <span className="tag-pill">{children}</span>
}
