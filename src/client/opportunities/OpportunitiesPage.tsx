import { ExternalLink } from '@/client/components/ExternalLink'
import type { ExpressionOfInterestFormConfig } from '@/shared/opportunities/expression-of-interest'
import {
  type ApplicationStatus,
  foundationsDeadline,
  getApplicationStatus,
  getVisibleOpportunityRoutes,
  phdAdvertPath,
  phdEntry,
} from '@/shared/opportunities/opportunities'
import { InterestForm } from './InterestForm'
import {
  applicationDeadline,
  phdFacts,
  phdSupervisors,
  previousApplicationNote,
  uelaApplicationDeadline,
  uelaUrl,
} from './PhdSummary'
import './phd-routes.css'

/** Present the formal call first and keep informal enquiries on this page. */
export function OpportunitiesPage({
  status = getApplicationStatus(),
  formConfig,
}: {
  status?: ApplicationStatus
  formConfig?: ExpressionOfInterestFormConfig | null
} = {}) {
  // Switch the heading and the informal PhD route at the same deadline.
  const { phdApplicationsOpen } = status
  const InterestHeading = phdApplicationsOpen ? 'h2' : 'h1'

  return (
    <>
      {phdApplicationsOpen && <OpportunitiesHero status={status} />}
      <section
        tabIndex={-1}
        id="express-interest"
        aria-labelledby="interest-title"
        className="home-section opportunities-intake"
      >
        <div className="home-section-inner expression-interest-section">
          <div>
            <InterestHeading id="interest-title">
              Express your interest in BOLD.
            </InterestHeading>
            <p>We may be in touch if a relevant opportunity arises.</p>
          </div>
          <InterestForm
            formConfig={formConfig}
            routes={getVisibleOpportunityRoutes(status)}
          />
        </div>
      </section>
    </>
  )
}

// The detailed advert belongs to this grant alone. Keep navigation in this tab.
const trainingGrant = (
  <section className="phd-route">
    <div>
      <h2>EPSRC/UKRI Training Grant</h2>
      <p className="phd-deadline">
        <strong>Application deadline</strong>
        {applicationDeadline}
      </p>
    </div>
    <div>
      {phdFacts}
      {previousApplicationNote}
      <a className="button button-primary" href={phdAdvertPath}>
        View programme and how to apply →
      </a>
    </div>
  </section>
)

/** Present the BOLD PhD and related funding routes above the informal form. */
function OpportunitiesHero({ status }: { status: ApplicationStatus }) {
  // Keep each deadline and application link with the funding it covers.
  return (
    <section
      className="home-section opportunities-hero"
      aria-labelledby="opportunities-title"
    >
      <div className="home-section-inner opportunities-index-intro">
        <h1 id="opportunities-title">Apply for a BOLD PhD</h1>
        <div className="phd-introduction">
          <p>
            <strong>Missed our 2 December deadline?</strong> You can still apply
            to study for a PhD with the BOLD Lab!
          </p>
          <p>
            Thank you to everyone who applied to our initial PhD call. We’re now
            reviewing applications. If you didn’t get a chance to apply, there
            are still several routes to join BOLD as a PhD student for{' '}
            {phdEntry} entry.
          </p>
        </div>
        <PhdRouteLinks status={status} />
        <ol className="phd-routes">
          {status.uelaApplicationsOpen && (
            <li id="ucl-studentships" tabIndex={-1}>
              <UclStudentships />
            </li>
          )}
          <li id="training-grant" tabIndex={-1}>
            {trainingGrant}
          </li>
          <li id="doctoral-training" tabIndex={-1}>
            <DoctoralTraining status={status} />
          </li>
        </ol>
        <section className="phd-supervisors" aria-labelledby="supervisors">
          <h2 id="supervisors">Supervisors</h2>
          <p>
            Successful candidates will join the first BOLD doctoral cohort in{' '}
            {phdEntry}.
          </p>
          {phdSupervisors}
        </section>
      </div>
    </section>
  )
}

/** Let applicants compare deadlines before reading the full project descriptions. */
function PhdRouteLinks({ status }: { status: ApplicationStatus }) {
  // The grant and AIMS share the last deadline.
  const lastDeadline = '27 January 2027 · noon UK time'

  // Use native links so a reader can bookmark a route or return with Back.
  return (
    <nav className="phd-route-links" aria-label="PhD application routes">
      {status.uelaApplicationsOpen && (
        <a href="#ucl-studentships">
          <strong>UCL × Iconic Interactive</strong>
          <span>8 January 2027 · noon UK time</span>
        </a>
      )}
      <a href="#training-grant">
        <strong>EPSRC/UKRI Training Grant</strong>
        <span>{lastDeadline}</span>
      </a>
      <a href="#doctoral-training">
        <strong>Centres for Doctoral Training</strong>
        <span>
          {status.foundationsApplicationsOpen && '6 and '}
          {lastDeadline}
        </span>
      </a>
    </nav>
  )
}

/** Pair each UELA application code with the supervisors named by UCL. */
function UclStudentships() {
  // Both projects share the funding terms and the reference deadline.
  return (
    <section className="phd-route">
      <div>
        <h2>Two fully funded UCL studentships with Iconic Interactive</h2>
        <p className="phd-deadline">
          <strong>Application deadline</strong>
          {uelaApplicationDeadline}
        </p>
      </div>
      <div>
        <p>
          Both are four-year studentships through the UCL EPSRC Doctoral
          Landscape Award (UELA) in collaboration with Iconic Interactive, a
          London company building AI characters for interactive entertainment.
          Home and international candidates can apply.
        </p>
        <p>
          Each studentship covers fees and includes an enhanced stipend with an
          extra £5,000 per year from Iconic Interactive. You’ll also receive a
          £7,000 Research Training Support Grant (RTSG) for research expenses,
          conference attendance, travel and professional development.
        </p>
        <UclProject
          title="Open-Ended World Modelling for Emergent Multi-Agent Behaviour"
          code="2531cc1056"
          supervisors="Laura Toni (BOLD/UCL EEE) and Jack Parker-Holder (BOLD/UCL CS)"
          href="https://www.ucl.ac.uk/engineering/4-year-fully-funded-studentship-open-ended-world-modelling-emergent-multi-agent-behaviour"
        />
        <UclProject
          title="Open-Ended Methods for Creativity and Interactive Narrative Generation"
          code="2531cc1044"
          supervisors="Tim Rocktäschel and Roberta Raileanu (BOLD/UCL CS)"
          href={uelaUrl}
        />
        <p>
          You can apply to up to three UELA projects, so you can apply to both.
          Your two references must be submitted by the deadline. Successful
          applicants can collaborate with academics and other members across
          BOLD.
        </p>
      </div>
    </section>
  )
}

/** Show the details students need to identify one project on UCL’s application. */
function UclProject({
  title,
  code,
  supervisors,
  href,
}: {
  title: string
  code: string
  supervisors: string
  href: string
}) {
  // Include the project code so the two links are distinct to screen readers.
  return (
    <div className="ucl-project">
      <h3>{title}</h3>
      <p>
        Project <strong>{code}</strong>. The named supervisors on the
        application are {supervisors}.{' '}
        <ExternalLink
          href={href}
          ariaLabel={`Find out more about project ${code}`}
        >
          Find out more
        </ExternalLink>
      </p>
    </div>
  )
}

/** Keep the two Oxford programmes separate so each has its own closing date. */
function DoctoralTraining({ status }: { status: ApplicationStatus }) {
  // AIMS shares the main grant deadline. Foundations closes earlier.
  return (
    <section className="phd-route">
      <h2>Centres for Doctoral Training at Oxford, Imperial and UCL</h2>
      <div>
        <p>
          BOLD principal investigators also supervise students through doctoral
          training programmes at our partner universities, including the
          following at Oxford.
        </p>
        <p>
          <ExternalLink href="https://aims.robots.ox.ac.uk/study">
            AIMS CDT, Oxford
          </ExternalLink>
          <br />
          Apply by {applicationDeadline}.
        </p>
        {status.foundationsApplicationsOpen && (
          <p>
            <ExternalLink href="https://www.ox.ac.uk/admissions/graduate/courses/fundamentals-of-ai">
              Foundations of Artificial Intelligence for Scientific Discovery
            </ExternalLink>
            <br />
            Apply by{' '}
            <time dateTime={foundationsDeadline}>
              Wednesday 6 January 2027, 12 noon UK time
            </time>
            .
          </p>
        )}
      </div>
    </section>
  )
}
