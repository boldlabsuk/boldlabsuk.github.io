import { SocialLinks } from '@/client/components/cards/SocialLinks'
import { navigation, siteMeta } from '@/shared/content/site'

/** Provide site navigation and contact links at the end of every page. */
export function SiteFooter({
  isBrandLinkEnabled = true,
}: {
  isBrandLinkEnabled?: boolean
}) {
  const linkedInHref = siteMeta.socialLinks.find(
    (link) => link.label === 'LinkedIn',
  )?.href
  const xHref = siteMeta.socialLinks.find((link) => link.label === 'X')?.href

  // The PhD contents use this landmark to recognise the end of the advert.
  return (
    <footer id="site-footer" className="site-footer">
      <div className="footer-inner">
        <FooterSummary isBrandLinkEnabled={isBrandLinkEnabled} />

        <nav className="footer-links" aria-label="Footer navigation">
          {navigation.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>

        <nav
          className="footer-links footer-social-links"
          aria-label="Professional links"
        >
          <SocialLinks
            compact
            links={{
              linkedin: linkedInHref,
              twitter: xHref,
            }}
            personName={siteMeta.name}
          />
        </nav>
      </div>
      <div className="footer-bottom">
        <span>
          © {siteMeta.copyrightYear} {siteMeta.name}.
        </span>
        <span className="footer-funding">
          {siteMeta.fundingAcknowledgement}
        </span>
        <span>Unified university AI research lab.</span>
      </div>
    </footer>
  )
}

/** Show the lab identity with a home link on interior pages. */
function FooterSummary({
  isBrandLinkEnabled,
}: {
  isBrandLinkEnabled: boolean
}) {
  // Keep the same logo when a visitor is already on the homepage.
  const brandLogo = (
    // biome-ignore lint/performance/noImgElement: The vector logo needs no raster optimisation.
    <img
      className="brand-logo"
      src="/bold_full_vector_logo_white_no_background.svg"
      alt=""
    />
  )
  return (
    <div className="footer-summary">
      {isBrandLinkEnabled ? (
        <a className="footer-brand" href="/">
          {brandLogo}
        </a>
      ) : (
        <span className="footer-brand">{brandLogo}</span>
      )}
      <p>{siteMeta.description}</p>
    </div>
  )
}
