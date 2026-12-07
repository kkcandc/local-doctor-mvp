import { lazyPage, type PageChunk } from './lazyPage'
import type { Route } from './routes'
import { isEvaluationLandingSlug } from './landing/evaluationLandingContent'

// Pages that load in their own chunk: the Typeform embed, the long legal documents, the service
// pages, and the blog. The paid landing pages and the rest of the site stay in the main bundle, so
// a landing page downloads only its own code.
export const EvaluationPage = lazyPage('src/EvaluationPage.tsx', () => import('./EvaluationPage').then((m) => m.EvaluationPage))
export const PrivacyPage = lazyPage('src/legal/LegalPages.tsx', () => import('./legal/LegalPages').then((m) => m.PrivacyPage))
export const TermsPage = lazyPage('src/legal/LegalPages.tsx', () => import('./legal/LegalPages').then((m) => m.TermsPage))
export const PatientRightsPage = lazyPage('src/legal/LegalPages.tsx', () => import('./legal/LegalPages').then((m) => m.PatientRightsPage))

// The three evaluation landing pages share one design (src/landing/MemoryEvaluationLanding.tsx) that loads in its own chunk, so the
// other landing pages do not download its sections, carousel, or Typeform embed.
export const MemoryEvaluationLanding = lazyPage('src/landing/MemoryEvaluationLanding.tsx', () =>
  import('./landing/MemoryEvaluationLanding').then((m) => m.MemoryEvaluationLanding),
)

export const ServicesPage = lazyPage('src/services/ServicesPage.tsx', () => import('./services/ServicesPage').then((m) => m.ServicesPage))
export const ServicePage = lazyPage('src/services/ServicePage.tsx', () => import('./services/ServicePage').then((m) => m.ServicePage))
export const BlogList = lazyPage('src/blog/BlogPages.tsx', () => import('./blog/BlogPages').then((m) => m.BlogList))
export const BlogPostPage = lazyPage('src/blog/BlogPages.tsx', () => import('./blog/BlogPages').then((m) => m.BlogPostPage))

const routePages: Partial<Record<Route, PageChunk>> = {
  services: ServicesPage,
  service: ServicePage,
  blog: BlogList,
  blogPost: BlogPostPage,
  evaluation: EvaluationPage,
  privacy: PrivacyPage,
  terms: TermsPage,
  patientRights: PatientRightsPage,
}

export function lazyPageFor(route: Route, slug?: string): PageChunk | undefined {
  if (route === 'landing' && slug && isEvaluationLandingSlug(slug)) return MemoryEvaluationLanding
  return routePages[route]
}

// The prerender renders every page, so it needs the landing chunk loaded too. Visitors do not preload it.
export function preloadSlugPages(): Promise<unknown> {
  return MemoryEvaluationLanding.preload()
}

export function preloadAllPages(): Promise<unknown> {
  return Promise.all(Object.values(routePages).map((page) => page.preload()))
}
