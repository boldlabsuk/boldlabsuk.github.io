import { SocialLinks } from '@/client/components/SocialLinks'
import { navigation, siteMeta } from '@/shared/site'
import { FooterBrand } from './SiteNavigation'

/** Provide site navigation and contact links at the end of every page. */
export function SiteFooter() {
  // The PhD contents use this landmark to recognise the end of the advert.
  return (
    <footer id="site-footer" className="site-footer">
      <div className="footer-inner">
        <div className="footer-summary">
          <FooterBrand>
            {/* biome-ignore lint/performance/noImgElement: The vector wordmark needs no raster optimisation. */}
            <img
              className="brand-logo"
              src="/bold_full_vector_logo_white_no_background.svg"
              alt=""
            />
          </FooterBrand>
          <p>{siteMeta.description}</p>
        </div>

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
            links={siteMeta.socialLinks}
            order={['twitter', 'linkedin', 'reddit']}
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
