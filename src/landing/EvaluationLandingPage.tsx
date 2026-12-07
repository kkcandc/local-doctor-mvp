import { useCallback, useEffect, useRef, useState } from 'react'
import type { MouseEvent, ReactNode, TransitionEvent } from 'react'
import {
  ArrowRight,
  BadgeCheck,
  CalendarX,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  House,
  KeyRound,
  MapPin,
  MessageSquare,
  Phone,
  ReceiptText,
  Wallet,
} from 'lucide-react'
import { pathWithAdsParams } from '../analytics/googleAdsConfig'
import { useLocationSearch } from '../hydration'
import { StickyCta } from '../StickyCta'
import { useClinicPhone } from '../useClinicPhone'
import { serviceByName } from '../services/servicesData'
import { bookingHash, servicePages, type RichText } from '../services/servicePages'
import { FaqSection, FitSection, MoreCareSection, StepsSection, type LinkProps } from '../services/serviceSections'
import { evaluationPath, intakePath } from './destinations'
import {
  bookSpecialistLabel,
  evaluationFaqs,
  evaluationHeroLabel,
  evaluationHero,
  notSureSection,
  signsSection,
  type EvaluationLandingSlug,
} from './evaluationLandingContent'
import '../services/servicePage.css'
import './evaluationLanding.css'

/*
  The redesigned /dementia-evaluation and /alzheimers-evaluation pages: standard site header (App.tsx),
  a home-style hero, a short carousel of signs, the Memory evaluation page's "what to expect" and
  "who it is for" sections, a collapsed FAQ, a Typeform "not sure?" section, and the More care row.

  CTAs: the hero button and sticky bar go to the on-site /evaluation form (so starts and submits are
  measured, see EvaluationPage.tsx), "Or book a specialist now" goes to the calendar on /get-started.
  Each logs cta_click through onStart with its own location: hero, hero_book, sticky_mobile.
*/

type Start = (target: 'start' | 'evaluation', ctaLocation: string, ctaLabel: string, hash?: string) => void

type Props = {
  slug: EvaluationLandingSlug
  onStart: Start
  onOpenPath: (path: string) => void
}

const heroPillIcons = [BadgeCheck, ReceiptText, House]

const signIcons = { words: MessageSquare, money: Wallet, calendar: CalendarX, place: MapPin, keys: KeyRound } as const

const memoryPage = servicePages['memory-evaluation']
// The More care row of the dementia evaluation service page, on both landing pages.
const moreCare = servicePages['dementia-evaluation'].moreCare.flatMap((name) => serviceByName(name) ?? [])

function isPlainClick(event: MouseEvent) {
  return !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
}

export function EvaluationLandingPage({ slug, onStart, onOpenPath }: Props) {
  const phone = useClinicPhone(slug)
  const search = useLocationSearch()
  const evaluationHref = pathWithAdsParams(evaluationPath, search)
  const bookHref = `${pathWithAdsParams(intakePath, search)}#${bookingHash}`

  function evaluationLink(location: string, label: string) {
    return {
      href: evaluationHref,
      'data-cta-location': location,
      onClick: (event: MouseEvent) => {
        if (!isPlainClick(event)) return
        event.preventDefault()
        onStart('evaluation', location, label)
      },
    }
  }

  function startLink(location: string, label: string): LinkProps {
    return {
      href: bookHref,
      'data-cta-location': location,
      onClick: (event: MouseEvent) => {
        if (!isPlainClick(event)) return
        event.preventDefault()
        onStart('start', location, label, bookingHash)
      },
    }
  }

  function pageLink(path: string): LinkProps {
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

  return (
    <div className="landing-page evaluation-landing" data-landing={slug}>
      <section className="hero el-hero">
        <img
          className="hero-image el-hero-image"
          src="/assets/hero-home-family.webp"
          alt="Four adults laughing together outdoors in front of a stone house"
          width={1289}
          height={855}
          fetchPriority="high"
        />
        <div className="hero-overlay el-hero-overlay" />
        <div className="hero-content el-hero-content">
          <div className="hero-copy el-hero-copy">
            <h1>{evaluationHero.h1}</h1>
            <p className="el-subhead">{evaluationHero.subhead}</p>
            <ul className="el-bullets">
              {evaluationHero.bullets.map((bullet) => (
                <li key={bullet}>
                  <CheckCircle2 size={22} aria-hidden="true" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
            <div className="el-hero-actions">
              <div className="el-hero-buttons">
                <a className="primary" {...evaluationLink('hero', evaluationHeroLabel)}>
                  {evaluationHeroLabel} <ArrowRight size={20} aria-hidden="true" />
                </a>
                <a className="secondary el-phone" href={phone.href}>
                  <Phone size={18} aria-hidden="true" /> Call {phone.display}
                </a>
              </div>
              <a className="text-link el-book-link" {...startLink('hero_book', bookSpecialistLabel)}>
                {bookSpecialistLabel}
              </a>
            </div>
          </div>
          <ul className="el-pills" aria-label="Why people choose Local Doctor">
            {evaluationHero.pills.map((label, index) => {
              const Icon = heroPillIcons[index]
              return (
                <li key={label}>
                  <Icon size={20} aria-hidden="true" />
                  <span>{label}</span>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      <section className="section sp-ivory el-signs" aria-labelledby={`${slug}-signs-title`}>
        <div className="sp-wide">
          <div className="section-intro el-centered">
            <h2 id={`${slug}-signs-title`}>{signsSection.title}</h2>
            <p>{signsSection.intro}</p>
          </div>
          <SignsCarousel />
        </div>
      </section>

      <StepsSection steps={memoryPage.steps} tone="sunken" />
      <FitSection fit={memoryPage.fit} tone="ivory" />

      <FaqSection
        faqs={evaluationFaqs[slug]}
        idPrefix={slug}
        tone="sunken"
        richText={richText}
        initialOpen={-1}
        showEyebrow={false}
        className="el-faq"
      />

      <section className="section sp-ivory el-not-sure" aria-labelledby={`${slug}-not-sure-title`}>
        <div className="sp-column el-centered">
          <h2 id={`${slug}-not-sure-title`}>{notSureSection.title}</h2>
          <p className="el-not-sure-copy">
            {notSureSection.beforePhone}
            <a href={phone.href}>{phone.display}</a>
            {notSureSection.afterPhone}
          </p>
          <TypeformLiveEmbed id={notSureSection.typeformId} />
        </div>
      </section>

      <MoreCareSection services={moreCare} tone="sunken" pageLink={pageLink} startLink={startLink} />

      <StickyCta
        label={evaluationHeroLabel}
        href={evaluationHref}
        bookText="Start"
        phone={phone}
        anchorSelector={`.evaluation-landing[data-landing="${slug}"] .el-hero-buttons`}
        stopSelectors={['.el-not-sure', '.footer']}
        onClick={(event) => {
          if (!isPlainClick(event)) return
          event.preventDefault()
          onStart('evaluation', 'sticky_mobile', evaluationHeroLabel)
        }}
      />
    </div>
  )
}

const CYCLE_MS = 5000
const VISIBLE = 4

// A row of cards that slides one card at a time on a desktop (4 of the 5 show, then it cycles), with
// previous and next buttons. It pauses while the pointer or focus is on it and does not move for
// visitors who prefer reduced motion. On a phone every card shows, stacked two to a row, with no
// movement (the copies at the end of the track are hidden there).
function SignsCarousel() {
  const cards = signsSection.cards
  const total = cards.length
  const [index, setIndex] = useState(0)
  const [animate, setAnimate] = useState(true)
  const [paused, setPaused] = useState(false)
  const [autoplay, setAutoplay] = useState(false)
  const frame = useRef(0)

  useEffect(() => {
    const wide = window.matchMedia('(min-width: 681px)')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setAutoplay(wide.matches && !still.matches)
    update()
    wide.addEventListener('change', update)
    still.addEventListener('change', update)
    return () => {
      wide.removeEventListener('change', update)
      still.removeEventListener('change', update)
      window.cancelAnimationFrame(frame.current)
    }
  }, [])

  const step = useCallback(
    (direction: 1 | -1) => {
      window.cancelAnimationFrame(frame.current)
      if (direction === -1 && index === 0) {
        // Jump to the matching copy at the end without animating, then slide back one card.
        setAnimate(false)
        setIndex(total)
        frame.current = window.requestAnimationFrame(() => {
          frame.current = window.requestAnimationFrame(() => {
            setAnimate(true)
            setIndex(total - 1)
          })
        })
        return
      }
      setAnimate(true)
      setIndex((current) => current + direction)
    },
    [index, total],
  )

  useEffect(() => {
    if (!autoplay || paused) return
    const timer = window.setInterval(() => step(1), CYCLE_MS)
    return () => window.clearInterval(timer)
  }, [autoplay, paused, step])

  // Past the last real card the track shows the copies; snap back to the start without animating.
  function onTransitionEnd(event: TransitionEvent<HTMLUListElement>) {
    if (event.target !== event.currentTarget || index < total) return
    setAnimate(false)
    setIndex(0)
    frame.current = window.requestAnimationFrame(() => {
      frame.current = window.requestAnimationFrame(() => setAnimate(true))
    })
  }

  const shown = [...cards, ...cards.slice(0, VISIBLE)]
  return (
    <div
      className="el-carousel"
      role="group"
      aria-roledescription="carousel"
      aria-label="Signs of memory and thinking issues"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="el-carousel-window">
        <ul
          className="el-track"
          data-animate={animate ? 'true' : 'false'}
          style={{ ['--el-index' as string]: index }}
          onTransitionEnd={onTransitionEnd}
        >
          {shown.map((card, position) => {
            const Icon = signIcons[card.icon]
            const copy = position >= total
            return (
              <li className="el-sign" key={`${card.icon}-${position}`} aria-hidden={copy || undefined} data-copy={copy ? 'true' : undefined}>
                <span className="el-sign-icon" aria-hidden="true">
                  <Icon size={24} />
                </span>
                <span>{card.text}</span>
              </li>
            )
          })}
        </ul>
      </div>
      <div className="el-carousel-controls">
        <button type="button" onClick={() => step(-1)} aria-label="Previous signs">
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => step(1)} aria-label="Next signs">
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

const TYPEFORM_SCRIPT = 'https://embed.typeform.com/next/embed.js'

declare global {
  interface Window {
    tf?: { load?: () => void }
  }
}

// Typeform's live embed: a div with data-tf-live, filled in by Typeform's embed script. React does
// not run a <script> tag written in JSX, so the script is added here, and only once the section is
// close to the screen, which keeps it off the first paint of a paid landing page.
function TypeformLiveEmbed({ id }: { id: string }) {
  const holder = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = holder.current
    if (!element) return
    function load() {
      const existing = document.querySelector<HTMLScriptElement>(`script[src="${TYPEFORM_SCRIPT}"]`)
      if (existing) {
        // Already on the page (an earlier visit in this session): ask it to look for new embeds.
        window.tf?.load?.()
        return
      }
      const script = document.createElement('script')
      script.src = TYPEFORM_SCRIPT
      script.async = true
      document.body.appendChild(script)
    }
    if (typeof IntersectionObserver === 'undefined') {
      load()
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        load()
      },
      { rootMargin: '600px 0px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="el-typeform" ref={holder}>
      <div data-tf-live={id} />
    </div>
  )
}
