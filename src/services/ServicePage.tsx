import { useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  ExternalLink,
  FlaskConical,
  House,
  ReceiptText,
  ShieldAlert,
  Syringe,
  Video,
} from 'lucide-react'
import { pathWithAdsParams } from '../analytics/googleAdsConfig'
import { useClinicPhone } from '../useClinicPhone'
import { useLocationSearch } from '../hydration'
import { intakePath } from '../landing/destinations'
import { CallbackForm, callbackFormId } from '../callback/CallbackForm'
import { StickyCta } from '../StickyCta'
import { serviceByName, serviceBySlug, type ServiceType } from './servicesData'
import { contentForState } from './stateCopy'
import { availabilityLine, bookingHash, bookLabel, priceNote, servicePages, type RichText, type ServicePageSlug } from './servicePages'
import './servicePage.css'

/*
  One layout for every individual service (/services/<slug>). The words come from servicePages.ts,
  the name, price, and hero image from the matching card in servicesData.ts, so a card and its page
  can never show different pictures or prices.

  Every booking button goes to /get-started (the scheduler), keeps gclid and utm_* in the link, and
  logs cta_click with its own location: service_hero, service_band, service_help,
  service_more_care, and sticky_mobile for the phone bar.
*/

type Tone = 'ivory' | 'sunken' | 'deep'

type ServicePageProps = {
  slug: ServicePageSlug
  // Records the click and moves to /get-started (App.tsx navigate), scrolling to the section whose
  // id is hash when there is one (the shared bookingHash, the calendar).
  onStart: (ctaLocation: string, ctaLabel: string, hash?: string) => void
  // Opens another page on this site, such as /services or a sibling service page.
  onOpenPath: (path: string) => void
}

const typeIcons: Record<ServiceType, typeof Video> = { Visit: Video, Test: FlaskConical, Treatment: Syringe }

// The green labels at the bottom of every service page's hero, in this order, each with a small white icon.
// The second one follows the visitor's state: Virginia visitors never see "board certified".
function trustPillsFor(state: 'MD' | 'VA'): Array<{ label: string; Icon: typeof Video }> {
  return [
    { label: 'Low, transparent cost', Icon: CircleDollarSign },
    { label: state === 'VA' ? 'Clinicians licensed in Virginia' : 'Board certified clinicians', Icon: BadgeCheck },
    { label: 'No hidden fees', Icon: ReceiptText },
    { label: 'Care from your home', Icon: House },
  ]
}

function isPlainClick(event: MouseEvent) {
  return !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
}

// The hero is light blue. The sections after it alternate ivory and light blue, and the dark band
// resets the pattern, so two neighbors never share a background whichever sections a page has.
function assignTones(keys: string[]): Record<string, Tone> {
  const tones: Record<string, Tone> = {}
  let previous: Tone = 'sunken'
  for (const key of keys) {
    const tone: Tone = key === 'band' ? 'deep' : previous === 'ivory' ? 'sunken' : 'ivory'
    tones[key] = tone
    previous = tone === 'deep' ? 'sunken' : tone
  }
  return tones
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function ServicePage({ slug, onStart, onOpenPath }: ServicePageProps) {
  const service = serviceBySlug(slug)
  const search = useLocationSearch()
  const [openFaq, setOpenFaq] = useState(0)
  const phone = useClinicPhone()
  const content = contentForState(servicePages[slug], phone.state)
  const trustPills = trustPillsFor(phone.state)

  // Every booking button goes straight to a section of /get-started (the calendar).
  const bookingHref = `${pathWithAdsParams(intakePath, search)}${bookingHash ? `#${bookingHash}` : ''}`
  const tones = assignTones([
    ...(content.honest ? ['honest'] : []),
    'steps',
    ...(content.details ? ['details'] : []),
    'band',
    'fit',
    ...(content.safety ? ['safety'] : []),
    'faq',
    'help',
    'more',
  ])

  function startLink(location: string, label: string) {
    return {
      href: bookingHref,
      'data-cta-location': location,
      onClick: (event: MouseEvent) => {
        if (!isPlainClick(event)) return
        event.preventDefault()
        onStart(location, label, bookingHash)
      },
    }
  }

  function pageLink(path: string) {
    return {
      href: pathWithAdsParams(path, search),
      onClick: (event: MouseEvent) => {
        if (!isPlainClick(event)) return
        event.preventDefault()
        onOpenPath(path)
      },
    }
  }

  function richText(parts: RichText): ReactNode[] {
    return parts.map((part, index) =>
      typeof part === 'string' ? (
        part
      ) : (
        <a key={`${part.slug}-${index}`} {...pageLink(`/services/${part.slug}`)}>
          {part.text}
        </a>
      ),
    )
  }

  const { honest, details, safety } = content
  const moreCare = content.moreCare.flatMap((name) => serviceByName(name) ?? [])

  return (
    <div className="service-page" data-service={slug}>
      <section className="sp-hero">
        <a className="sp-back" {...pageLink('/services')}>
          <ArrowLeft size={18} aria-hidden="true" /> All services
        </a>
        <div className="sp-hero-grid">
          <div className="sp-media" data-fit={service.fit} style={service.frame ? { background: service.frame } : undefined}>
            <img src={service.image} alt={content.imageAlt} width={1000} height={800} fetchPriority="high" decoding="async" />
          </div>
          <div className="sp-hero-copy">
            <p className="eyebrow">{content.eyebrow}</p>
            <h1>{content.title}</h1>
            {content.generic && <p className="sp-generic">{content.generic}</p>}
            <p className="sp-lede">{content.lede}</p>
            <ul className="sp-points">
              {content.highlights.map((point) => (
                <li key={point}>
                  <CheckCircle2 size={22} aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <div className="sp-hero-actions">
              <a className="primary" {...startLink('service_hero', bookLabel)}>
                {bookLabel} <ArrowRight size={20} aria-hidden="true" />
              </a>
              {content.heroSecondaryLabel && (
                <a className="text-link" href="#steps">
                  {content.heroSecondaryLabel}
                </a>
              )}
            </div>
            <p className="sp-price">
              <strong>{capitalize(service.price)}</strong> <span>{priceNote}</span>
            </p>
            <p className="sp-availability">
              <CheckCircle2 size={18} aria-hidden="true" /> {availabilityLine}
            </p>
          </div>
        </div>
        <div className="sp-assurance" role="group" aria-label="Why people choose Local Doctor">
          <ul className="sp-assurance-list">
            {trustPills.map(({ label, Icon }) => (
              <li key={label}>
                <Icon size={20} aria-hidden="true" />
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {honest && (
        <section className={`section sp-${tones.honest}`}>
          <div className="sp-column">
            <div className="honest-card sp-honest">
              <ShieldAlert size={24} aria-hidden="true" />
              <div>
                <h2>{honest.title}</h2>
                <p>{honest.copy}</p>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className={`section sp-${tones.steps}`} id="steps">
        <div className="sp-column">
          <div className="section-intro">
            <p className="eyebrow">{content.steps.eyebrow}</p>
            <h2>{content.steps.title}</h2>
          </div>
          <ol className="sp-steps">
            {content.steps.items.map((item, index) => (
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

      {details && (
        <section className={`section sp-${tones.details}`}>
          <div className="sp-column">
            <div className="section-intro">
              <p className="eyebrow">{details.eyebrow}</p>
              <h2>{details.title}</h2>
              <p>{details.copy}</p>
            </div>
            <dl className="sp-facts">
              {details.rows.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="disclaimer">{details.disclaimer}</p>
            {(details.safetyLink || details.compare) && (
              <div className="sp-links">
                {details.safetyLink && (
                  <a
                    className="text-link"
                    href={details.safetyLink.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${details.safetyLink.label} (opens in a new tab)`}
                  >
                    {details.safetyLink.label} <ExternalLink size={16} aria-hidden="true" />
                  </a>
                )}
                {details.compare && (
                  <a className="text-link" {...pageLink(`/services/${details.compare.slug}`)}>
                    {details.compare.label} <ArrowRight size={16} aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      <section className="section sp-deep sp-band">
        <div className="sp-band-inner">
          <h2>{content.band.title}</h2>
          <div>
            <p>{content.band.copy}</p>
            <a className="accent" {...startLink('service_band', 'Book a visit')}>
              Book a visit
            </a>
          </div>
        </div>
      </section>

      <section className={`section sp-${tones.fit}`}>
        <div className="sp-split">
          <div className="section-intro">
            <p className="eyebrow">{content.fit.eyebrow}</p>
            <h2>{content.fit.title}</h2>
            <p>{content.fit.copy}</p>
          </div>
          <div>
            <ul className="sp-fit-card">
              {content.fit.items.map((item) => (
                <li key={item}>
                  <CheckCircle2 size={22} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="sp-note">{content.fit.note}</p>
          </div>
        </div>
      </section>

      {safety && (
        <section className={`section sp-${tones.safety}`}>
          <div className="sp-column">
            <div className="section-intro">
              <p className="eyebrow">{safety.eyebrow}</p>
              <h2>{safety.title}</h2>
              <p>{safety.copy}</p>
            </div>
            <h3 className="sp-subhead">{safety.screenTitle}</h3>
            <p className="sp-subcopy">{safety.screenCopy}</p>
            <ul className="sp-screen">
              {safety.screen.map((item) => (
                <li key={item}>
                  <ShieldAlert size={20} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <h3 className="sp-subhead">{safety.watchTitle}</h3>
            <ul className="sp-pills">
              {safety.watch.map((symptom) => (
                <li key={symptom}>{symptom}</li>
              ))}
            </ul>
            <p className="sp-note">{safety.note}</p>
          </div>
        </section>
      )}

      <section className={`section sp-faq sp-${tones.faq}`}>
        <div className="sp-column">
          <div className="section-intro">
            <p className="eyebrow">FAQ</p>
            <h2>Frequently asked questions</h2>
          </div>
          <div className="faq-accordion">
            {content.faqs.map((faq, index) => {
              const open = openFaq === index
              const id = `${slug}-faq-${index}`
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
          <p className="sp-note">
            More questions? <a {...pageLink('/faq')}>Browse the full FAQ</a>
          </p>
        </div>
      </section>

      <section className={`section sp-${tones.help}`}>
        <div className="sp-help">
          <h2>Not sure this care is right for you?</h2>
          <p>
            Share what&apos;s been going on and we&apos;ll help you understand the right next step. When you&apos;re ready, we&apos;ll coordinate
            everything and make sure you have clear follow-up on your results.
          </p>
          <div className="sp-callback">
            <CallbackForm headingLevel={3} />
          </div>
          <p className="sp-or">Prefer to pick a time yourself, or to call?</p>
          <div className="sp-actions">
            <a className="secondary" {...startLink('service_help', 'Get started')}>
              Get started <ArrowRight size={20} aria-hidden="true" />
            </a>
            <a className="secondary" href={phone.href}>
              Call {phone.display}
            </a>
          </div>
        </div>
      </section>

      <section className={`section sp-more sp-${tones.more}`}>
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

      <StickyCta
        label="Request a call back"
        href={`#${callbackFormId}`}
        bookText="Call back"
        phone={phone}
        // No anchor: on a phone the hero is over 1300px tall, so a bar that waited for it to scroll away
        // left the whole first half of the page without a way to act. The bar is there from the first
        // paint and steps aside only while the form or the footer is on screen.
        stopSelectors={[`.service-page[data-service="${slug}"] .sp-help`, '.footer']}
      />
    </div>
  )
}
