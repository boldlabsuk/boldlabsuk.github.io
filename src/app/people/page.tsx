import type { Metadata } from 'next'
import { PeopleDirectory } from '@/client/people/PeopleDirectory'
import { getDirectoryPeople } from '@/server/people'
import { getPeopleFilterOptions } from '@/shared/people/directory'
import { parsePeopleDirectoryFilters } from '@/shared/people/filters'
import { siteMeta } from '@/shared/site'

export const dynamic = 'force-dynamic'

const title = `Our People | ${siteMeta.name}`
const description =
  'Meet the researchers, engineers, students, fellows, and collaborators building the lab.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/people' },
  openGraph: { title, description, url: '/people', type: 'website' },
}

type DirectoryProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/** Renders the directory with URL filters checked against the current roster. */
export default async function People({ searchParams }: DirectoryProps) {
  const [people, query] = await Promise.all([
    getDirectoryPeople(),
    searchParams,
  ])
  const options = getPeopleFilterOptions(people)

  // Match URLSearchParams.get in the browser when a filter appears twice.
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    const first = Array.isArray(value) ? value[0] : value
    if (first) params.set(key, first)
  }

  return (
    <PeopleDirectory
      people={people}
      options={options}
      initialFilters={parsePeopleDirectoryFilters(
        { searchParams: params },
        options,
      )}
    />
  )
}
