import { ArrowRight } from 'lucide-react'
import { blogPosts, getBlogPost, medicalDisclaimer, type BlogBlock } from '../blogPosts'

/*
  The blog list and the republished articles. They load in their own chunk (routePages.ts), so the
  article text is not part of the bundle every landing page downloads.
*/

type BlogNavigate = (next: 'blog' | 'blogPost' | 'start', slug?: string, ctaLocation?: string, ctaLabel?: string) => void

export function BlogList({ onNavigate }: { onNavigate: BlogNavigate }) {
  return (
    <section className="section white">
      <div className="blog-grid">
        {blogPosts.map((post) => (
          <a
            className="blog-card"
            href={`/blog/${post.slug}`}
            key={post.slug}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
              event.preventDefault()
              onNavigate('blogPost', post.slug)
            }}
          >
            <span>{post.label}</span>
            <h2>{post.title}</h2>
            <p>{post.excerpt}</p>
          </a>
        ))}
      </div>
    </section>
  )
}

export function BlogPostPage({ slug, onNavigate }: { slug: string; onNavigate: BlogNavigate }) {
  const post = getBlogPost(slug)

  if (!post) {
    return (
      <section className="section white blog-article-section">
        <div className="blog-article">
          <p className="eyebrow">Blog</p>
          <h1>This article is not on Local Doctor</h1>
          <p>The address does not match one of the republished Local Infusion articles.</p>
          <button className="primary" type="button" onClick={() => onNavigate('blog')}>Back to the blog</button>
        </div>
      </section>
    )
  }

  const related = blogPosts.filter((item) => item.slug !== post.slug).slice(0, 3)

  return (
    <section className="section white blog-article-section">
      <article className="blog-article">
        <button className="text-link blog-back" type="button" onClick={() => onNavigate('blog')}>
          All articles
        </button>
        <p className="eyebrow">{post.label}</p>
        <h1>{post.title}</h1>
        <div className="article-body">
          {post.blocks.map((block, index) => (
            <BlogBlockView block={block} key={`${block.type}-${index}`} />
          ))}
        </div>
        <aside className="republication-credit">
          <p>
            Originally published by <a href="https://mylocalinfusion.com/">Local Infusion</a>. Written by {post.author}.
          </p>
          <p>
            Original article:{' '}
            <a href={post.originalUrl} rel="noopener noreferrer">{post.originalUrl}</a>
          </p>
          <p>This is a republication for Local Doctor readers, not an original Local Doctor article.</p>
        </aside>
        <p className="medical-disclaimer">{medicalDisclaimer}</p>
        <aside className="article-cta">
          <h2>Want a treatment-readiness review?</h2>
          <p>
            Local Doctor is a virtual front door for specialist evaluation. It does not operate infusion centers, set drug prices, or replace the clinician who would prescribe treatment.
          </p>
          <button className="primary" type="button" onClick={() => onNavigate('start', '', 'article', 'Get Started')}>
            Get Started <ArrowRight size={20} />
          </button>
        </aside>
        <div className="related-posts">
          <h2>More republished articles</h2>
          <div>
            {related.map((item) => (
              <a
                href={`/blog/${item.slug}`}
                key={item.slug}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
                  event.preventDefault()
                  onNavigate('blogPost', item.slug)
                }}
              >
                {item.title}
              </a>
            ))}
          </div>
        </div>
      </article>
    </section>
  )
}

function BlogBlockView({ block }: { block: BlogBlock }) {
  if (block.type === 'h2') return <h2>{block.text}</h2>
  if (block.type === 'h3') return <h3>{block.text}</h3>
  if (block.type === 'ul') {
    return (
      <ul>
        {block.items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    )
  }
  if (block.type === 'ol') {
    return (
      <ol>
        {block.items.map((item) => <li key={item}>{item}</li>)}
      </ol>
    )
  }
  return <p>{block.text}</p>
}

