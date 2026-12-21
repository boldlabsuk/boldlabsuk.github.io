/** Treats links with an explicit http:// or https:// prefix as external. */
export function isExternalUrl(href: string) {
  return href.startsWith('http://') || href.startsWith('https://')
}
