import { Fragment, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { ArrowRight, BadgeCheck, CheckCircle2, ChevronDown, Info, Phone, ShieldAlert } from 'lucide-react'
import { useClinicPhone } from '../useClinicPhone'
import { isPageEnabled } from '../featureFlags'
import { hrefWithAdsParams, pathWithAdsParams } from '../analytics/googleAdsConfig'
import { useLocationSearch } from '../hydration'
import { StickyCta } from '../StickyCta'
import { CallbackForm } from '../callback/CallbackForm'
import { useAdCopy, useStateWords } from './useAdHeadline'
import { clientState } from './adHeadlines'
import { StateWords } from './StateWords'
import { SignsCarousel } from './SignsCarousel'
import { TypeformBox } from './TypeformEmbed'
import { FaqSection, FitSection, StepsSection } from '../services/sections'
import { cognitiveEvaluationFit, cognitiveEvaluationSteps } from '../services/cognitiveEvaluationSections'
import { alzheimersEvaluationFit, alzheimersEvaluationSteps } from '../services/alzheimersEvaluationSections'
import { contentForState } from '../services/stateCopy'
import { evaluationFaqs } from './evaluationLandingContent'
import { stateFromSlug, type ClinicState } from '../clinicPhones'
import { adCopyConfig, stateWords } from './adHeadlines'
import { PracticeFacts } from './PracticeFacts'
import { TeamRoulette } from '../team/TeamRoulette'
import { evaluationPath, intakePath, landingDestinations, resolveDestination, type CtaDestination } from './destinations'
import {
  landingPages,
  relatedLabels,
  type LandingColumn,
  type LandingFaq as FaqItem,
  type LandingPageContent,
  type LandingSection,
} from './landingContent'
import { isCompactHeroSlug, isMemoryRedesignSlug, type LandingSlug } from './landingMeta'
import '../services/servicePage.css'
import './memoryEvaluation.css'
import './landing.css'
import { heroCtaLabel, redesignHero } from './redesignHero'

function destinationHref(destination: CtaDestination, search: string) {
  if (destination.kind === 'evaluation') return pathWithAdsParams(evaluationPath, search)
  if (destination.kind === 'external') return hrefWithAdsParams(destination.href, search)
  return pathWithAdsParams(intakePath, search)
}

function internalTarget(destination: CtaDestination): CtaTarget {
  return destination.kind === 'evaluation' ? 'evaluation' : 'start'
}

type Tone = 'white' | 'ivory'

export type CtaTarget = 'start' | 'evaluation'

type LandingPageProps = {
  slug: LandingSlug
  // Internal CTAs: record the click and move to /get-started or /evaluation.
  onStart: (target: CtaTarget, ctaLocation: string, ctaLabel: string) => void
  // External CTAs: record the click only. The browser follows the link itself, so the
  // app must not push a /get-started history entry first.
  onTrackCta: (ctaLocation: string, ctaLabel: string) => void
  onOpenPath: (path: string) => void
  // Optional copy that replaces landingPages[slug], used by the /lp/a test variant.
  content?: LandingPageContent
  // The related-pages block links away from the page. Ads landing pages leave it out so each
  // page has one job (Google counts the links on a landing page); the footer still links out.
  showRelated?: boolean
  // False inside the /lp test frame, which has no chatbot launcher to keep clear of.
  chatbotGutter?: boolean
  // The ?h= ad copy also replaces the subhead. The /lp/a test control keeps its subhead so the three
  // test versions differ only in their own design (only the H1 follows ?h= on /lp/b and /lp/c).
  adSubhead?: boolean
  // The "Who you will see" practice facts block. Off on /lp/a so the test control stays as it was.
  showPracticeFacts?: boolean
}

function isPlainClick(event: MouseEvent) {
  return !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
}

export function GetStartedLink({
  destination,
  location,
  label,
  onStart,
  onTrackCta,
  variant = 'primary',
  describedBy,
}: {
  destination: CtaDestination
  location: string
  label: string
  onStart: (target: CtaTarget, ctaLocation: string, ctaLabel: string) => void
  onTrackCta: (ctaLocation: string, ctaLabel: string) => void
  variant?: 'primary' | 'secondary' | 'accent' | 'text'
  describedBy?: string
}) {
  const external = destination.kind === 'external'
  const search = useLocationSearch()
  return (
    <a
      className={variant === 'text' ? 'text-link landing-secondary-link' : variant}
      href={destinationHref(destination, search)}
      data-cta-location={location}
      aria-describedby={describedBy}
      onClick={(event) => {
        if (external) {
          onTrackCta(location, label)
          return
        }
        if (!isPlainClick(event)) return
        event.preventDefault()
        onStart(internalTarget(destination), location, label)
      }}
    >
      {label} <ArrowRight size={variant === 'text' ? 16 : 20} aria-hidden="true" />
    </a>
  )
}

function InternalLink({
  path,
  className,
  onOpenPath,
  children,
}: {
  path: string
  className?: string
  onOpenPath: (path: string) => void
  children: ReactNode
}) {
  return (
    <a
      className={className}
      href={path}
      onClick={(event) => {
        if (!isPlainClick(event)) return
        event.preventDefault()
        onOpenPath(path)
      }}
    >
      {children}
    </a>
  )
}

function PhoneLink({ slug }: { slug: LandingSlug }) {
  const phone = useClinicPhone(slug)
  return (
    <a className="secondary landing-phone" href={phone.href}>
      <Phone size={18} aria-hidden="true" /> Call {phone.display}
    </a>
  )
}

function CheckItems({ items, className, slug, stateWords = false }: { items: string[]; className?: string; slug?: string; stateWords?: boolean }) {
  return (
    <ul className={className}>
      {items.map((item) => (
        <li key={item}>
          {className === 'landing-hero-bullets' ? <BadgeCheck size={22} aria-hidden="true" /> : <CheckCircle2 size={20} aria-hidden="true" />}
          {stateWords ? <StateWords text={item} slug={slug} /> : <span>{item}</span>}
        </li>
      ))}
    </ul>
  )
}

// Hero is ivory, so content sections alternate starting from white. Mid-page CTAs sit outside the rhythm.
function sectionTones(sections: LandingSection[]): { tones: Tone[]; next: Tone } {
  let current: Tone = 'white'
  const tones = sections.map((section) => {
    if (section.kind === 'midCta') return current
    const tone = current
    current = current === 'white' ? 'ivory' : 'white'
    return tone
  })
  return { tones, next: current }
}

export function LandingPage({ slug, onStart, onTrackCta, onOpenPath, content, showRelated = false, chatbotGutter = true, adSubhead = true, showPracticeFacts = true }: LandingPageProps) {
  const page = content ?? landingPages[slug]
  const phone = useClinicPhone(slug)
  const adCopy = useAdCopy({ h1: page.h1, subhead: page.subhead }, slug)
  const h1 = adCopy.h1
  const plainSubhead = useStateWords(page.subhead, slug)
  const subhead = adSubhead ? adCopy.subhead : plainSubhead
  const pageState = stateFromSlug(slug) ?? undefined
  const search = useLocationSearch()
  const destination = resolveDestination(landingDestinations[page.funnel])
  const { tones, next: faqTone } = sectionTones(page.sections)
  const showFacts = showPracticeFacts && page.practiceFacts !== false
  // The memory pages place their own short FAQ among the sections, so the usual one after them is skipped.
  const hasFaqSection = page.sections.some((section) => section.kind === 'faq' || section.kind === 'alzFaq')
  const redesigned = isMemoryRedesignSlug(slug)
  const compact = isCompactHeroSlug(slug)
  // The evaluation-form pages lead with "Get an answer now" and offer booking as a text link, not the appointments note.
  const evaluationHero = redesigned && page.funnel === 'evaluationForm'
  const cta = (location: string, variant?: 'primary' | 'secondary' | 'accent', describedBy?: string, label = page.ctaLabel) => (
    <GetStartedLink
      destination={destination}
      location={location}
      label={label}
      onStart={onStart}
      onTrackCta={onTrackCta}
      variant={variant}
      describedBy={describedBy}
    />
  )

  function renderColumn(column: LandingColumn) {
    return (
      <article className="landing-column" key={column.title}>
        <h3>{column.title}</h3>
        <CheckItems items={column.items} />
        {column.ctaLocation && (
          <div className="landing-column-cta">
            {column.ctaContext && <p>{column.ctaContext}</p>}
            {cta(column.ctaLocation)}
          </div>
        )}
      </article>
    )
  }

  function renderSection(section: LandingSection, index: number) {
    const tone = tones[index]
    const key = `${section.kind}-${index}`

    if (section.kind === 'midCta') {
      const midId = `${slug}-mid-${index}`
      return (
        <section className="landing-mid-cta" key={key}>
          <div>
            <h2 id={`${midId}-title`}>{section.title}</h2>
            <p id={`${midId}-copy`}>{section.copy}</p>
          </div>
          {cta('mid_page', 'accent', `${midId}-title ${midId}-copy`)}
        </section>
      )
    }

    // The memory pages (signs, meetDoctor, fit, faq, typeform) use the same sections as /memory-evaluation
    // (src/services/sections.tsx, SignsCarousel.tsx, TypeformEmbed.tsx), with the same words and styles.
    if (section.kind === 'signs') {
      return (
        <section className={`section ${tone} me-signs-section`} key={key} id={section.id}>
          <div className="sp-wide">
            <div className="section-intro me-centered">
              <h2>{section.title}</h2>
              <p>{section.intro}</p>
            </div>
            <SignsCarousel />
          </div>
        </section>
      )
    }

    if (section.kind === 'meetDoctor') {
      return <StepsSection key={key} steps={{ ...cognitiveEvaluationSteps, eyebrow: '', title: section.title }} toneClass={tone} />
    }

    if (section.kind === 'fit') {
      return <FitSection key={key} fit={{ ...cognitiveEvaluationFit, eyebrow: section.eyebrow, ...(section.copy ? { copy: section.copy } : {}) }} toneClass={tone} />
    }

    if (section.kind === 'faq') {
      // The Virginia wording shows only to Virginia visitors. Answers are on the page only after a tap, so this cannot mismatch the prerender.
      const faqs = page.faqs.map(([question, answer, vaAnswer]) => ({ question, answer: [clientState(slug) === 'VA' && vaAnswer ? vaAnswer : answer] }))
      return (
        <Fragment key={key}>
        <TeamRoulette key="team" toneClass="team-tone-sunken" idPrefix={`${slug}-team`} />
        <FaqSection
          key={key}
          idPrefix={slug}
          faqs={faqs}
          toneClass={tone}
          richText={(parts) => parts.map((part) => (typeof part === 'string' ? part : part.text))}
          initialOpen={-1}
          eyebrow=""
          title={page.faqTitle}
          className="me-faq"
        />
        </Fragment>
      )
    }

    // The Alzheimer's doctor pages: the Alzheimer's evaluation service page's steps, fit card, and FAQs, with
    // Virginia wording on the Virginia page ("neurologist" becomes "clinician", see stateCopy.ts).
    if (section.kind === 'doctors') {
      return (
        <section className={`section ${tone} me-doctors-section`} key={key} id={section.id}>
          <div className="sp-wide">
            <div className="section-intro me-centered">
              <h2>{section.title}</h2>
              <p>{section.intro}</p>
            </div>
            <div className={`landing-cards cols-${section.columns ?? 3}`}>
              {section.items.map((card) => (
                <article key={card.title}>
                  {card.label && <span className="landing-card-label">{card.label}</span>}
                  <h3>{card.title}</h3>
                  <p>{card.copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )
    }

    if (section.kind === 'stepList') {
      return <StepsSection key={key} steps={{ eyebrow: '', title: section.title, items: section.steps }} toneClass={tone} />
    }

    if (section.kind === 'fitList') {
      const { eyebrow, title, copy, items, note } = section
      return <FitSection key={key} fit={{ eyebrow, title, copy, items, note }} toneClass={tone} />
    }

    if (section.kind === 'alzSteps') {
      const steps = contentForState({ ...alzheimersEvaluationSteps, eyebrow: '', title: section.title }, pageState ?? 'MD')
      return <StepsSection key={key} steps={steps} toneClass={tone} />
    }

    if (section.kind === 'alzFit') {
      const fit = contentForState({ ...alzheimersEvaluationFit, eyebrow: section.eyebrow }, pageState ?? 'MD')
      return <FitSection key={key} fit={fit} toneClass={tone} />
    }

    if (section.kind === 'alzFaq') {
      return (
        <Fragment key={key}>
        <TeamRoulette key="team" toneClass="team-tone-sunken" idPrefix={`${slug}-team`} />
        <FaqSection
          key={key}
          idPrefix={slug}
          faqs={evaluationFaqs['alzheimers-evaluation']}
          toneClass={tone}
          richText={(parts) =>
            parts.map((part, partIndex) =>
              typeof part === 'string' ? (
                part
              ) : (
                <InternalLink key={`${part.slug}-${partIndex}`} path={`/services/${part.slug}`} onOpenPath={onOpenPath}>
                  {part.text}
                </InternalLink>
              ),
            )
          }
          initialOpen={-1}
          eyebrow=""
          title="Frequently asked questions"
          className="me-faq"
        />
        </Fragment>
      )
    }

    if (section.kind === 'typeform') {
      return (
        <section className={`section ${tone} me-form-section`} key={key} id={section.id}>
          <div className="sp-wide">
            <div className="section-intro me-centered">
              <h2>{section.title}</h2>
              <p>
                Call/text us at <a href={phone.href}>{phone.display}</a> or fill out the form below and we can reach out to you to help you find
                out.
              </p>
            </div>
            <TypeformBox />
          </div>
        </section>
      )
    }

    if (section.kind === 'callout') {
      const Icon = section.tone === 'urgent' ? ShieldAlert : Info
      return (
        <section className={`section ${tone} compact-section`} key={key} id={section.id}>
          <div className={`landing-callout ${section.tone}`}>
            <Icon size={24} aria-hidden="true" />
            <div>
              <h2>{section.title}</h2>
              <p>{section.copy}</p>
            </div>
          </div>
        </section>
      )
    }

    const headingId = `${slug}-section-${index}`
    return (
      <section className={`section ${tone} compact-section landing-section`} key={key} id={section.id}>
        <div className="section-intro">
          {!redesigned && <p className="eyebrow">{section.eyebrow}</p>}
          <h2 id={headingId}>{section.title}</h2>
          {'intro' in section && section.intro && <p>{section.intro}</p>}
        </div>

        {section.kind === 'cards' && (
          <div className={`landing-cards cols-${section.columns ?? 3}`}>
            {section.items.map((card) => (
              <article key={card.title}>
                {card.label && <span className="landing-card-label">{card.label}</span>}
                <h3>{card.title}</h3>
                <p>{card.copy}</p>
              </article>
            ))}
          </div>
        )}

        {section.kind === 'steps' && (
          <>
            <ol className="landing-steps">
              {section.steps.map((step, stepIndex) => (
                <li key={step.title}>
                  <b aria-hidden="true">{stepIndex + 1}</b>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.copy}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="landing-section-cta">{cta('steps', undefined, headingId)}</div>
          </>
        )}

        {section.kind === 'checklist' && (
          <>
            <CheckItems items={section.items} className="landing-checklist" />
            {section.note && <p className="landing-note">{section.note}</p>}
          </>
        )}

        {section.kind === 'split' && <div className="landing-split">{section.columns.map(renderColumn)}</div>}

        {section.kind === 'providers' && (
          <div className="landing-providers">
            <p>{section.copy}</p>
            {isPageEnabled('contact') && (
              <InternalLink className="secondary" path="/contact" onOpenPath={onOpenPath}>See licensed providers</InternalLink>
            )}
          </div>
        )}
      </section>
    )
  }

  return (
    <div className="landing-page" data-landing={slug} data-hero={redesigned ? 'redesign' : undefined}>
      {redesigned ? (
        <section className={`landing-hero-redesign${compact ? ' landing-hero-compact' : ''}`}>
          <img
            className="landing-hero-photo"
            src="/assets/hero-home-family.webp"
            alt="Four adults laughing together outdoors in front of a stone house"
            width={1289}
            height={855}
            fetchPriority="high"
          />
          <div className="hero-overlay" />
          <div className="landing-hero-content">
            <h1 data-ad-h1="" data-ad-state={pageState}>{h1}</h1>
            <p className="landing-subhead" {...(adSubhead ? { 'data-ad-subhead': '' } : { 'data-ad-words': '' })}>{subhead}</p>
            <CheckItems items={page.heroBullets ?? redesignHero.bullets} className="landing-hero-bullets" slug={slug} stateWords />
            <div className="landing-hero-actions">
              <div className="landing-hero-buttons">
                {cta('hero', 'primary', evaluationHero ? undefined : `${slug}-reassurance`, heroCtaLabel(page))}
                {!evaluationHero && <p className="landing-reassurance landing-appointments" id={`${slug}-reassurance`}>{redesignHero.ctaNote}</p>}
                <PhoneLink slug={slug} />
                {page.secondaryLink && (
                  <div className="landing-hero-book">
                    <GetStartedLink
                      destination={{ kind: 'intake' }}
                      location={page.secondaryLink.location}
                      label={page.secondaryLink.label}
                      onStart={onStart}
                      onTrackCta={onTrackCta}
                      variant="text"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
          <ul className="landing-trust-pills" aria-label="Why people choose Local Doctor">
            {redesignHero.pills.map(({ label, Icon }) => (
              <li key={label}>
                <Icon size={20} aria-hidden="true" />
                <PillLabel text={label} slug={slug} pageState={pageState} />
              </li>
            ))}
          </ul>
        </section>
      ) : (
      <div className="page-hero-band">
        <section className="landing-hero">
          <div className="landing-hero-head">
            <StateWords as="p" className="eyebrow" text={page.eyebrow} slug={slug} />
            <h1 data-ad-h1="" data-ad-state={pageState}>{h1}</h1>
            <p className="landing-subhead" {...(adSubhead ? { 'data-ad-subhead': '' } : { 'data-ad-words': '' })}>{subhead}</p>
          </div>
          <div className="landing-hero-side">
            <div className="landing-hero-form">
              <CallbackForm slug={slug} />
            </div>
            <aside className="landing-facts" aria-labelledby={`${slug}-facts-title`}>
              <StateWords as="strong" id={`${slug}-facts-title`} text={page.facts.title} slug={slug} />
              <CheckItems items={page.facts.items} slug={slug} stateWords />
            </aside>
          </div>
          <div className="landing-hero-body">
            <p className="landing-lede">{page.lede}</p>
            {page.heroNote && <p className="landing-hero-note">{page.heroNote}</p>}
            <div className="landing-hero-actions">
              <div className="landing-hero-buttons">
                {cta('hero', 'secondary', `${slug}-reassurance`)}
                <PhoneLink slug={slug} />
              </div>
              <StateWords as="p" className="landing-reassurance" id={`${slug}-reassurance`} text={page.reassurance} slug={slug} />
              {page.secondaryLink && (
                <GetStartedLink
                  destination={{ kind: 'intake' }}
                  location={page.secondaryLink.location}
                  label={page.secondaryLink.label}
                  onStart={onStart}
                  onTrackCta={onTrackCta}
                  variant="text"
                />
              )}
            </div>
            {page.heroSecondary && (
              <a className="text-link landing-jump" href={page.heroSecondary.href}>
                <StateWords text={page.heroSecondary.label} slug={slug} /> <ArrowRight size={16} aria-hidden="true" />
              </a>
            )}
          </div>
        </section>
      </div>
      )}

      {page.sections.map(renderSection)}

      {showFacts && <PracticeFacts slug={slug} tone={faqTone} onOpenPath={onOpenPath} />}

      {!hasFaqSection && <TeamRoulette toneClass="team-tone-sunken" idPrefix={`${slug}-team`} />}

      {!hasFaqSection && <LandingFaqSection title={page.faqTitle} faqs={page.faqs} showEyebrow={!redesigned} tone={showFacts ? (faqTone === 'white' ? 'ivory' : 'white') : faqTone} />}

      <section className="conversion-panel landing-closing">
        <div>
          <h2 id={`${slug}-closing-title`}>{page.closing.title}</h2>
          <p id={`${slug}-closing-copy`}>{page.closing.copy}</p>
          <p className="landing-safety">
            {destination.kind === 'evaluation'
              ? 'The evaluation form is not a test or a diagnosis. If this is a medical emergency, call 911.'
              : 'Booking a visit is not a diagnosis. If this is a medical emergency, call 911.'}
          </p>
        </div>
        <div className="conversion-actions">
          {cta('closing', undefined, `${slug}-closing-title ${slug}-closing-copy`)}
          <PhoneLink slug={slug} />
        </div>
      </section>

      {showRelated && <section className="section white compact-section landing-related" aria-labelledby={`${slug}-related`}>
        <h2 id={`${slug}-related`}>Related pages</h2>
        <div>
          {page.related.map((related) => (
            <InternalLink key={related} path={`/${related}`} className="landing-related-card" onOpenPath={onOpenPath}>
              <strong>{relatedLabels[related].title}</strong>
              <span>{relatedLabels[related].copy}</span>
            </InternalLink>
          ))}
          {isPageEnabled('how') && (
            <InternalLink path="/how-it-works" className="landing-related-card" onOpenPath={onOpenPath}>
              <strong>How it works</strong>
              <span>The full path from first call to follow-up visit.</span>
            </InternalLink>
          )}
        </div>
      </section>}

      <StickyCta
        phone={phone}
        chatbotGutter={chatbotGutter}
        label={page.ctaLabel}
        href={destinationHref(destination, search)}
        describedBy={evaluationHero ? undefined : `${slug}-reassurance`}
        anchorSelector={`.landing-page[data-landing="${slug}"] ${redesigned ? '.landing-hero-buttons' : '.landing-hero-form'}`}
        stopSelectors={['.landing-hero-actions', '.landing-mid-cta', '.landing-section-cta', '.landing-column-cta', '.me-form-section', '.landing-closing', '.footer']}
        onClick={(event) => {
          if (destination.kind === 'external') {
            onTrackCta('sticky_mobile', page.ctaLabel)
            return
          }
          if (!isPlainClick(event)) return
          event.preventDefault()
          onStart(internalTarget(destination), 'sticky_mobile', page.ctaLabel)
        }}
      />
    </div>
  )
}

// A trust pill with the visitor's state wording (Virginia never says "board-certified"). On a state page
// the prerendered HTML already carries that state's wording, so crawlers and ad review see it too; the
// near-me page has no state of its own and takes the inline script's swap before paint.
function PillLabel({ text, slug, pageState }: { text: string; slug: string; pageState?: ClinicState }) {
  const client = useStateWords(text, slug)
  return (
    <span data-ad-words="">{pageState ? stateWords(adCopyConfig, pageState, text) : client}</span>
  )
}

function LandingFaqSection({ title, faqs, tone, showEyebrow }: { title: string; faqs: FaqItem[]; tone: Tone; showEyebrow: boolean }) {
  const [openIndex, setOpenIndex] = useState(0)

  return (
    <section className={`section ${tone} compact-section landing-faq`}>
      <div className="section-intro">
        {showEyebrow && <p className="eyebrow">FAQ</p>}
        <h2>{title}</h2>
      </div>
      <div className="faq-accordion">
        {faqs.map(([question, answer], index) => {
          const isOpen = openIndex === index
          return (
            <article className={isOpen ? 'open' : ''} key={question}>
              <button type="button" onClick={() => setOpenIndex(isOpen ? -1 : index)} aria-expanded={isOpen}>
                <span>{question}</span>
                <ChevronDown size={18} aria-hidden="true" />
              </button>
              {isOpen && <p>{answer}</p>}
            </article>
          )
        })}
      </div>
    </section>
  )
}
