import { ExternalLink } from '@/client/components/ExternalLink'
import type { Paper } from '@/shared/papers/content'

/** Shows available publication resources in a consistent order. */
export function PaperLinks({ paper }: { paper: Paper }) {
  const linkEntries: [string, string | undefined][] = [
    ['Paper', paper.links.paper],
    ['PDF', paper.links.pdf],
    ['Code', paper.links.code],
    ['Project', paper.links.project],
    ['BibTeX', paper.links.bibtex],
  ]

  // An entry starting with @ contains the BibTeX citation itself.
  return (
    <div className="inline-links">
      {linkEntries
        .filter((entry): entry is [string, string] => Boolean(entry[1]))
        .map(([label, href]) =>
          href.startsWith('@') ? (
            <span className="bibtex-chip" key={label}>
              BibTeX available
            </span>
          ) : (
            <ExternalLink href={href} key={label}>
              {label}
            </ExternalLink>
          ),
        )}
    </div>
  )
}
