import { useEffect, useRef } from 'react'
import { useClinicPhone } from '../useClinicPhone'
import type { LandingSlug } from './landingMeta'

/*
  "Not sure if this care is right for you?" on the memory landing pages: a centered heading, the
  clinic phone line, and the Typeform live embed (a div with data-tf-live, then Typeform's
  embed.js, which finds the div when it loads).

  embed.js is not part of the first paint of a paid landing page. It loads once, when the section
  is about to scroll into view (or at once if the browser has no IntersectionObserver). If the
  script is already on the page, which happens after moving between pages in this single-page app,
  tf.load() is asked to mount the new div instead.
*/

const typeformFormId = '01M64J1XGXT19BH7GGWPKJ243K'
const typeformScriptSrc = 'https://embed.typeform.com/next/embed.js'

declare global {
  interface Window {
    tf?: { load?: () => void }
  }
}

function mountTypeform(container: HTMLElement) {
  if (container.querySelector('iframe')) return
  if (window.tf?.load) {
    window.tf.load()
    return
  }
  if (document.querySelector('script[data-local-doctor-typeform]')) return
  const script = document.createElement('script')
  script.src = typeformScriptSrc
  script.async = true
  script.dataset.localDoctorTypeform = 'true'
  document.body.appendChild(script)
}

export function TypeformSection({ slug, id, tone, title }: { slug: LandingSlug; id?: string; tone: string; title: string }) {
  const phone = useClinicPhone(slug)
  const embedRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = embedRef.current
    if (!container) return
    if (typeof IntersectionObserver === 'undefined') {
      mountTypeform(container)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        mountTypeform(container)
      },
      { rootMargin: '600px 0px' },
    )
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  return (
    <section className={`section ${tone} compact-section landing-typeform`} id={id} aria-labelledby={`${slug}-typeform-title`}>
      <div className="landing-typeform-intro">
        <h2 id={`${slug}-typeform-title`}>{title}</h2>
        <p>
          Call or text us now at <a href={phone.href}>{phone.display}</a> or fill out the form below and we will let you know if you&apos;re a good fit.
        </p>
      </div>
      <div className="landing-typeform-embed">
        <div ref={embedRef} data-tf-live={typeformFormId} />
      </div>
    </section>
  )
}
