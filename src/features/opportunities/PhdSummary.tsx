import {
  phdApplicationsOpen,
  phdDeadline,
  phdDuration,
  phdEntry,
  phdPlaces,
} from '../../content'

export const applicationDeadline = (
  <time dateTime={phdDeadline}>Wednesday 27 January 2027, 12 noon UK time</time>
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
