import {
  homepageContent,
  opportunitiesMeta,
  people,
  phdAdvertMeta,
  phdAdvertPath,
  siteMeta,
} from '../content.ts'

export type Route =
  | { name: 'home' }
  | { name: 'people'; slug?: string }
  | { name: 'opportunities'; advert?: 'phd' }
  | { name: 'not-found' }

export type Meta = {
  title: string
  description: string
}

/** Match a public path, including static hosts that add a trailing slash. */
export function parseRoute(pathname: string): Route {
  const path = pathname.replace(/\/+$/, '') || '/'

  if (path === '/') {
    return { name: 'home' }
  }

  // Only the advertised programme has a separate page under Opportunities.
  if (path === phdAdvertPath) {
    return { name: 'opportunities', advert: 'phd' }
  }

  if (path === '/opportunities') {
    return { name: 'opportunities' }
  }

  const segments = path.split('/').filter(Boolean)
  if (segments[0] === 'people') {
    return { name: 'people', slug: segments[1] }
  }

  return { name: 'not-found' }
}

/** Identify the header link that owns the current page. */
export function getActiveSection(route: Route) {
  // Missing pages keep Home as the starting point.
  if (route.name === 'home' || route.name === 'not-found') {
    return '/'
  }

  return `/${route.name}`
}

/** Describe the current page in the browser tab and link previews. */
export function getRouteMeta(route: Route): Meta {
  // Shared adverts need a title that identifies the programme.
  if (route.name === 'opportunities' && route.advert) {
    return phdAdvertMeta
  }

  if (route.name === 'people' && route.slug) {
    const person = people.find((item) => item.slug === route.slug)

    return person
      ? {
          title: `${person.name} | ${siteMeta.name}`,
          description: `${person.role}. ${person.bio}`,
        }
      : {
          title: `Person Not Found | ${siteMeta.name}`,
          description: 'The requested person profile could not be found.',
        }
  }

  const routeMeta: Record<Route['name'], Meta> = {
    home: {
      title: `Home | ${siteMeta.name}`,
      description: homepageContent.hero.lede,
    },
    people: {
      title: `Our People | ${siteMeta.name}`,
      description:
        'Meet the researchers, engineers, students, fellows, and collaborators building the lab.',
    },
    opportunities: opportunitiesMeta,
    'not-found': {
      title: `Page Not Found | ${siteMeta.name}`,
      description: 'The requested page could not be found.',
    },
  }

  return routeMeta[route.name]
}
