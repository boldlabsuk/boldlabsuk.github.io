export const peopleSectionOrder = [
  'Principal Investigator',
  'Adjunct Faculty',
  'Postdoc',
  'PhD Student',
  'Research Engineers',
  'Masters Student',
  'Incoming PhD Students',
  'Associate Faculty',
  'Associate Members',
] as const

export type PeopleSection = (typeof peopleSectionOrder)[number]

export const canonicalPeopleResearchAreas = [
  'AI Agents',
  'AI Safety & Governance',
  'AI Evaluations',
  'AI for Science',
  'Automated Discovery',
  'Causal Inference',
  'Complex Systems',
  'Computer Vision',
  'Evolutionary Computation',
  'Financial AI',
  'Foundation Models',
  'Game Theory',
  'Generative Models',
  'Human-AI Interaction',
  'Interpretability',
  'Language Models',
  'Machine Learning',
  'Machine Learning Systems',
  'Meta-Learning & Adaptation',
  'Multi-Agent Systems',
  'NeuroAI',
  'Open-Ended Learning',
  'Optimization',
  'Planning & Control',
  'Reinforcement Learning',
  'Robotics',
  'Robustness & Generalization',
  'World Models',
] as const

export type PeopleResearchArea = (typeof canonicalPeopleResearchAreas)[number]

/** Returns a lowercase comparison key without changing the displayed spelling. */
export function normalizePeopleText(value: string) {
  // Separate accents from their letters so João and Joao share the same key.
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}
