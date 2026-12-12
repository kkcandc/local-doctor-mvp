import type { MouseEvent, ReactNode } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, ExternalLink, Phone, ShieldAlert } from 'lucide-react'
import { pathWithAdsParams } from '../analytics/googleAdsConfig'
import { costFaqAnswer } from '../faqContent'
import { PracticeFacts } from '../landing/PracticeFacts'
import { useAdCopy } from '../landing/useAdHeadline'
import { useClinicPhone } from '../useClinicPhone'
import { useLocationSearch } from '../hydration'
import { intakePath } from '../landing/destinations'
import { StickyCta } from '../StickyCta'
import { serviceBySlug } from './servicesData'
import { FaqSection, FitSection, MoreCareSection, StepsSection, TrustPills, type Tone } from './sections'
import { trustPillsFor } from './trustPills'
import { contentForState, virginiaText } from './stateCopy'
import { availabilityLine, bookingHash, bookLabel, priceNote, servicePages, type RichText, type ServicePageSlug } from './servicePages'
import { TeamRoulette } from '../team/TeamRoulette'
import './servicePage.css'

/*
  One layout for every individual service (/services/<slug>). The words come from servicePages.ts,
  the name, price, and hero image from the matching card in servicesData.ts, so a card and its page
  can never show different pictures or prices.

  Every booking button goes to /get-started (the scheduler), keeps gclid and utm_* in the link, and
  logs cta_click with its own location: service_hero, service_band, service_help,
  service_more_care, and sticky_mobile for the phone bar.

  The "Not sure this care is right for you?" section has a primary "Check your eligibility" button and
  the clinic phone number. Its id is formSectionId, which the phone bar's "Call back" button scrolls to.
*/

// The anchor the call-back bar scrolls to. It stays "callback", as it was when the call-back form
// was in this section, so links to #callback keep working.
const formSectionId = 'callback'

type ServicePageProps = {
  slug: ServicePageSlug
  // Records the click and moves to /get-started (App.tsx navigate), scrolling to the section whose
  // id is hash when there is one (the shared bookingHash, the calendar).
  onStart: (ctaLocation: string, ctaLabel: string, hash?: string) => void
  // Opens another page on this site, such as /services or a sibling service page.
  onOpenPath: (path: string) => void
}

function isPlainClick(event: MouseEvent) {
  return !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
}

// The hero is light blue. The sections after it alternate ivory and light blue, and the dark band
// resets the pattern, so two neighbors never share a background whichever sections a page has.
// On the treatment pages (treatmentLayout) "At a glance" is white; the section after it alternates
// from it as if it were ivory, so it is light blue.
function assignTones(keys: string[], treatmentLayout: boolean): Record<string, Tone> {
  const tones: Record<string, Tone> = {}
  let previous = 'sunken' as Tone
  for (const key of keys) {
    const tone: Tone =
      key === 'band'
        ? 'deep'
        : treatmentLayout && key === 'details'
          ? 'white'
          : previous === 'ivory' || previous === 'white'
            ? 'sunken'
            : 'ivory'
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
  const phone = useClinicPhone()
  const content = contentForState(servicePages[slug], phone.state)
  const trustPills = trustPillsFor(phone.state, slug)

  // Every booking button goes straight to a section of /get-started (the calendar).
  const bookingHref = `${pathWithAdsParams(intakePath, search)}${bookingHash ? `#${bookingHash}` : ''}`
  const treatmentLayout = Boolean(content.treatmentLayout)
  const adCopy = useAdCopy({ h1: content.title, subhead: content.lede })
  const heroTitle = treatmentLayout ? adCopy.h1 : content.title
  const heroLede = treatmentLayout ? adCopy.subhead : content.lede
  const costVisitLine = phone.state === 'VA' ? virginiaText(costFaqAnswer) : costFaqAnswer
  const tones = assignTones(
    [
      'steps',
      ...(content.details ? ['details'] : []),
      ...(content.iqlik ? ['iqlik'] : []),
      ...(treatmentLayout ? ['fit', 'band', 'coverage'] : ['band', 'fit']),
      ...(content.safety ? ['safety'] : []),
      ...(treatmentLayout ? ['team'] : []),
      'faq',
      'help',
      ...(treatmentLayout ? ['practice'] : []),
      'more',
    ],
    treatmentLayout,
  )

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

  const { details, iqlik, safety } = content
  const heroCta = content.heroCta ?? bookLabel

  // The dark "all your care in one place" band. Treatment pages show it after "who it is for",
  // the others before it.
  const bandLabel = treatmentLayout ? 'Get started' : 'Book a visit'
  const band = (
    <section className="section sp-deep sp-band">
      <div className="sp-band-inner">
        <h2>{content.band.title}</h2>
        <div>
          <p>{content.band.copy}</p>
          <a className="accent" {...startLink('service_band', bandLabel)}>
            {bandLabel}
          </a>
        </div>
      </div>
    </section>
  )

  return (
    <div className="service-page" data-service={slug} data-layout={treatmentLayout ? 'treatment' : undefined}>
      <section className="sp-hero">
        {/* The back link and the category share the top row, flush under the header: the link over the
            image and the category over the heading on a wide screen, side by side on a phone. */}
        <div className="sp-hero-grid">
          <a className="sp-back" {...pageLink('/services')}>
            <ArrowLeft size={18} aria-hidden="true" /> All services
          </a>
          <p className="eyebrow sp-eyebrow">{content.eyebrow}</p>
          <div className="sp-media" data-fit={service.fit} style={service.frame ? { background: service.frame } : undefined}>
            <img src={service.image} alt={content.imageAlt} width={1000} height={800} fetchPriority="high" decoding="async" />
          </div>
          <div className="sp-hero-copy">
            <h1 data-ad-h1={treatmentLayout ? '' : undefined}>{heroTitle}</h1>
            {content.generic && (
              <p className="sp-generic">
                <span>{content.generic}</span>
                {content.genericBadge && <span className="sp-generic-badge">{content.genericBadge}</span>}
              </p>
            )}
            <p className="sp-lede" data-ad-subhead={treatmentLayout ? '' : undefined}>{heroLede}</p>
            <ul className="sp-points">
              {content.highlights.map((point) => (
                <li key={point}>
                  <CheckCircle2 size={22} aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <div className="sp-hero-actions">
              <a className="primary" {...startLink('service_hero', heroCta)}>
                {heroCta} <ArrowRight size={20} aria-hidden="true" />
              </a>
              {content.heroSecondaryLabel && (
                <a className={treatmentLayout ? 'secondary' : 'text-link'} href="#steps">
                  {content.heroSecondaryLabel}
                </a>
              )}
            </div>
            {!treatmentLayout && (
              <>
                <p className="sp-price">
                  <strong>{capitalize(service.price)}</strong> <span>{priceNote}</span>
                </p>
                <p className="sp-availability">
                  <CheckCircle2 size={18} aria-hidden="true" /> {content.availabilityLine ?? availabilityLine}
                </p>
              </>
            )}
          </div>
        </div>
        <TrustPills pills={trustPills} />
      </section>

      <StepsSection steps={content.steps} toneClass={`sp-${tones.steps}`} />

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

      {iqlik && (
        <section className={`section sp-iqlik sp-${tones.iqlik}`} id="iqlik">
          <div className="sp-column">
            <div className="section-intro">
              <p className="eyebrow">{iqlik.eyebrow}</p>
              <h2>{iqlik.title}</h2>
              <p>{iqlik.copy}</p>
            </div>
            <dl className="sp-facts sp-iqlik-facts">
              {iqlik.rows.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="sp-iqlik-support">{iqlik.support}</p>
            <p className="disclaimer">{iqlik.disclaimer}</p>
          </div>
        </section>
      )}

      {!treatmentLayout && band}

      <FitSection fit={content.fit} toneClass={`sp-${tones.fit}`} />

      {treatmentLayout && band}

      {treatmentLayout && (
        <section className={`section sp-coverage sp-${tones.coverage}`} id="coverage">
          <div className="sp-column">
            <div className="section-intro">
              <p className="eyebrow">Insurance &amp; Cost</p>
              <h2>Coverage and cost, before you commit.</h2>
              <p>
                Most patients access care through Medicare, Medicaid, or major health plans (Aetna, CareFirst, Cigna, Kaiser, United, and others).{' '}
                {costVisitLine}
              </p>
              <p>
                Whether we&apos;re in network with your insurance or not, we verify your insurance and eligibility prior to the visit and walk
                through your specific coverage before you commit to anything. Coverage for infusion treatment, labs, and imaging depends on your
                specific plan, clinical criteria, and the sites you use. You will never receive a surprise bill or hidden cost, and you can ask for
                a Good Faith Estimate.
              </p>
            </div>
            <div className="sp-coverage-actions">
              <a className="primary" {...startLink('service_coverage', 'Check your coverage')}>
                Check your coverage <ArrowRight size={20} aria-hidden="true" />
              </a>
              <a className="secondary" href={phone.href}>
                <Phone size={18} aria-hidden="true" /> Call {phone.display}
              </a>
            </div>
          </div>
        </section>
      )}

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

      {treatmentLayout && <TeamRoulette toneClass={`sp-${tones.team}`} idPrefix={`${slug}-team`} />}

      <FaqSection
        idPrefix={slug}
        faqs={content.faqs}
        initialOpen={-1}
        toneClass={`sp-${tones.faq}`}
        richText={richText}
        footer={
          <p className="sp-note">
            More questions? <a {...pageLink('/faq')}>Browse the full FAQ</a>
          </p>
        }
      />

      <section className={`section sp-help sp-${tones.help}`} id={formSectionId}>
        <div className="sp-help-intro">
          <h2>Not sure this care is right for you?</h2>
          <p>
            Share what&apos;s been going on and we&apos;ll help you understand the right next step. When you&apos;re ready, we&apos;ll coordinate
            everything and make sure you have clear follow-up on your results.
          </p>
        </div>
        <div className="sp-help-alt">
          <div className="sp-actions">
            <a className="primary" {...startLink('service_help', 'Check your eligibility')}>
              Check your eligibility <ArrowRight size={20} aria-hidden="true" />
            </a>
            <a className="secondary" href={phone.href}>
              Call {phone.display}
            </a>
          </div>
        </div>
      </section>

      {treatmentLayout && <PracticeFacts idPrefix={slug} toneClass={`sp-${tones.practice}`} onOpenPath={onOpenPath} />}

      <MoreCareSection names={content.moreCare} toneClass={`sp-${tones.more}`} pageLink={pageLink} startLink={startLink} />

      <StickyCta
        {...(slug === 'alzheimers-blood-test'
          ? { label: 'Request a call back', bookText: 'Call back', href: `#${formSectionId}` }
          : {
              label: bookLabel,
              bookText: bookLabel,
              href: bookingHref,
              onClick: startLink('service_sticky', bookLabel).onClick,
              ctaLocation: 'service_sticky',
              bookFirst: true,
            })}
        phone={phone}
        // No anchor: on a phone the hero is over 1300px tall, so a bar that waited for it to scroll away
        // left the whole first half of the page without a way to act. The bar is there from the first
        // paint and steps aside only while the form or the footer is on screen.
        stopSelectors={[`.service-page[data-service="${slug}"] .sp-help`, '.footer']}
      />
    </div>
  )
}
