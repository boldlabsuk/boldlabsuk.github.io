import type { Metadata } from 'next'
import { PeopleDirectory } from '@/client/features/people/PeopleDirectory'
import { getDirectoryPeople } from '@/server/people'
import { siteMeta } from '@/shared/content/site'
import { getPeopleFilterOptions } from '@/shared/domain/people'
import { parsePeopleDirectoryFilters } from '@/shared/domain/peopleFilterUrl'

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

export default async function People({ searchParams }: DirectoryProps) {
  const [people, query] = await Promise.all([
    getDirectoryPeople(),
    searchParams,
  ])
  const options = getPeopleFilterOptions(people)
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
