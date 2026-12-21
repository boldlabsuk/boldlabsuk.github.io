import { ExternalLink } from '@/client/components/ExternalLink'
import {
  type ApplicationStatus,
  phdDeadline,
  phdDuration,
  phdEntry,
  phdPlaces,
  uelaDeadline,
} from '@/shared/opportunities/opportunities'

export const applicationDeadline = (
  <time dateTime={phdDeadline}>Wednesday 27 January 2027, 12 noon UK time</time>
)

export const phdFacts = (
  <p className="phd-facts">
    <strong>{phdPlaces} fully funded studentships</strong>
    <span>
      {phdEntry} entry · {phdDuration} · Full-time
    </span>
  </p>
)

// The December call covered the training grant. Other routes need separate applications.
export const previousApplicationNote = (
  <p>
    Already applied by our{' '}
    <ExternalLink href="https://x.com/j_foerst/status/2120924950009659408">
      2 December deadline
    </ExternalLink>
    ? You don’t need to apply again for this grant.
  </p>
)

export const uelaUrl =
  'https://www.ucl.ac.uk/study/doctoral-school/funding/epsrc-doctoral-funding/epsrc-prospective-doctoral-students/ucl-epsrc-doctoral-landscape-award-uela-studentships'

export const uelaApplicationDeadline = (
  <time dateTime={uelaDeadline}>Friday 8 January 2027, 12 noon UK time</time>
)

export const uclStudentships = (
  <p className="phd-funding-routes">
    UCL offers two separate four-year studentships with Iconic Interactive
    through its{' '}
    <ExternalLink href={uelaUrl}>
      EPSRC Doctoral Landscape Award (UELA)
    </ExternalLink>
    . Apply separately to UCL by <strong>{uelaApplicationDeadline}</strong>.
  </p>
)

/** Show the information students need before reading the full advert. */
export function PhdSummary({ status }: { status: ApplicationStatus }) {
  const { phdApplicationsOpen } = status

  // Keep the offer and its deadline together on screens of every size.
  return (
    <>
      <p className="phd-introduction">
        <strong>EPSRC/UKRI Training Grant</strong>
      </p>
      <p className="phd-introduction">
        {phdApplicationsOpen
          ? 'Join the first BOLD doctoral cohort and pursue fundamental AI research across Oxford, Imperial College London and UCL.'
          : 'The first BOLD doctoral cohort brings together researchers across Oxford, Imperial College London and UCL.'}
      </p>
      {phdFacts}
      <p className="phd-deadline">
        <strong>
          {phdApplicationsOpen ? 'Application deadline' : 'Applications closed'}
        </strong>
        {applicationDeadline}
      </p>
    </>
  )
}

// Both the route overview and the full advert describe the same cohort.
export const phdSupervisors = (
  <>
    <div>
      <h3>Main supervisors</h3>
      <ul>
        <li>
          <strong>Oxford</strong> – Jakob Foerster, João Henriques, Ani
          Calinescu
        </li>
        <li>
          <strong>Imperial</strong> – Antoine Cully
        </li>
        <li>
          <strong>UCL</strong> – Laura Toni, Tim Rocktäschel
        </li>
      </ul>
    </div>
    <div>
      <h3>Adjunct BOLD faculty involved in co-supervision</h3>
      <ul>
        <li>Mark van der Wilk (Oxford)</li>
        <li>Roberta Raileanu (UCL/Google DeepMind)</li>
        <li>Ed Grefenstette (UCL/Google DeepMind)</li>
        <li>Jack Parker-Holder (UCL/Google DeepMind)</li>
        <li>Borja Gonzalez Leon (Iconic)</li>
        <li>Shimon Whiteson (Google DeepMind)</li>
      </ul>
    </div>
  </>
)
