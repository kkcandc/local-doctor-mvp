import { useEffect, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { ArrowRight, BadgeCheck, CheckCircle2, House, Phone, ReceiptText } from 'lucide-react'
import { pathWithAdsParams } from '../analytics/googleAdsConfig'
import { useLocationSearch } from '../hydration'
import { useClinicPhone } from '../useClinicPhone'
import { StickyCta } from '../StickyCta'
import { bookingHash, servicePages, type RichText } from '../services/servicePages'
import { contentForState } from '../services/stateCopy'
import {
  FaqSection,
  FitSection,
  MoreCareSection,
  StepsSection,
  TrustPills,
  type AnchorProps,
  type TrustPill,
} from '../services/sections'
import { evaluationPath, intakePath, landingDestinations, resolveDestination } from './destinations'
import { landingPages } from './landingContent'
import { evaluationFaqs, isTopicEvaluationSlug, topicNotSureCopy, type EvaluationLandingSlug } from './evaluationLandingContent'
import { GetStartedLink, type CtaTarget } from './LandingPage'
import { SignsCarousel } from './SignsCarousel'
import '../services/servicePage.css'
import './memoryEvaluation.css'

/*
  The paid landing pages at /memory-evaluation, /dementia-evaluation, and /alzheimers-evaluation, which share this
  design. The dementia and Alzheimer's pages differ only in their FAQ (evaluationLandingContent.ts), their More care
  row (the dementia evaluation service page's), and the line under "not sure". It is a short page with one job, sending the visitor to the
  evaluation form (/evaluation): hero, signs of memory and thinking changes, what to expect, who it is for,
  FAQ, a "not sure" form, and more care. The steps, fit, FAQ, and more care sections are the same ones the
  /services/memory-evaluation page shows (src/services/sections.tsx), with the same words
  (servicePages.ts), so the two pages cannot drift apart.

  Unlike the other landing pages it keeps the full site menu, and it does not follow ?h= ad headlines:
  the H1 and subhead have no data-ad-* attributes, so the inline ad copy script leaves them alone.
  The hero claims below ("Free", "top 2%", "over 3,000") were supplied and approved for this page only.
*/

const evaluationLabel = 'Get an answer now'
const heroTitle = 'Is it just aging, or something more?'
const heroSubhead =
  "Occasional forgetfulness is a normal part of life, but ongoing or worsening memory changes are worth talking through with a specialist. If you're thinking about it, it's time to talk about it."
const heroPoints = [
  'Free full evaluation by a cognitive specialist, no frills or obligations',
  'All of our doctors are rigorously vetted and in the top 2% of their field',
  'No insurance or referral needed',
  'Trusted by over 3,000 people just like you',
]
const signsIntro =
  'You may dismiss minor memory and thinking issues at first. These changes could become more common and progress over time and could be due to many reasons. A full evaluation by our specialists will get you tailored guidance on what is best for you.'

// Virginia visitors never see "board certified" (see stateCopy.ts), so that pill follows the visitor's state.
function heroPills(state: 'MD' | 'VA'): TrustPill[] {
  return [
    { label: state === 'VA' ? 'Clinicians licensed in Virginia' : 'Board-certified clinicians', Icon: BadgeCheck },
    { label: 'No surprise bills', Icon: ReceiptText },
    { label: 'Virtual care from your home', Icon: House },
  ]
}

// True once the element is within a screen or so of the viewport (or at once where IntersectionObserver is missing).
// The Typeform iframe is far below the first screen, so it waits for this instead of loading with the page. That
// keeps it off the ad click's first paint, and it only mounts after hydration, when the query params exist.
function useNearViewport<T extends Element>() {
  const ref = useRef<T>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const element = ref.current
    if (!element || typeof IntersectionObserver === 'undefined') {
      setNear(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true)
          observer.disconnect()
        }
      },
      { rootMargin: '800px 0px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [near, ref] as const
}

// Typeform's own embed snippet for the "not sure" form:
//   <div data-tf-live="..."></div><script src="//embed.typeform.com/next/embed.js"></script>
// A script tag inside React markup never runs, so the script is added here once the div is on the page. If it is
// already there (the visitor came back to this page), asking it to scan again picks up the new div.
const typeformFormId = '01M64J1XGXT19BH7GGWPKJ243K'
const typeformScript = '//embed.typeform.com/next/embed.js'

function TypeformEmbed() {
  useEffect(() => {
    const existing = Array.from(document.scripts).find((script) => script.getAttribute('src') === typeformScript)
    if (existing) {
      ;(window as { tf?: { load?: () => void } }).tf?.load?.()
      return
    }
    const script = document.createElement('script')
    script.src = typeformScript
    script.async = true
    document.body.appendChild(script)
  }, [])
  return <div className="me-form-widget" data-tf-live={typeformFormId} />
}

function isPlainClick(event: MouseEvent) {
  return !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
}

type MemoryEvaluationLandingProps = {
  slug: EvaluationLandingSlug
  // Internal CTAs: record the click and move to /evaluation.
  onStart: (target: CtaTarget, ctaLocation: string, ctaLabel: string) => void
  // Records the click and opens the calendar section of /get-started.
  onBook: (ctaLocation: string, ctaLabel: string, hash?: string) => void
  onTrackCta: (ctaLocation: string, ctaLabel: string) => void
  onOpenPath: (path: string) => void
}

export function MemoryEvaluationLanding({ slug, onStart, onBook, onTrackCta, onOpenPath }: MemoryEvaluationLandingProps) {
  const page = landingPages[slug]
  const phone = useClinicPhone(slug)
  const search = useLocationSearch()
  const [formRequested, formRef] = useNearViewport<HTMLDivElement>()
  // Steps and fit are the memory evaluation service page's on all three pages. The dementia and Alzheimer's pages
  // take the dementia evaluation page's More care row and their own FAQ.
  const content = contentForState(servicePages['memory-evaluation'], phone.state)
  const topic = isTopicEvaluationSlug(slug) ? slug : null
  const moreCare = topic ? contentForState(servicePages['dementia-evaluation'], phone.state).moreCare : content.moreCare
  const faqs = topic ? evaluationFaqs[topic] : content.faqs
  const destination = resolveDestination(landingDestinations[page.funnel])
  const evaluationHref = pathWithAdsParams(evaluationPath, search)
  const bookingHref = `${pathWithAdsParams(intakePath, search)}#${bookingHash}`

  function startLink(location: string, label: string): AnchorProps {
    return {
      href: bookingHref,
      'data-cta-location': location,
      onClick: (event) => {
        if (!isPlainClick(event)) return
        event.preventDefault()
        onBook(location, label, bookingHash)
      },
    }
  }

  function pageLink(path: string): AnchorProps {
    return {
      href: pathWithAdsParams(path, search),
      onClick: (event) => {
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

  return (
    <div className="service-page memory-eval" data-landing={slug}>
      <section className="hero me-hero">
        <img
          className="hero-image"
          src="/assets/hero-home-family.webp"
          alt="Four adults laughing together outdoors in front of a stone house"
          width={1289}
          height={855}
          fetchPriority="high"
        />
        <div className="hero-overlay" />
        <div className="hero-content">
          <div className="hero-copy">
            <h1>{heroTitle}</h1>
            <p>{heroSubhead}</p>
            <ul className="sp-points me-hero-points">
              {heroPoints.map((point) => (
                <li key={point}>
                  <CheckCircle2 size={22} aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <div className="me-hero-actions">
              <GetStartedLink
                destination={destination}
                location="hero"
                label={evaluationLabel}
                onStart={onStart}
                onTrackCta={onTrackCta}
              />
              <a className="secondary" href={phone.href}>
                <Phone size={18} aria-hidden="true" /> Call {phone.display}
              </a>
            </div>
            <a className="text-link me-hero-book" {...startLink('hero_book', 'Or book a specialist now')}>
              Or book a specialist now <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
          <TrustPills pills={heroPills(phone.state)} />
        </div>
      </section>

      <section className="section sp-ivory me-signs-section">
        <div className="sp-wide">
          <div className="section-intro me-centered">
            <h2>What are signs of memory &amp; thinking issues?</h2>
            <p>{signsIntro}</p>
          </div>
          <SignsCarousel />
        </div>
      </section>

      <StepsSection steps={content.steps} toneClass="me-white" />
      <FitSection fit={content.fit} toneClass="sp-ivory" />

      <FaqSection
        idPrefix={slug}
        faqs={faqs}
        toneClass="sp-sunken"
        richText={richText}
        initialOpen={-1}
        eyebrow=""
        className="me-faq"
      />

      <section className="section sp-ivory me-form-section">
        <div className="sp-wide">
          <div className="section-intro me-centered">
            <h2>Not sure if this care is right for you?</h2>
            {topic ? (
              <p>
                {topicNotSureCopy.beforePhone}
                <a href={phone.href}>{phone.display}</a>
                {topicNotSureCopy.afterPhone}
              </p>
            ) : (
              <p>
                Call/text us at <a href={phone.href}>{phone.display}</a> or fill out the form below and we can reach out to you to help you
                find out.
              </p>
            )}
          </div>
          <div className="me-form" ref={formRef}>
            {formRequested ? <TypeformEmbed /> : <div className="me-form-widget" />}
          </div>
        </div>
      </section>

      <MoreCareSection names={moreCare} toneClass="sp-sunken" pageLink={pageLink} startLink={startLink} />

      <StickyCta
        phone={phone}
        label={page.ctaLabel}
        href={evaluationHref}
        anchorSelector=".memory-eval .me-hero-actions"
        stopSelectors={['.memory-eval .me-hero-actions', '.memory-eval .me-form-section', '.footer']}
        onClick={(event) => {
          if (!isPlainClick(event)) return
          event.preventDefault()
          onStart('evaluation', 'sticky_mobile', page.ctaLabel)
        }}
      />
    </div>
  )
}
