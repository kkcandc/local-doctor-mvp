import { blogPosts } from './blogPosts'
import { landingSlugs } from './landing/landingMeta'
import { lpVariants } from './lp/lpVariants'
import { routeEnabled, routePaths, type RouteLocation } from './routes'
import { servicePageSlugs } from './services/serviceSlugs'

// Build-time only (entry-server.tsx). Kept out of routes.ts so the browser bundle does not carry
// the blog article list just to know the routes.
// Every enabled public route, written to dist as static HTML at build time. A page that is off
// in featureFlags is skipped, so it still falls through to the SPA shell and redirects home.
export function prerenderLocations(): RouteLocation[] {
  const pages = (Object.keys(routePaths) as Array<keyof typeof routePaths>).map((route) => ({ route, slug: '' }))
  const posts = blogPosts.map((post) => ({ route: 'blogPost' as const, slug: post.slug }))
  const landings = landingSlugs.map((slug) => ({ route: 'landing' as const, slug }))
  const services = servicePageSlugs.map((slug) => ({ route: 'service' as const, slug }))
  const lpTests = lpVariants.map((slug) => ({ route: 'lp' as const, slug }))
  return [...pages, ...services, ...posts, ...landings, ...lpTests].filter((location) => routeEnabled(location.route))
}
