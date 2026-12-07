import { useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { ArrowRight, CheckCircle2, ChevronDown, FlaskConical, Syringe, Video } from 'lucide-react'
import type { Service, ServiceType } from './servicesData'
import { bookLabel, type RichText, type ServicePageContent } from './servicePages'

/*
  Sections shared by the individual service pages (ServicePage.tsx) and the dementia and Alzheimer's
  evaluation landing pages (src/landing/EvaluationLandingPage.tsx), so each is written once. Class
  names come from servicePage.css, which the pages import. A tone is one of the sp-* background
  classes (ivory, sunken, deep) the caller alternates.
*/

export type Tone = 'ivory' | 'sunken' | 'deep'

// A link prop bag: an href plus a click handler, as ServicePage builds with pageLink and startLink.
export type LinkProps = { href: string; onClick: (event: MouseEvent) => void; 'data-cta-location'?: string }

const typeIcons: Record<ServiceType, typeof Video> = { Visit: Video, Test: FlaskConical, Treatment: Syringe }

export function StepsSection({ steps, tone }: { steps: ServicePageContent['steps']; tone: Tone }) {
  return (
    <section className={`section sp-${tone}`} id="steps">
      <div className="sp-column">
        <div className="section-intro">
          <p className="eyebrow">{steps.eyebrow}</p>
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

export function FitSection({ fit, tone }: { fit: ServicePageContent['fit']; tone: Tone }) {
  return (
    <section className={`section sp-${tone}`}>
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

export function MoreCareSection({
  services,
  tone,
  pageLink,
  startLink,
}: {
  services: Service[]
  tone: Tone
  pageLink: (path: string) => LinkProps
  startLink: (location: string, label: string) => LinkProps
}) {
  return (
    <section className={`section sp-more sp-${tone}`}>
      <div className="sp-wide">
        <div className="sp-more-head">
          <h2>More care</h2>
          <a className="text-link" {...pageLink('/services')}>
            Explore all <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
        <ul className="sp-more-row">
          {services.map((other) => {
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

export function FaqSection({
  faqs,
  idPrefix,
  tone,
  richText,
  initialOpen = 0,
  title = 'Frequently asked questions',
  showEyebrow = true,
  className = '',
  footer,
}: {
  faqs: Array<{ question: string; answer: RichText }>
  idPrefix: string
  tone: Tone
  richText: (parts: RichText) => ReactNode[]
  // Index of the question open on load, or -1 for all collapsed.
  initialOpen?: number
  title?: string
  showEyebrow?: boolean
  className?: string
  footer?: ReactNode
}) {
  const [openFaq, setOpenFaq] = useState(initialOpen)
  return (
    <section className={`section sp-faq sp-${tone} ${className}`.trim()}>
      <div className="sp-column">
        <div className="section-intro">
          {showEyebrow && <p className="eyebrow">FAQ</p>}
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
                {open && <p id={id}>{richText(faq.answer)}</p>}
              </article>
            )
          })}
        </div>
        {footer}
      </div>
    </section>
  )
}
