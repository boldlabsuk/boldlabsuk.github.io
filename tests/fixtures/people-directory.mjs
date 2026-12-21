import { allFilterValue } from '../../src/shared/filters.ts'

export const emptyFilters = {
  query: '',
  section: allFilterValue,
  area: allFilterValue,
  affiliation: allFilterValue,
  supervisor: allFilterValue,
}

const profile = {
  bio: 'A profile biography.',
  image: '/profile-assets/example.webp',
  role: 'Researcher',
  affiliation: 'UCL',
  researchAreas: ['AI Agents'],
}
const pi = {
  ...profile,
  section: 'Principal Investigator',
  role: 'BOLD PI',
  affiliation: 'Oxford',
  researchAreas: ['Robotics'],
}
const student = {
  ...profile,
  section: 'PhD Student',
  researchAreas: ['Human-AI Interaction'],
}

// The PI order differs from both alphabetical order and supervisor mentions.
// Jo has no supervisees and Sam co-supervises students as an adjunct.
export const people = [
  {
    ...pi,
    slug: 'kim-mark',
    name: 'Kim Märk',
    piRole: 'Director',
    links: { website: 'https://example.org/kim' },
  },
  { ...pi, slug: 'alex-ren', name: 'Alex Ren' },
  { ...pi, slug: 'jo-lee', name: 'Jo Lee' },
  {
    ...profile,
    slug: 'sam-cook',
    name: 'Sam Cook',
    section: 'Adjunct Faculty',
    affiliation: 'Imperial',
  },
  {
    ...student,
    slug: 'zoe-xu',
    name: 'Zoe Xu',
    phdStartYear: 2025,
    supervisors: ['Alex Ren', 'Sam Cook'],
  },
  {
    ...student,
    slug: 'bea-chen',
    name: 'Bea Chen',
    phdStartYear: 2026,
    supervisors: ['Kim Märk', 'Sam Cook'],
  },
  {
    ...profile,
    slug: 'avery-noel',
    name: 'Avery Noel',
    section: 'Associate Members',
    supervisors: ['Kim Märk'],
  },
]
