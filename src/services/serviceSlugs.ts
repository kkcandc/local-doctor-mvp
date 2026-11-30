/*
  Service page slugs, apart from their content (servicePages.ts), so routing can tell a service URL
  without loading every page's copy. The pages themselves load in their own chunk (routePages.ts).
*/

// In the order of the cards on /services.
export const servicePageSlugs = [
  'memory-evaluation',
  'leqembi',
  'alzheimers-blood-test',
  'concentration-difficulty',
  'dementia-evaluation',
  'neurologist-visit',
  'brain-fog-evaluation',
  'alzheimers-genetic-testing',
  'cognitive-evaluation',
  'kisunla',
  'alzheimers-evaluation',
  'brain-mri',
] as const

export type ServicePageSlug = (typeof servicePageSlugs)[number]

export function isServicePageSlug(value: string): value is ServicePageSlug {
  return (servicePageSlugs as readonly string[]).includes(value)
}
