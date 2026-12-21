import type { ReactNode } from 'react'
import { isExternalUrl } from '@/shared/url'

/** Opens HTTP(S) links in a new tab and withholds the referring URL. */
export function ExternalLink({
  href,
  children,
  ariaLabel,
  title,
}: {
  href: string
  children: ReactNode
  ariaLabel?: string
  title?: string
}) {
  return (
    <a
      aria-label={ariaLabel}
      href={href}
      rel="noreferrer"
      target={isExternalUrl(href) ? '_blank' : undefined}
      title={title}
    >
      {children}
    </a>
  )
}
