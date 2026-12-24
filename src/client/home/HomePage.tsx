import { type CSSProperties, Fragment } from 'react'
import { SiteLogo } from '@/client/components/SiteLogo'
import { SupervisorLink } from '@/client/components/SupervisorLink'
import { homepageContent } from '@/shared/site'
import { ChapterNavigation } from './ChapterNavigation'

type ResearchPillarTone = {
  className: string
  style: CSSProperties & Record<'--pillar-dark' | '--pillar-light', string>
}

const researchPillarTones: readonly ResearchPillarTone[] = [
  {
    className: 'pillar-tone-dark-aqua',
    style: { '--pillar-dark': '#538FA1', '--pillar-light': '#E3E3E1' },
  },
  {
    className: 'pillar-tone-blue-periwinkle',
    style: { '--pillar-dark': '#6D89AC', '--pillar-light': '#E3E3E1' },
  },
  {
    className: 'pillar-tone-dark-violet',
    style: { '--pillar-dark': '#8781A9', '--pillar-light': '#E3E3E1' },
  },
]

// A chapter supplies both the menu destination and the corresponding article.
const chapters = [
  { id: 'vision', icon: 'eye', title: 'The Vision', Content: VisionSection },
  {
    id: 'pillars',
    icon: 'parthenon',
    title: 'Three Initial Research Pillars',
    Content: ResearchPillarsSection,
  },
  {
    id: 'team',
    icon: 'people',
    title: 'The Team & Track Record',
    introduction: homepageContent.team.introduction,
    Content: TeamSection,
  },
  {
    id: 'operating',
    icon: 'network',
    title: 'How BOLD Works, and Why the UK',
    introduction: homepageContent.operatingModel.introduction,
    Content: OperatingModelSection,
  },
  {
    id: 'glance',
    icon: 'grid',
    title: 'At a Glance',
    Content: AtAGlanceSection,
  },
]

/** Presents the lab's scientific vision, team and operating model in order. */
export function HomePage() {
  // Follow the reading order from the introduction to the closing mission.
  return (
    <div className="homepage">
      <HomeHero />
      <ChapterNavigation>
        {chapters.map(({ id, title }) => (
          <a id={`contents-${id}`} href={`#${id}`} key={id}>
            {title}
          </a>
        ))}
      </ChapterNavigation>
      {chapters.map((chapter) => (
        <HomeChapter key={chapter.id} {...chapter} />
      ))}
      <section className="home-closing" aria-label="BOLD mission statement">
        <p>{homepageContent.closingStatement}</p>
      </section>
    </div>
  )
}

/**
 * Keeps each heading, introduction and article together at one destination.
 *
 * @param chapter The approved title, content and optional introductory text.
 * @returns A labelled section with a stable bookmark for its heading.
 */
function HomeChapter({
  id,
  icon,
  title,
  introduction,
  Content,
}: (typeof chapters)[number]) {
  // Existing links to headings and new links to sections lead to the same text.
  const titleId = `${id}-title`
  const heading = <h2 id={titleId}>{title}</h2>

  return (
    <section
      id={id}
      className={`home-chapter ${id}-section`}
      aria-labelledby={titleId}
    >
      <div className="chapter-body">
        <svg
          className="chapter-marker"
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <use href={`/research-pillar.svg#chapter-${icon}`} />
        </svg>
        {introduction ? (
          <div className="section-introduction">
            {heading}
            <p>{introduction}</p>
          </div>
        ) : (
          heading
        )}
        <Content />
      </div>
    </section>
  )
}

/** Pairs the opening message with the decorative butterfly image. */
function HomeHero() {
  // Both columns share a single row of lab highlights below them.
  return (
    <section className="home-hero" aria-labelledby="home-hero-title">
      <HomeHeroBrand />
      <div className="home-hero-main">
        <HomeHeroCopy />
        <div className="home-hero-visual">
          {/* biome-ignore lint/performance/noImgElement: Preload the original transparent hero image at its published URL. */}
          <img
            className="home-hero-image"
            src="/butterfly_swam.png"
            width="1086"
            height="1448"
            loading="eager"
            decoding="sync"
            fetchPriority="high"
            alt=""
          />
        </div>
      </div>
      <dl className="hero-metrics" aria-label="Lab highlights">
        {homepageContent.proofMetrics.map((metric) => (
          <div key={metric.label}>
            <dt>{metric.value}</dt>
            <dd>
              <strong>{metric.label}</strong>
              <span>{metric.detail}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** Spells out the lab name below the BOLD logo. */
function HomeHeroBrand() {
  // The first letter of each phrase spells the acronym in navy.
  return (
    <div className="home-hero-brand">
      <SiteLogo className="home-hero-logo" />
      <p className="home-hero-subtitle">
        {homepageContent.hero.eyebrow.map((phrase) => (
          <span key={phrase}>
            <span className="home-hero-subtitle-initial">{phrase[0]}</span>
            {phrase.slice(1)}
          </span>
        ))}
      </p>
    </div>
  )
}

/** Introduces the mission, giving the first action visual priority. */
function HomeHeroCopy() {
  // The first action is the main invitation for new visitors.
  return (
    <div className="home-hero-copy">
      <h1 id="home-hero-title">{homepageContent.hero.headline}</h1>
      <p className="hero-lede">{homepageContent.hero.lede}</p>
      <nav className="hero-actions" aria-label="Primary actions">
        {homepageContent.hero.actions.map((action, index) => (
          <a
            className={`button ${index === 0 ? 'button-primary' : 'button-secondary'}`}
            href={action.href}
            key={action.label}
          >
            {action.label}
          </a>
        ))}
      </nav>
    </div>
  )
}

/** Presents the case for the research programme before its three pillars. */
function VisionSection() {
  // Preserve the editorial paragraph breaks as written.
  return (
    <div className="section-prose vision-copy">
      {homepageContent.vision.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </div>
  )
}

/** Links each pillar lead to the directory filtered by that supervisor. */
function ResearchPillarsSection() {
  // Each drawing and its supervisor stay with the same research direction.
  return (
    // biome-ignore lint/a11y/noRedundantRoles: Safari drops list semantics when list-style is none.
    <ol className="editorial-list pillar-list" role="list">
      {homepageContent.researchPillars.map((pillar, index) => (
        <li className="editorial-list-item pillar-item" key={pillar.name}>
          <article>
            <svg
              className={`pillar-item-icon ${researchPillarTones[index].className}`}
              style={researchPillarTones[index].style}
              width="506"
              height="1104"
              viewBox="0 0 506 1104"
              aria-hidden="true"
              focusable="false"
            >
              <use href="/research-pillar.svg#research-pillar" />
            </svg>
            <div className="pillar-item-heading">
              <h3>{pillar.name}</h3>
              <p className="item-kicker">
                <SupervisorLink name={pillar.lead}>
                  Lead: {pillar.lead}
                </SupervisorLink>
              </p>
            </div>
            <p className="pillar-item-description">{pillar.description}</p>
          </article>
        </li>
      ))}
    </ol>
  )
}

/** Presents the founding faculty in editorial order with their track record. */
function TeamSection() {
  // Keep the shared introduction above all six faculty entries.
  return (
    <>
      <ol className="editorial-list faculty-list">
        {homepageContent.team.faculty.map(({ members, description }) => (
          <li className="faculty-item" key={members[0].slug}>
            <div className="portraits">
              {members.map(({ slug }) => (
                // biome-ignore lint/performance/noImgElement: The approved thumbnails are already optimised for high-density displays.
                <img
                  key={slug}
                  src={`/faculty/${slug}.webp`}
                  width="64"
                  height="64"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              ))}
            </div>
            <h3>
              {members.map(({ slug, name, affiliation }, index) => (
                <Fragment key={slug}>
                  {index > 0 && ' / '}
                  <SupervisorLink name={name} profile={slug} />{' '}
                  <span>({affiliation})</span>
                </Fragment>
              ))}
            </h3>
            <p>{description}</p>
          </li>
        ))}
      </ol>
      <p className="team-track-record">{homepageContent.team.trackRecord}</p>
    </>
  )
}

/** Describes the research phases followed by the case for a UK base. */
function OperatingModelSection() {
  // Number only the phases, then explain the choice of the UK.
  return (
    <>
      <ol className="editorial-list phase-list">
        {homepageContent.operatingModel.phases.map((phase, index) => (
          <li className="editorial-list-item phase-item" key={phase.name}>
            <span className="item-index" aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            <h3>{phase.name}</h3>
            <p>
              {phase.allocation}
              <strong>{phase.budget}</strong>
              {phase.detail}
            </p>
          </li>
        ))}
      </ol>
      <div className="section-prose uk-case-copy">
        {homepageContent.operatingModel.ukCase.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </>
  )
}

/** Pairs each lab fact with its label in the closing summary. */
function AtAGlanceSection() {
  // Keep each label next to its answer on smaller screens.
  return (
    <dl className="glance-list">
      {homepageContent.atAGlance.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
