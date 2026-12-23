import type { ReactNode } from 'react'
import { ExternalLink } from '@/client/components/ExternalLink'
import { SupervisorLink } from '@/client/components/SupervisorLink'
import type { ExpressionOfInterestFormConfig } from '@/shared/opportunities/expression-of-interest'
import {
  type ApplicationStatus,
  foundationsDeadline,
  getApplicationStatus,
  getVisibleOpportunityRoutes,
  phdAdvertPath,
  phdDeadline,
  phdEntry,
  uelaDeadline,
} from '@/shared/opportunities/opportunities'
import { InterestForm } from './InterestForm'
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

// Keep the closing time together when a deadline wraps on a narrow screen.
const closingTime = <span>12 noon UK time</span>
const applicationDeadline = (
  <time dateTime={phdDeadline}>Wednesday 27 January 2027, {closingTime}</time>
)

// The December call covered the training grant. Other routes need separate applications.
const previousApplicationNote = (
  <p>
    Already applied by our{' '}
    <ExternalLink href="https://x.com/j_foerst/status/2120924950009659408">
      2 December deadline
    </ExternalLink>
    ? You don’t need to apply again for this grant.
  </p>
)

const uelaUrl =
  'https://www.ucl.ac.uk/study/doctoral-school/funding/epsrc-doctoral-funding/epsrc-prospective-doctoral-students/ucl-epsrc-doctoral-landscape-award-uela-studentships'

const phdQuestionsUrl =
  'https://www.reddit.com/r/BOLDLab/comments/1ymbpet/bold_phd_ask_us_anything/'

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
      {previousApplicationNote}
      <a className="button button-primary" href={phdAdvertPath}>
        View the PhD advert and how to apply →
      </a>
    </div>
  </section>
)

/** Present the BOLD PhD and related funding routes above the informal form. */
function OpportunitiesHero({ status }: { status: ApplicationStatus }) {
  // Keep each deadline and application link with the funding it covers.
  return (
    <section
      className="opportunities-hero opportunities-index-intro phd-overview"
      aria-labelledby="opportunities-title"
    >
      <h1 id="opportunities-title">PhD opportunities at BOLD</h1>
      <div className="phd-introduction">
        <p>
          <strong>Missed our 2 December deadline?</strong> You can still apply
          to study for a PhD with the BOLD Lab!
        </p>
        <p>
          Thank you to everyone who applied to our initial PhD call. We’re now
          reviewing applications.
        </p>
        <p>
          For <strong>{phdEntry} entry</strong>, you can still apply through{' '}
          {status.uelaApplicationsOpen && (
            <>
              <a href="#ucl-studentships">UCL studentships</a>,{' '}
            </>
          )}
          the <a href="#training-grant">EPSRC/UKRI Training Grant</a> or a{' '}
          <a href="#doctoral-training">Centre for Doctoral Training</a>.
        </p>
        <p>
          Questions about the BOLD PhD process?{' '}
          <ExternalLink href={phdQuestionsUrl}>Ask us on Reddit</ExternalLink>.
        </p>
      </div>
      <ol className="phd-routes" aria-label="PhD application routes">
        {status.uelaApplicationsOpen && (
          <li id="ucl-studentships" tabIndex={-1}>
            <UclStudentships />
          </li>
        )}
        <li className="phd-grant" id="training-grant" tabIndex={-1}>
          {trainingGrant}
        </li>
        <li className="phd-training" id="doctoral-training" tabIndex={-1}>
          <DoctoralTraining status={status} />
        </li>
      </ol>
      {phdSupervisors}
    </section>
  )
}

// The deadline covers both the application and the two references.
const uclApplicationDetails = (
  <div>
    <h2>Two fully funded UCL studentships with Iconic Interactive</h2>
    <p className="phd-deadline">
      <strong>Application deadline</strong>
      <time dateTime={uelaDeadline}>Friday 8 January 2027, {closingTime}</time>
      <span>Your two references must also be submitted by the deadline.</span>
    </p>
    <p className="phd-eligibility">
      <strong>Who can apply</strong>
      Home and international candidates can apply. You can choose up to three
      UELA projects, including both of these studentships.
    </p>
  </div>
)

/** Pair each UELA application code with the supervisors named by UCL. */
function UclStudentships() {
  // Both projects share the funding terms and the reference deadline.
  return (
    <section className="phd-route">
      {uclApplicationDetails}
      <div>
        <p>
          Both are four-year studentships through the UCL EPSRC Doctoral
          Landscape Award (UELA) in collaboration with Iconic Interactive, a
          London company building AI characters for interactive entertainment.
        </p>
        <p>
          Each studentship covers fees and includes an enhanced stipend with an
          extra <strong>£5,000 per year</strong> from Iconic Interactive. You’ll
          also receive a <strong>£7,000 Research Training Support Grant</strong>{' '}
          (RTSG) for research expenses, conference attendance, travel and
          professional development.
        </p>
        <UclProject
          title="Open-Ended World Modelling for Emergent Multi-Agent Behaviour"
          code="2531cc1056"
          href="https://www.ucl.ac.uk/engineering/4-year-fully-funded-studentship-open-ended-world-modelling-emergent-multi-agent-behaviour"
        >
          {lauraToni} (BOLD/UCL EEE) and {jackParkerHolder} (BOLD/UCL CS)
        </UclProject>
        <UclProject
          title="Open-Ended Methods for Creativity and Interactive Narrative Generation"
          code="2531cc1044"
          href={uelaUrl}
        >
          {timRocktaschel} and {robertaRaileanu} (BOLD/UCL CS)
        </UclProject>
        <p>
          Successful applicants can collaborate with academics and other members
          across BOLD.
        </p>
      </div>
    </section>
  )
}

/** Show the details students need to identify one project on UCL’s application. */
function UclProject({
  title,
  code,
  children,
  href,
}: {
  title: string
  code: string
  children: ReactNode
  href: string
}) {
  // Give each link a unique name when read outside the surrounding paragraph.
  return (
    <div className="ucl-project">
      <p className="project-code">
        Project <strong>{code}</strong>
      </p>
      <h3>{title}</h3>
      <p>The named supervisors on the application are {children}.</p>
      <ExternalLink
        href={href}
        ariaLabel={`Find out more about ${title} (project ${code})`}
      >
        Find out more
      </ExternalLink>
    </div>
  )
}

/** Keep the two Oxford programmes separate so each has its own closing date. */
function DoctoralTraining({ status }: { status: ApplicationStatus }) {
  // AIMS shares the main grant deadline. Foundations closes earlier.
  return (
    <section className="phd-route">
      <div>
        <h2>Centres for Doctoral Training at Oxford, Imperial and UCL</h2>
        <p>
          BOLD principal investigators also supervise students through doctoral
          training programmes at our partner universities, including the
          following at Oxford.
        </p>
      </div>
      <div>
        {status.foundationsApplicationsOpen && (
          <p>
            <ExternalLink href="https://www.ox.ac.uk/admissions/graduate/courses/fundamentals-of-ai">
              Foundations of Artificial Intelligence for Scientific Discovery
            </ExternalLink>
            Apply by{' '}
            <time dateTime={foundationsDeadline}>
              Wednesday 6 January 2027, {closingTime}
            </time>
          </p>
        )}
        <p>
          <ExternalLink href="https://aims.robots.ox.ac.uk/study">
            AIMS CDT, Oxford
          </ExternalLink>
          Apply by {applicationDeadline}
        </p>
      </div>
    </section>
  )
}

// Keep the same destinations in the project descriptions and the cohort list.
const lauraToni = <SupervisorLink name="Laura Toni" />

const timRocktaschel = <SupervisorLink name="Tim Rocktäschel" />

const jackParkerHolder = (
  <SupervisorLink name="Jack Parker-Holder" profile="jack-parker-holder" />
)

const robertaRaileanu = (
  <SupervisorLink name="Roberta Raileanu" profile="roberta-raileanu" />
)

// The overview names the whole cohort, including adjunct co-supervisors.
const phdSupervisors = (
  <section className="phd-supervisors" aria-labelledby="supervisors">
    <h2 id="supervisors">Supervisors</h2>
    <p>
      Successful candidates will join the first BOLD doctoral cohort in{' '}
      {phdEntry}.
    </p>

    <div>
      <h3>Main supervisors</h3>
      <ul>
        <li>
          <strong>Oxford</strong> – <SupervisorLink name="Jakob Foerster" />,{' '}
          <SupervisorLink name="João Henriques" profile="joao-henriques" />,{' '}
          <SupervisorLink name="Ani Calinescu" />
        </li>
        <li>
          <strong>Imperial</strong> – <SupervisorLink name="Antoine Cully" />
        </li>
        <li>
          <strong>UCL</strong> – {lauraToni}, {timRocktaschel}
        </li>
      </ul>
    </div>
    <div>
      <h3>Adjunct BOLD faculty involved in co-supervision</h3>
      <ul>
        <li>Mark van der Wilk (Oxford)</li>
        <li>{robertaRaileanu} (UCL/Google DeepMind)</li>
        <li>
          <SupervisorLink name="Ed Grefenstette" profile="ed-grefenstette" />{' '}
          (UCL/Google DeepMind)
        </li>
        <li>{jackParkerHolder} (UCL/Google DeepMind)</li>
        <li>
          <SupervisorLink
            name="Borja Gonzalez Leon"
            profile="borja-gonzalez-leon"
          />{' '}
          (Iconic)
        </li>
        <li>
          <SupervisorLink name="Shimon Whiteson" profile="shimon-whiteson" />{' '}
          (Google DeepMind)
        </li>
      </ul>
    </div>
  </section>
)
