import snapshot from '../../mocks/people.json' with { type: 'json' }
import { publicPeopleSchema } from '../../src/shared/contracts/people.ts'
import { allFilterValue } from '../../src/shared/domain/filters.ts'

export const emptyFilters = {
  query: '',
  section: allFilterValue,
  area: allFilterValue,
  affiliation: allFilterValue,
  supervisor: allFilterValue,
}

export const people = publicPeopleSchema.parse(snapshot)

export const expectedPiRoles = {
  'jakob-foerster': 'Director / Human-Centric Learning and Discovery',
  'ani-calinescu': 'Training Environment',
  'antoine-cully': 'Strategy / Embodied Learning',
  'tim-rocktaschel': 'Stakeholder Engagement',
  'laura-toni': 'EDI / Beyond Backpropagation',
}

export const expectedAssociateFacultyMetadata = {
  'aya-kayal': {
    role: 'Assistant Professor',
    affiliation: 'American University of Beirut',
  },
  'luca-furieri': {
    role: 'Associate Professor',
    affiliation: 'Oxford',
  },
  'stefan-zohren': {
    role: 'Associate Faculty',
    affiliation: 'Oxford',
  },
  'xi-xiong': {
    role: 'Associate Faculty',
    affiliation: 'Tongji University',
  },
  'kristen-menou': {
    role: 'Associate Faculty',
    affiliation: 'University of Toronto',
  },
  'zhengyao-jiang': {
    role: 'Professor',
    affiliation: 'Tongji University',
  },
}

export const expectedKevinBuhlerLinks = {
  website: 'https://kevinbuhler.com',
  linkedin: 'https://www.linkedin.com/in/kevin-buhler',
  github: 'https://github.com/kevbuh',
}

export const expectedMarekMasiakLinks = {
  linkedin: 'https://www.linkedin.com/in/marekmasiak',
  twitter: 'https://x.com/marekmmas',
  googleScholar: 'https://scholar.google.com/citations?user=XBUX-cwAAAAJ',
}

export const expectedEdanToledoLinks = {
  twitter: 'https://x.com/EdanToledo',
  googleScholar:
    'https://scholar.google.com/citations?user=_bLUH-MAAAAJ&hl=en&oi=ao',
}

export const expectedBorjaGonzalezLeonLinks = {
  website: 'https://borjagleon.com',
  twitter: 'https://x.com/borruell',
  googleScholar: 'https://scholar.google.es/citations?user=sJiadiMAAAAJ&hl=en',
  linkedin: 'https://www.linkedin.com/in/borja-gonzalez-leon',
}

export const expectedMertAlbeyogluProfile = {
  slug: 'mert-albeyoglu',
  name: 'Mert Albeyoglu',
  role: 'MEng Computer Science ’26',
  section: 'Masters Student',
  affiliation: 'UCL',
  bio: '',
  image: '/profile-assets/mert-albeyoglu.webp',
  links: {
    linkedin: 'https://www.linkedin.com/in/mertalbeyoglu',
    github: 'https://github.com/LYOK0',
  },
  researchAreas: ['Machine Learning'],
  supervisors: ['Tim Rocktäschel'],
}

export const expectedGregoryLevyLinks = {
  website: 'https://gregorylevy.github.io',
  linkedin: 'https://www.linkedin.com/in/greg-levy-3779071a3',
  github: 'https://github.com/gregorylevy',
}
