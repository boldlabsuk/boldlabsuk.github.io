import {
  phdApplicationsOpen,
  phdDeadline,
  phdDuration,
  phdEntry,
  phdPlaces,
  uelaApplicationsOpen,
  uelaDeadline,
} from '../../content'
import { ExternalLink } from '../../ui/primitives/ExternalLink'

export const applicationDeadline = (
  <time dateTime={phdDeadline}>Wednesday 27 January 2027, 12 noon UK time</time>
)

export const uclStudentships = uelaApplicationsOpen && (
  <p className="phd-funding-routes">
    UCL also offers two BOLD PhD studentships via its{' '}
    <ExternalLink href="https://www.ucl.ac.uk/study/doctoral-school/funding/epsrc-doctoral-funding/epsrc-prospective-doctoral-students/ucl-epsrc-doctoral-landscape-award-uela-studentships">
      EPSRC Doctoral Landscape Award (UELA)
    </ExternalLink>
    . Apply separately to UCL by{' '}
    <strong>
      <time dateTime={uelaDeadline}>12 noon UK time on 8 January 2027</time>
    </strong>
    .
  </p>
)

/** Show the information students need before reading the full advert. */
export function PhdSummary() {
  // Keep the offer and its deadline together on screens of every size.
  return (
    <>
      <p className="phd-introduction">
        {phdApplicationsOpen
          ? 'Join the first BOLD doctoral cohort and pursue fundamental AI research across Oxford, Imperial College London and UCL.'
          : 'The first BOLD doctoral cohort brings together researchers across Oxford, Imperial College London and UCL.'}
      </p>
      <p className="phd-facts">
        <strong>{phdPlaces} fully funded studentships</strong>
        <span>
          {phdEntry} entry · {phdDuration} · Full-time
        </span>
      </p>
      <p className="phd-deadline">
        <strong>
          {phdApplicationsOpen ? 'Application deadline' : 'Applications closed'}
        </strong>
        {applicationDeadline}
      </p>
    </>
  )
}
