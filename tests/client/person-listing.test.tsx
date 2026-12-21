/** @jsxRuntime automatic */
import assert from 'node:assert/strict'
import test from 'node:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { SocialLinks } from '../../src/client/components/SocialLinks'
import {
  getPersonPrimaryLinkName,
  getPersonSocialLinkItems,
} from '../../src/client/components/socialLinkItems.ts'
import { PersonListing } from '../../src/client/people/PersonListing'
import type { PersonListing as PersonListingViewModel } from '../../src/shared/people/directory'

test('Person Listing compact links expose destination and Person names', () => {
  // A legacy email value must never become a public compact link.
  const destinations = {
    website: 'https://example.ac.uk/accessible-links',
    googleScholar: 'https://scholar.google.com/accessible-links',
    email: 'mailto:accessible.links@example.ac.uk',
  }
  const links = getPersonSocialLinkItems({
    personName: 'Accessible Links',
    links: destinations,
  })

  assert.deepEqual(
    links.map((link) => link.accessibleName),
    ['Website for Accessible Links', 'Google Scholar for Accessible Links'],
  )
})

test('Person Listing Primary Person Link names distinguish linked and plain listings', () => {
  assert.equal(
    getPersonPrimaryLinkName({
      personName: 'Linked Person',
      primaryPersonLink: 'https://example.ac.uk/linked-person',
    }),
    'Visit Linked Person primary profile',
  )

  assert.equal(
    getPersonPrimaryLinkName({
      personName: 'Plain Person',
      primaryPersonLink: null,
    }),
    null,
  )
})

const noLinkListing: PersonListingViewModel = {
  slug: 'no-link-listing',
  name: 'No Link Listing',
  image: '/profile-assets/no-link.webp',
  role: 'Researcher',
  peopleSection: 'Postdoc',
  primaryPersonLink: null,
}

const linkedListing = {
  slug: 'linked-listing',
  name: 'Linked Listing',
  role: 'Researcher',
  peopleSection: 'Postdoc',
  primaryPersonLink: 'https://example.ac.uk/primary-linked-listing',
  image: '/profile-assets/linked-listing.webp',
  links: {
    website: 'https://example.ac.uk/linked-listing',
    email: 'mailto:linked.listing@example.ac.uk',
  },
} as const

const piListing: PersonListingViewModel = {
  slug: 'pi-listing',
  name: 'PI Listing',
  image: '/profile-assets/pi.webp',
  role: 'BOLD PI',
  piRole: 'Training Environment',
  affiliation: 'Oxford',
  peopleSection: 'Principal Investigator',
  primaryPersonLink: null,
}

const phdListing: PersonListingViewModel = {
  slug: 'phd-listing',
  name: 'PhD Listing',
  role: 'PhD student',
  affiliation: 'Oxford',
  image: '/profile-assets/phd-listing.webp',
  peopleSection: 'PhD Student',
  primaryPersonLink: null,
  phdStartYear: 2026,
}

const compositeAffiliationListing: PersonListingViewModel = {
  slug: 'composite-affiliation-listing',
  name: 'Composite Affiliation Listing',
  image: '/profile-assets/composite.webp',
  role: 'Researcher',
  affiliation: 'Google DeepMind; UCL',
  peopleSection: 'Postdoc',
  primaryPersonLink: null,
}

test('Person Listing reserves a compact social slot without empty links', () => {
  const noLinkCard = renderToStaticMarkup(
    <PersonListing listing={noLinkListing} />,
  )
  assert.match(noLinkCard, /class="person-listing-social-slot"/)
  assert.doesNotMatch(noLinkCard, /<a\b/)
  assert.doesNotMatch(noLinkCard, /data-social-link-key=/)
  assert.doesNotMatch(noLinkCard, /person-pi-role/)
  assert.doesNotMatch(noLinkCard, /person-phd-start-year/)
})

test('Person Listing prioritises the portrait and labels only public compact links', () => {
  const linkedCard = renderToStaticMarkup(
    <PersonListing listing={linkedListing} imagePriority="high" />,
  )
  assert.match(linkedCard, /class="person-listing-social-slot"/)
  assert.match(linkedCard, /class="social-links social-links-compact"/)
  assert.match(
    linkedCard,
    /<img class="avatar avatar-standard" src="\/profile-assets\/linked-listing\.webp" alt="Linked Listing" width="150" height="150" loading="eager" decoding="sync" fetchPriority="high"\/>/,
  )
  assert.doesNotMatch(linkedCard, /primary-linked-listing/)
  assert.match(linkedCard, /aria-label="Website for Linked Listing"/)
  assert.doesNotMatch(linkedCard, /aria-label="Email for Linked Listing"/)
  assert.match(linkedCard, /data-social-link-key="website"/)
  assert.doesNotMatch(linkedCard, /data-social-link-key="email"/)
  assert.match(linkedCard, /href="https:\/\/example\.ac\.uk\/linked-listing"/)
  assert.doesNotMatch(
    linkedCard,
    /href="mailto:linked\.listing@example\.ac\.uk"/,
  )
})

test('Person Listing presents the PI role or PhD start year above the affiliation', () => {
  const piCard = renderToStaticMarkup(<PersonListing listing={piListing} />)
  assert.match(
    piCard,
    /<p class="person-pi-role">Training Environment<\/p><p class="person-affiliation">Oxford<\/p>/,
  )
  assert.doesNotMatch(piCard, /person-affiliation-oxford/)

  const phdCard = renderToStaticMarkup(<PersonListing listing={phdListing} />)
  assert.match(
    phdCard,
    /<img class="avatar avatar-standard"[^>]+alt="PhD Listing"[^>]*\/><p class="person-phd-start-year">2026<\/p><p class="person-affiliation">Oxford<\/p>/,
  )
})

test('Person Listing preserves a composite affiliation', () => {
  const compositeAffiliationCard = renderToStaticMarkup(
    <PersonListing listing={compositeAffiliationListing} />,
  )
  assert.match(
    compositeAffiliationCard,
    /<p class="person-affiliation">Google DeepMind; UCL<\/p>/,
  )
})

test('Social links render text labels by default', () => {
  const fullLinks = renderToStaticMarkup(
    <SocialLinks
      personName="Labelled Person"
      links={{
        website: 'https://example.ac.uk/labelled-person',
        googleScholar: 'https://scholar.google.com/labelled-person',
        instagram: 'https://www.instagram.com/labelled_person',
      }}
    />,
  )
  assert.match(fullLinks, />Website</)
  assert.match(fullLinks, />Google Scholar</)
  assert.match(fullLinks, />Instagram</)
})

// Include a legacy email value alongside every supported public destination.
const destinations = {
  website: 'https://example.ac.uk/icon-person',
  googleScholar: 'https://scholar.google.com/icon-person',
  linkedin: 'https://linkedin.com/in/icon-person',
  github: 'https://github.com/icon-person',
  twitter: 'https://x.com/iconperson',
  bluesky: 'https://bsky.app/profile/icon-person.bsky.social',
  instagram: 'https://www.instagram.com/icon_person',
  email: 'mailto:icon.person@example.ac.uk',
}
const compactLinks = renderToStaticMarkup(
  <SocialLinks compact personName="Icon Person" links={destinations} />,
)

test('Compact social links retain accessible names and destination order', () => {
  assert.doesNotMatch(compactLinks, />Site</)
  assert.doesNotMatch(compactLinks, />Google Scholar</)
  assert.match(compactLinks, /aria-label="Website for Icon Person"/)
  assert.match(compactLinks, /aria-label="Google Scholar for Icon Person"/)
  assert.match(compactLinks, /aria-label="LinkedIn for Icon Person"/)
  assert.match(compactLinks, /aria-label="GitHub for Icon Person"/)
  assert.match(compactLinks, /aria-label="X for Icon Person"/)
  assert.match(compactLinks, /aria-label="Bluesky for Icon Person"/)
  assert.match(compactLinks, /aria-label="Instagram for Icon Person"/)
  assert.doesNotMatch(compactLinks, /aria-label="Email for Icon Person"/)
  assert.match(compactLinks, /title="Website"/)
  assert.match(compactLinks, /title="Google Scholar"/)
  assert.match(compactLinks, /data-social-link-key="website"/)
  assert.match(compactLinks, /data-social-link-key="googleScholar"/)
  assert.match(compactLinks, /data-social-link-key="linkedin"/)
  assert.match(compactLinks, /data-social-link-key="github"/)
  assert.match(compactLinks, /data-social-link-key="twitter"/)
  assert.match(compactLinks, /data-social-link-key="bluesky"/)
  assert.doesNotMatch(compactLinks, /data-social-link-key="email"/)
  assert.deepEqual(
    [...compactLinks.matchAll(/data-social-link-key="([^"]+)"/g)].map(
      ([, key]) => key,
    ),
    [
      'website',
      'googleScholar',
      'twitter',
      'linkedin',
      'github',
      'bluesky',
      'instagram',
    ],
  )
})

test('Compact social links render an icon for each public destination', () => {
  // Compact links use the platform glyphs while retaining the labelled links.
  for (const key of [
    'googleScholar',
    'github',
    'linkedin',
    'twitter',
    'bluesky',
    'website',
  ]) {
    assert.ok(
      compactLinks.includes(
        `social-link-icon social-link-icon-fontawesome social-link-icon-${key}`,
      ),
      key,
    )
  }
  for (const glyph of [
    'house-chimney',
    'google-scholar',
    'x-twitter',
    'square-linkedin',
    'github',
    'bluesky',
    'instagram',
  ]) {
    assert.ok(compactLinks.includes(`data-icon="${glyph}"`), glyph)
  }
  assert.match(
    compactLinks,
    /href="https:\/\/www\.instagram\.com\/icon_person"/,
  )
  assert.match(compactLinks, /href="https:\/\/example\.ac\.uk\/icon-person"/)
  assert.match(
    compactLinks,
    /href="https:\/\/scholar\.google\.com\/icon-person"/,
  )
  assert.doesNotMatch(
    compactLinks,
    /href="mailto:icon\.person@example\.ac\.uk"/,
  )
  assert.match(compactLinks, /<svg/)
})
