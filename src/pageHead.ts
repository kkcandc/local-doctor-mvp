import { getBlogPost, type BlogPost } from './blogPosts'
import { siteOrigin } from './landing/landingMeta'
import { basicPageHead, type PageHead } from './pageHeadBasic'
import { defaultMeta } from './pageMeta'
import { pathFor, type RouteLocation } from './routes'
import { isServicePageSlug, servicePages } from './services/servicePages'

export type { PageHead } from './pageHeadBasic'

function blogArticleJsonLd(post: BlogPost): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.published,
    dateModified: post.updated,
    author: { '@type': 'Person', name: post.author },
    publisher: {
      '@type': 'Organization',
      name: 'Local Infusion',
      url: 'https://mylocalinfusion.com/',
    },
    isBasedOn: post.originalUrl,
    sameAs: post.originalUrl,
    mainEntityOfPage: post.originalUrl,
  }
}

// Head tags for one route. The prerender writes them into that route's HTML and usePageMeta
// in App.tsx applies the same values after in-app navigation.
export function pageHead(location: RouteLocation): PageHead {
  const { route, slug } = location

  if (route === 'blogPost') {
    const post = getBlogPost(slug)
    if (!post) return { title: defaultMeta.title, description: defaultMeta.description }
    // Republished articles point their canonical at the original on mylocalinfusion.com.
    return {
      title: `${post.title} | Local Doctor`,
      description: post.excerpt,
      canonical: post.originalUrl,
      jsonLd: blogArticleJsonLd(post),
    }
  }

  if (route === 'service' && isServicePageSlug(slug)) {
    const { meta } = servicePages[slug]
    // A page whose topic a landing page owns stays out of search: noindex and no canonical, like /evaluation.
    return {
      title: meta.title,
      description: meta.description,
      og: { title: meta.title, description: meta.description },
      canonical: meta.noindex ? undefined : `${siteOrigin}${pathFor(location)}`,
      noindex: meta.noindex,
    }
  }

  return basicPageHead(location)
}
