import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PersonDetailPage } from '@/client/features/people/PersonDetailPage'
import { getPublicPerson, PeopleUnavailableError } from '@/server/people'
import { siteMeta } from '@/shared/content/site'

type ProfileProps = { params: Promise<{ slug: string }> }

async function resolvePerson(params: ProfileProps['params']) {
  const { slug } = await params
  const person = await getPublicPerson(slug)
  if (!person) notFound()
  return person
}

export async function generateMetadata({
  params,
}: ProfileProps): Promise<Metadata> {
  // Let the page report API failures. Do not fail metadata generation too.
  const person = await resolvePerson(params).catch((error) => {
    if (error instanceof PeopleUnavailableError) return null
    throw error
  })
  if (!person)
    return {
      title: 'People unavailable',
      alternates: null,
      openGraph: null,
      robots: { index: false },
    }
  const title = `${person.name} | ${siteMeta.name}`
  const position = [person.name, person.role, person.affiliation]
    .filter(Boolean)
    .join(', ')
  const interests = person.researchAreas.join(', ')
  const description =
    person.bio || (interests ? `${position}. ${interests}.` : `${position}.`)
  const url = `/people/${person.slug}`
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'profile',
      title,
      description,
      url,
      images: [{ url: person.image, alt: person.name }],
    },
  }
}

export default async function Profile({ params }: ProfileProps) {
  return <PersonDetailPage person={await resolvePerson(params)} />
}
