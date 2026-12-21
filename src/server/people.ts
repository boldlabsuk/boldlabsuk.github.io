import 'server-only'
import { headers } from 'next/headers'
import { peoplePath, publicPeopleSchema } from '@/shared/people/contract'
import type { DirectoryPerson } from '@/shared/people/directory'
import { publicApiBaseUrl } from './config'

export class PeopleUnavailableError extends Error {
  /** Gives the route a recognisable failure without exposing upstream data. */
  constructor() {
    super('People are temporarily unavailable')
  }
}

// Next renders metadata again while producing an error page. Keep a single
// promise per request, including failures, without caching across visitors.
const requests = new WeakMap<Headers, ReturnType<typeof loadPeople>>()

/**
 * Shares one validated roster across all readers in the current request.
 * Readers receive the same failure if the API or its response is unavailable.
 */
export async function getPublicPeople() {
  const request = await headers()
  const existing = requests.get(request)
  if (existing) return existing

  // Store the pending request before metadata and page rendering can race.
  const people = loadPeople()
  requests.set(request, people)
  return people
}

/**
 * Fetches the current public roster and resolves portrait URLs.
 * @throws PeopleUnavailableError for network, response or validation failures.
 */
async function loadPeople() {
  // Keep configuration errors distinct from a temporary upstream failure.
  const endpoint = publicApiBaseUrl(process.env) + peoplePath
  try {
    const response = await fetch(endpoint, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    })
    if (
      response.status !== 200 ||
      !/^application\/json(?:\s*;|$)/i.test(
        response.headers.get('content-type') ?? '',
      )
    ) {
      void response.body?.cancel()
      throw new Error()
    }

    // Validate the whole collection before any profile can reach a page.
    const people = publicPeopleSchema.parse(await response.json())

    // Portrait paths belong to the content host. An approved absolute HTTPS
    // URL may point at a separate public asset store.
    return people.map((person) => ({
      ...person,
      image: new URL(person.image, endpoint).href,
    }))
  } catch {
    // No upstream data in logs, error pages or fallback content.
    throw new PeopleUnavailableError()
  }
}

/** Sends only the fields needed for listings and filters to the browser. */
export async function getDirectoryPeople(): Promise<DirectoryPerson[]> {
  const people = await getPublicPeople()
  return people.map((person) => ({
    slug: person.slug,
    name: person.name,
    section: person.section,
    role: person.role,
    piRole: person.piRole,
    affiliation: person.affiliation,
    image: person.image,
    researchAreas: person.researchAreas,
    supervisors: person.supervisors,
    phdStartYear: person.phdStartYear,
    links: person.links,
  }))
}

/** Returns the exact slug match or undefined if the profile is unpublished. */
export async function getPublicPerson(slug: string) {
  const people = await getPublicPeople()
  return people.find((person) => person.slug === slug)
}
