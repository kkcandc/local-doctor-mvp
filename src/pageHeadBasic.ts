import { landingHead, type StaticHead } from './landing/landingHtml'
import { isLandingSlug, siteOrigin } from './landing/landingMeta'
import { isLpVariant, lpMeta } from './lp/lpVariants'
import { defaultMeta, routeMeta } from './pageMeta'
import { pathFor, type RouteLocation } from './routes'

export type PageHead = StaticHead

/*
  Head tags for every route except blog articles and service pages, whose titles live with their
  content. pageHead.ts adds those two. App.tsx uses this one directly, and loads pageHead.ts only
  when a visitor moves to a blog article or a service page, so landing pages do not download that
  content.
*/
export function basicPageHead(location: RouteLocation): PageHead {
  const { route, slug } = location

  if (route === 'landing' && isLandingSlug(slug)) return landingHead(slug)

  // Test variants stay out of search: noindex and no canonical. They are not in sitemap.xml either.
  if (route === 'lp' && isLpVariant(slug)) return { ...lpMeta[slug], noindex: true }

  const meta = routeMeta[route]
  if (!meta) return { title: defaultMeta.title, description: defaultMeta.description, canonical: `${siteOrigin}${pathFor(location)}` }
  // /evaluation is noindex, so it carries no canonical.
  return {
    title: meta.title,
    description: meta.description,
    og: meta,
    canonical: meta.noindex ? undefined : `${siteOrigin}${pathFor(location)}`,
    noindex: meta.noindex,
  }
}
