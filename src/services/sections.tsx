import { useState } from 'react'
import type { AnchorHTMLAttributes, ReactNode } from 'react'
import { ArrowRight, CheckCircle2, ChevronDown, FlaskConical, Syringe, Video } from 'lucide-react'
import { serviceByName, type ServiceType } from './servicesData'
import { bookLabel, type RichText, type ServicePageContent } from './servicePages'

/*
  Sections that the individual service pages (ServicePage.tsx) and the memory evaluation landing page
  (src/landing/MemoryEvaluationLanding.tsx) share. Class names stay the sp- ones from servicePage.css, so
  a section looks the same wherever it is used. Each section takes link builders instead of building
  links itself, because the two pages track their clicks with different cta_location values.
*/

export type Tone = 'ivory' | 'sunken' | 'deep' | 'white'

// What pageLink() and startLink() in the host page return: spread onto an <a>.
export type AnchorProps = AnchorHTMLAttributes<HTMLAnchorElement> & { 'data-cta-location'?: string }
export type PageLink = (path: string) => AnchorProps
export type StartLink = (location: string, label: string) => AnchorProps

export type TrustPill = { label: string; Icon: typeof Video }

const typeIcons: Record<ServiceType, typeof Video> = { Visit: Video, Test: FlaskConical, Treatment: Syringe }

export function TrustPills({ pills }: { pills: TrustPill[] }) {
  return (
    <div className="sp-assurance" role="group" aria-label="Why people choose Local Doctor">
      <ul className="sp-assurance-list">
        {pills.map(({ label, Icon }) => (
          <li key={label}>
            <Icon size={20} aria-hidden="true" />
            <span data-ad-words="">{label}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function StepsSection({ steps, toneClass }: { steps: ServicePageContent['steps']; toneClass: string }) {
  return (
    <section className={`section ${toneClass}`} id="steps">
      <div className="sp-column">
        <div className="section-intro">
          {steps.eyebrow && <p className="eyebrow">{steps.eyebrow}</p>}
          <h2>{steps.title}</h2>
        </div>
        <ol className="sp-steps">
          {steps.items.map((item, index) => (
            <li key={item.title}>
              <span className="sp-step-number" aria-hidden="true">
                {index + 1}
              </span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.copy}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function FitSection({ fit, toneClass }: { fit: ServicePageContent['fit']; toneClass: string }) {
  return (
    <section className={`section sp-fit ${toneClass}`}>
      <div className="sp-split">
        <div className="section-intro">
          <p className="eyebrow">{fit.eyebrow}</p>
          <h2>{fit.title}</h2>
          <p>{fit.copy}</p>
        </div>
        <div>
          <ul className="sp-fit-card">
            {fit.items.map((item) => (
              <li key={item}>
                <CheckCircle2 size={22} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="sp-note">{fit.note}</p>
        </div>
      </div>
    </section>
  )
}

export function FaqSection({
  idPrefix,
  faqs,
  toneClass,
  richText,
  initialOpen = 0,
  eyebrow = 'FAQ',
  title = 'Frequently asked questions',
  footer,
  className = '',
}: {
  idPrefix: string
  faqs: ServicePageContent['faqs']
  toneClass: string
  richText: (parts: RichText) => ReactNode[]
  // Index of the question that starts open, or -1 for all collapsed.
  initialOpen?: number
  // Small label above the title. Pass an empty string to leave it out.
  eyebrow?: string
  title?: string
  footer?: ReactNode
  className?: string
}) {
  const [openFaq, setOpenFaq] = useState(initialOpen)

  return (
    <section className={`section sp-faq ${toneClass} ${className}`.trim()}>
      <div className="sp-column">
        <div className="section-intro">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h2>{title}</h2>
        </div>
        <div className="faq-accordion">
          {faqs.map((faq, index) => {
            const open = openFaq === index
            const id = `${idPrefix}-faq-${index}`
            return (
              <article className={open ? 'open' : ''} key={faq.question}>
                <button type="button" onClick={() => setOpenFaq(open ? -1 : index)} aria-expanded={open} aria-controls={id}>
                  <span>{faq.question}</span>
                  <ChevronDown size={18} aria-hidden="true" />
                </button>
                {open && (
                  <>
                    <p id={id}>{richText(faq.answer)}</p>
                    {faq.more?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  </>
                )}
              </article>
            )
          })}
        </div>
        {footer}
      </div>
    </section>
  )
}

export function MoreCareSection({
  names,
  toneClass,
  pageLink,
  startLink,
}: {
  names: string[]
  toneClass: string
  pageLink: PageLink
  startLink: StartLink
}) {
  const moreCare = names.flatMap((name) => serviceByName(name) ?? [])

  return (
    <section className={`section sp-more ${toneClass}`}>
      <div className="sp-wide">
        <div className="sp-more-head">
          <h2>More care</h2>
          <a className="text-link" {...pageLink('/services')}>
            Explore all <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
        <ul className="sp-more-row">
          {moreCare.map((other) => {
            const Icon = typeIcons[other.type]
            // A card opens the service's own page once it has one, and the booking page until then.
            const link = other.slug ? pageLink(`/services/${other.slug}`) : startLink('service_more_care', bookLabel)
            return (
              <li key={other.name}>
                <a className="sp-more-card" {...link}>
                  <span className="sp-icon sp-icon-small" data-type={other.type} aria-hidden="true">
                    <Icon size={24} />
                  </span>
                  <span className="sp-more-type">{other.type}</span>
                  <span className="sp-more-name">{other.name}</span>
                  <span className="sp-more-action">
                    {other.slug ? 'Learn more' : bookLabel} <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
