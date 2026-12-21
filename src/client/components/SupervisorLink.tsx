import type { ReactNode } from 'react'

/** Link to a supervisor's group, or their own profile when no group exists. */
export function SupervisorLink({
  name,
  profile,
  children,
}: {
  name: string
  profile?: string
  children?: ReactNode
}) {
  // Use a profile when the group results would omit the supervisor.
  const href = profile
    ? `/people/${profile}`
    : `/people?supervisor=${encodeURIComponent(name)}`

  return (
    <a className="supervisor-link" href={href}>
      {children ?? name}
    </a>
  )
}
