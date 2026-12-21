import type { CSSProperties } from 'react'
import { homepageContent } from '@/shared/site'
import { HeroLogo } from './HeroLogo'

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

/** Presents the lab's scientific vision, team and operating model in order. */
export function HomePage() {
  return (
    <>
      <HomeHero />
      <VisionSection />
      <ResearchPillarsSection />
      <TeamSection />
      <OperatingModelSection />
      <AtAGlanceSection />
      <section className="home-closing" aria-label="BOLD mission statement">
        <p>{homepageContent.closingStatement}</p>
      </section>
    </>
  )
}

/** Pairs the opening message with the decorative butterfly image. */
function HomeHero() {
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
    </section>
  )
}

/** Spells out the lab name below the BOLD logo. */
function HomeHeroBrand() {
  return (
    <div className="home-hero-brand">
      <HeroLogo />
      <p className="home-hero-subtitle">
        <HomeHeroSubtitle text={homepageContent.hero.eyebrow} />
      </p>
    </div>
  )
}

/** Introduces the mission, giving the first action visual priority. */
function HomeHeroCopy() {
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
    </div>
  )
}

/** Presents the case for the research programme before its three pillars. */
function VisionSection() {
  return (
    <section
      className="home-section vision-section"
      aria-labelledby="vision-title"
    >
      <div className="home-section-inner stacked-section-layout">
        <h2 className="home-section-title" id="vision-title">
          The Vision
        </h2>
        <div className="section-prose vision-copy">
          {homepageContent.vision.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </div>
    </section>
  )
}

/** Links each pillar lead to the directory filtered by that supervisor. */
function ResearchPillarsSection() {
  return (
    <section
      className="home-section pillars-section"
      aria-labelledby="pillars-title"
    >
      <div className="home-section-inner stacked-section-layout">
        <h2 className="home-section-title" id="pillars-title">
          Three Initial Research Pillars
        </h2>
        {/* biome-ignore lint/a11y/noRedundantRoles: Safari drops list semantics when list-style is none. */}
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
                    <a
                      className="pillar-lead-link"
                      href={`/people?supervisor=${encodeURIComponent(pillar.lead)}`}
                    >
                      Lead: {pillar.lead}
                    </a>
                  </p>
                </div>
                <p className="pillar-item-description">{pillar.description}</p>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/** Presents the founding faculty in editorial order with their track record. */
function TeamSection() {
  return (
    <section className="home-section team-section" aria-labelledby="team-title">
      <div className="home-section-inner">
        <div className="split-section-layout section-introduction">
          <h2 className="home-section-title" id="team-title">
            The Team &amp; Track Record
          </h2>
          <p>{homepageContent.team.introduction}</p>
        </div>
        <ol className="editorial-list faculty-list">
          {homepageContent.team.faculty.map((member, index) => (
            <li
              className="editorial-list-item faculty-item"
              key={member.identity}
            >
              <span className="item-index" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3>{member.identity}</h3>
              <p>{member.description}</p>
            </li>
          ))}
        </ol>
        <p className="team-track-record">{homepageContent.team.trackRecord}</p>
      </div>
    </section>
  )
}

/** Describes the research phases followed by the case for a UK base. */
function OperatingModelSection() {
  return (
    <section
      className="home-section operating-section"
      aria-labelledby="operating-title"
    >
      <div className="home-section-inner">
        <div className="split-section-layout section-introduction">
          <h2 className="home-section-title" id="operating-title">
            How BOLD Works, and Why the UK
          </h2>
          <p>{homepageContent.operatingModel.introduction}</p>
        </div>
        <ol className="editorial-list phase-list">
          {homepageContent.operatingModel.phases.map((phase, index) => (
            <li className="editorial-list-item phase-item" key={phase.name}>
              <span className="item-index" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3>{phase.name}</h3>
              <p>{phase.description}</p>
            </li>
          ))}
        </ol>
        <div className="section-prose uk-case-copy">
          {homepageContent.operatingModel.ukCase.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </div>
    </section>
  )
}

/** Pairs each lab fact with its label in the closing summary. */
function AtAGlanceSection() {
  return (
    <section
      className="home-section glance-section"
      aria-labelledby="glance-title"
    >
      <div className="home-section-inner">
        <h2 className="home-section-title" id="glance-title">
          At a Glance
        </h2>
        <dl className="glance-list">
          {homepageContent.atAGlance.map((item) => (
            <div key={item.label}>
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

/** Highlights the capital initials that spell BOLD in the full lab name. */
function HomeHeroSubtitle({ text }: { text: string }) {
  // Source offsets distinguish repeated words without changing their text.
  const words = Array.from(text.matchAll(/\S+/g), (match) => ({
    text: match[0],
    offset: match.index,
  }))

  return (
    <>
      {words.map((word, position) => (
        <span key={`${word.offset}-${word.text}`}>
          {word.text[0] === word.text[0]?.toUpperCase() ? (
            <span className="home-hero-subtitle-initial">{word.text[0]}</span>
          ) : (
            word.text[0]
          )}
          {word.text.slice(1)}
          {position < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </>
  )
}
