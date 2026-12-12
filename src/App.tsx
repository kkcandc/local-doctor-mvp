import { useEffect, useLayoutEffect, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarClock,
  ChevronDown,
  CheckCircle2,
  Menu,
  Phone,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react'
import { useClinicPhone } from './useClinicPhone'
import {
  ContactPage,
  ConsentPage,
  LegalIdentity,
  ProviderRoster,
  publicEmail,
} from './compliancePages'
import { noteSpaNavigation } from './analytics/googleAds'
import { pathWithAdsParams } from './analytics/googleAdsConfig'
import { noteGaSpaNavigation } from './analytics/googleAnalytics'
import { trackCtaClick as sendCtaClick } from './analytics/tracking'
import { syncChatbot } from './chatbot'
import { useLocationSearch, useMediaQuery } from './hydration'
import { defaultMeta } from './pageMeta'
import { basicPageHead, type PageHead } from './pageHeadBasic'
import { noteEligibilityStarted } from './analytics/posthog'
import { CalendlyEmbed } from './CalendlyEmbed'
import { LegitScriptSeal } from './LegitScriptSeal'
import { LandingPage, type CtaTarget } from './landing/LandingPage'
import { PracticeFacts } from './landing/PracticeFacts'
import { useAdCopy } from './landing/useAdHeadline'
import { isEvaluationLandingSlug } from './landing/evaluationLandingContent'
import { StateWords } from './landing/StateWords'
import { landingPages } from './landing/landingContent'
import { isLandingSlug, isMemoryRedesignSlug } from './landing/landingMeta'
import { landingDestinations, resolveDestination } from './landing/destinations'
import { LpPage } from './lp/LpPage'
import { isLpVariant, servedLpVariant } from './lp/lpVariants'
import { BlogList, BlogPostPage, EvaluationPage, MemoryEvaluationLanding, PatientRightsPage, PrivacyPage, ServicePage, ServicesPage, TermsPage } from './routePages'
import { initialLocation, pathFor, readLocation, routeEnabled, routePaths, type Route, type RouteLocation } from './routes'
import { TrustPills } from './services/sections'
import { isServicePageSlug } from './services/serviceSlugs'
import { virginiaText } from './services/stateCopy'
import { trustPillsFor } from './services/trustPills'
import { StickyCta } from './StickyCta'
import { costFaqAnswer, howFaqItems, imagingFaqAnswer, imagingFaqQuestion, servicesFaqAnswer, servicesFaqQuestion } from './faqContent'
import { TeamRoulette } from './team/TeamRoulette'
import './App.css'

type Navigate = (next: Route, slug?: string, ctaLocation?: string, ctaLabel?: string, hash?: string) => void

const valueProps = [
  {
    title: 'Dementia specialists',
    copy: 'A valued, credible opinion from board-certified neurologists who specialize in dementia and cognitive impairment, not general memory care.',
    icon: BadgeCheck,
  },
  {
    title: 'Visits from home',
    copy: 'The specialist visit happens by video from home in Maryland or Virginia, instead of a trip to an in-person neurologist.',
    icon: CalendarClock,
  },
  {
    title: 'Direct path to treatment',
    copy: 'If you qualify, a direct connection into a national infusion network, not just another referral or paper treatment plan.',
    icon: Building2,
  },
]

const treatmentRows = [
  ['Route', 'IV infusion every two weeks; can transition to a once-weekly at-home injection after 18 months', 'IV infusion every four weeks'],
  ['MRI monitoring', 'Baseline during your workup and before your 3rd, 5th, 7th, and 14th infusions', 'Baseline during your workup and before your 2nd, 3rd, 4th, 7th, and 13th infusions'],
  ['Duration', 'Can stop once amyloid reaches minimal levels on a PET scan', 'Can stop once amyloid reaches minimal levels on a PET scan'],
  ['ARIA risk', 'The ARIA-E risk was 13% vs 2% on placebo; The ARIA-H was 17% vs 9% on placebo', 'The ARIA-E risk was 24% vs 2% on placebo; The ARIA-H was 31% vs 13% on placebo'],
]

const fitChecks = [
  'You are located in Maryland or Virginia.',
  'A family member or care partner can participate in planning when needed.',
  'There is a diagnosis already, or cognitive changes serious enough to justify specialist review.',
  'You are looking for an answer on infusion treatment-readiness, not purely general memory-care advice.',
  'You can complete virtual visits and labs/imaging testing and treatment locally in person, as appropriate.',
]

const safetyChecks = [
  'Medication and anticoagulant review',
  'MRI compatibility and prior imaging review',
  'APOE-informed risk discussion when appropriate',
  'Clear escalation instructions for urgent symptoms',
]

const payerNames = [
  'Aetna',
  'Anthem',
  'Cigna',
  'Humana',
  'Medicare',
  'MultiPlan',
  'TRICARE',
  'UnitedHealthcare',
  'Wellcare',
  'Fidelis Care',
  'WellSense',
  'Community Health Options',
]

const simpleProcess: Array<{ title: string; copy: string; cta?: string }> = [
  {
    title: 'Book visit with a neurologist',
    copy: 'Schedule your appointment now and we\'ll get in touch with you to share more information about your visit and what to expect.',
    cta: 'Book now',
  },
  {
    title: 'Meet neurologist',
    copy: 'A video call with the neurologist to dive into your questions, concerns, and goals. It all leads to clear direction on next steps and if new imaging or bloodwork are needed.',
  },
  {
    title: 'Get a clear answer',
    copy: 'The neurologist uses your results and medical history to provide a clear answer on diagnosis and treatment options.',
  },
  {
    title: 'Start treatment',
    copy: 'Patients who qualify for and opt in to infusion treatment are treated seamlessly at a local infusion center.',
  },
]

// A step shows either a light-blue pill (meta) or, for the booking step, a Book now button (cta).
const journeySteps: Array<{ title: string; meta?: string; cta?: string; points: string[] }> = [
  {
    title: 'Book virtual appointment',
    cta: 'Book now',
    points: [
      "Book a virtual visit with one of our leading neurology specialists. We'll reach out to verify your insurance and eligibility prior to the visit.",
    ],
  },
  {
    title: 'Meet your specialist',
    meta: 'Video visit - 1 hour',
    points: [
      'You and a loved one attend the visit to share your concerns, questions, and provide all information needed for the evaluation by the neurologist including medical history, medications, recent testing, and more.',
      'The neurologist shares their clinical summary and recommended plan of care with you. It may include orders for new tests such as an MRI or PET scan, bloodwork, and genetic testing.',
    ],
  },
  {
    title: 'Get your tests done and review results in a follow up visit',
    meta: 'Local + Virtual',
    points: [
      'If new test orders were placed with your care plan, you schedule appointments with a local imaging center and a lab (Quest or LabCorp) to get them completed.',
      'Your neurologist reviews the test results and a follow up appointment is scheduled for you to discuss them together.',
      'You and a loved one attend the follow up visit to review your results and treatment options with the specialist and align on the path that is best for you.',
    ],
  },
  {
    title: 'Treatment begins',
    meta: 'Local',
    points: [
      'If you\'re a candidate and decide to move forward with infusion treatment, we coordinate it and are with you every step of the way.',
      'We stay in constant touch with you to monitor how things move along and to coordinate the ongoing imaging needed.',
      'If you wish to move forward with other treatments or care, we help you find the best options and provide any referrals needed.',
    ],
  },
]

// An answer is one paragraph (a string) or several. A paragraph can also be a list of parts, where
// a part is plain text or a link to a section of /get-started (hash is the section's id).
type FaqLink = { linkText: string; hash: string }
type FaqParagraph = string | Array<string | FaqLink>
type FaqItem = [question: string, answer: string | FaqParagraph[]]

const faqCategories: { id: string; title: string; items: FaqItem[] }[] = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    items: [
      [servicesFaqQuestion, servicesFaqAnswer],
      ['Who is eligible for services?', [[
        'Adults experiencing cognitive symptoms or with dementia or Alzheimer\'s disease residing in Maryland or Virginia are commonly strong candidates for our program. We will confirm via a short phone call after you ',
        { linkText: 'schedule your visit', hash: 'book' },
        ', before your appointment.',
      ]]],
      ['How soon can I be seen?', [[
        'Availability depends on our neurologists\' schedules. ',
        { linkText: 'Click here', hash: 'book' },
        ' to see current open visit times and pick the one that works best for you.',
      ]]],
      ['How does the eligibility check work?', 'Our eligibility process is simple - we will call you after you schedule your appointment and the call should take 15-30 minutes. Please have the patient\'s insurance details, medication list, and medical history handy to make it go smoother.'],
      ['Do I need a referral from my current doctor?', [[
        'No referral is needed. ',
        { linkText: 'Book your virtual visit here', hash: 'book' },
        ', and we will call you to confirm your eligibility and insurance prior to the appointment.',
      ]]],
      ['What if I already have a diagnosis?', 'If you already have a diagnosis for mild cognitive impairment, dementia, or Alzheimer\'s disease, you may be a strong candidate for our program and it may help us plan your next steps.'],
      ['Can I call on behalf of my spouse, parent, or loved one?', 'Absolutely! We welcome any loved one who wishes to be a part of the process and would prefer that one joins the first visit with the patient.'],
      ['What if I\'m not eligible for services?', 'If you don\'t happen to be eligible for our program yet, we will let you know transparently and why.'],
    ],
  },
  {
    id: 'cost',
    title: 'Cost & Insurance',
    items: [
      ['How much will this cost?', costFaqAnswer],
      ['Which insurance plans are currently accepted?', 'We accept many insurances including Medicare, Medicaid, Aetna, CareFirst, Cigna, Kaiser, and United. If you don\'t see your insurance on this list, we may still accept it and will confirm when we speak with you.'],
    ],
  },
  {
    id: 'visits',
    title: 'Visits & Logistics',
    items: [
      ['How does the first visit with the provider work and how long will it be?', 'You will receive a visit confirmation email and reminders to your contact method of choice, including on the day of the visit, that will have the link to join the video call for the first visit. This visit should last about 1 hour. Please ensure you are in a setting with strong access to Wi-Fi or data service with a device that has video and audio capabilities. It would be valuable and preferable for you to join with a care partner or family member who is involved in your care and day-to-day life so they can help answer any questions during the evaluation by the provider. If you have any other questions about this visit just let us know when you speak to us before the appointment!'],
      ['Will I be seeing an MD or NP?', 'Our neurology specialists are each board-certified and work interchangeably. Appointment matching is subject to your location, availability, and other factors.'],
      ['Is everything virtual or is there any in-person component?', 'The clinical virtual visits happen via a video platform. MRIs, PET Scans, bloodwork, and the infusions themselves happen at in-person facilities of your choice.'],
      ['Where do infusions take place?', 'If treatment is clinically appropriate, infusions take place at a local infusion center that is most convenient for you.'],
      ['What if we only need help with daily caregiving or medication management?', 'Local Doctor is designed to accelerate access to disease-modifying treatments. We partner with services that offer ongoing caregiving-support or general medication-management service who we can refer out to if appropriate. We will work with you to guide you in the best way possible.'],
    ],
  },
  {
    id: 'treatment',
    title: 'Treatment & Safety',
    items: [
      [
        'What is Local Doctor\'s stance on anti-amyloid IV therapies (Leqembi & Kisunla)?',
        [
          'We believe anti-amyloid therapies represent an important advancement in Alzheimer\'s care, with the potential to meaningfully slow disease progression for appropriately selected patients, particularly those in the early stages of the disease. Clinical trials have demonstrated approximately 1/3 slower cognitive and functional decline on certain measures over 18 months compared with placebo. However, these therapies are not cures, benefits vary, and treatment carries real risks, including brain swelling or bleeding.',
          'Our approach is to carefully evaluate each patient\'s clinical eligibility, individual risk factors, and treatment goals. We support treatment when the anticipated benefits reasonably outweigh the risks and the patient, informed of the trade-offs, chooses to proceed. Our goal is to ensure the right patients have access to appropriate therapies at the right time.',
        ],
      ],
      ['What if the patient can\'t have an MRI or takes blood thinners?', 'These may affect your eligibility for infusion treatment, so be sure to bring them up in your conversations with us.'],
      [imagingFaqQuestion, imagingFaqAnswer],
      ['Who do I contact in a medical emergency?', 'Call 911 immediately. Local Doctor provides specialist evaluation and treatment. It does not replace emergency care. After receiving 911 or emergency services, please let us know so that our Neurologist team can stay in the loop, understand your situation, and help however they can.'],
    ],
  },
]

// Evaluation-form landing pages send the header button to /evaluation with that page's primary
// label (Start your evaluation, or Request the blood test). Every other page sends it to the
// scheduler under "Get started". Booking-page buttons, and the link on /evaluation, still say
// "See open visit times".
const seeVisitTimesLabel = 'See open visit times'
const headerGetStartedLabel = 'Get started'

function enabledLinks<T extends readonly [Route, ...unknown[]]>(links: T[]) {
  return links.filter(([route]) => routeEnabled(route))
}

function normalizePath(pathname = window.location.pathname) {
  return pathname.replace(/^\/+|\/+$/g, '')
}

/*
  Set when the middleware served a test variant at an Evaluation URL (src/lp/split.ts): the HTML is
  /lp/<letter> but the address bar keeps the original path. Read once, from the prerendered page,
  before React hydrates. That path keeps rendering the variant, including after back and forward.
*/
type ServedLp = { path: string; location: RouteLocation }
let servedLpCache: ServedLp | null | undefined

function servedLp(): ServedLp | null {
  if (servedLpCache !== undefined) return servedLpCache
  const variant = typeof window === 'undefined' ? null : servedLpVariant()
  servedLpCache = variant ? { path: normalizePath(), location: { route: 'lp', slug: variant } } : null
  return servedLpCache
}

function locationForPath(path: string): RouteLocation {
  const served = servedLp()
  return served && served.path === path ? served.location : readLocation(path)
}

// pathname is set when prerendering. In the browser the app reads window.location.
function App({ pathname }: { pathname?: string }) {
  const [initial] = useState(() => {
    const served = pathname === undefined ? servedLp() : null
    return served ? served.location : initialLocation(normalizePath(pathname))
  })
  const [route, setRoute] = useState<Route>(initial.route)
  const [routeSlug, setRouteSlug] = useState(initial.slug)
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrollRequest, setScrollRequest] = useState(0)

  useEffect(() => {
    function applyPath() {
      const path = normalizePath()
      const lowered = path.toLowerCase()
      if (lowered === 'blog/lecanemab-vs-aducanumab') {
        window.history.replaceState({}, '', '/blog')
      }
      if (
        path === 'pilot-plan' ||
        path.startsWith('pilot-plan/') ||
        lowered === 'leqembi' ||
        lowered.startsWith('leqembi/')
      ) {
        window.history.replaceState({}, '', '/')
      }
      if (path === 'privacy' && window.location.hash === '#notice') {
        window.history.replaceState({}, '', '/patient-rights#notice-of-privacy-practices')
      }
      let next = locationForPath(normalizePath())
      if (!routeEnabled(next.route)) {
        window.history.replaceState({}, '', '/')
        next = { route: 'home', slug: '' }
      }
      setRoute(next.route)
      setRouteSlug(next.slug)
      setMenuOpen(false)
    }

    applyPath()
    window.addEventListener('popstate', applyPath)
    return () => window.removeEventListener('popstate', applyPath)
  }, [])

  useLayoutEffect(() => {
    document.body.classList.toggle('menu-open', menuOpen)
    return () => document.body.classList.remove('menu-open')
  }, [menuOpen])

  // Scroll after the new route has rendered and the menu's overflow lock is released;
  // scrolling inside the click handler runs against the old page and gets clamped to the footer.
  useLayoutEffect(() => {
    if (scrollRequest === 0) return
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [scrollRequest])

  usePageMeta(route, routeSlug)

  useEffect(() => {
    noteSpaNavigation(window.location.pathname)
  }, [route, routeSlug])

  useEffect(() => {
    noteGaSpaNavigation(window.location.pathname)
  }, [route, routeSlug])

  useEffect(() => {
    syncChatbot(window.location.pathname)
  }, [route, routeSlug])

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '')
    if (!hash) return
    document.getElementById(hash)?.scrollIntoView()
  }, [route])

  function trackCtaClick(ctaLocation?: string, ctaLabel?: string, destinationPath?: string) {
    noteEligibilityStarted(window.location.pathname, ctaLocation)
    sendCtaClick(ctaLocation, ctaLabel, destinationPath)
  }

  function navigate(next: Route, slug = '', ctaLocation?: string, ctaLabel?: string, hash = '') {
    if (!routeEnabled(next)) {
      next = 'home'
      slug = ''
      hash = ''
    }
    if (next === 'start' || next === 'evaluation') trackCtaClick(ctaLocation, ctaLabel, routePaths[next])
    const path = pathFor({ route: next, slug })
    // Keep gclid and utm_* across SPA navigations so Ads can attribute the visit and
    // Typeform can read them on /get-started. Contact and health params stay dropped.
    // An optional hash (for example #book) is added after the params. The hash effect above
    // scrolls to that element once the new page has rendered.
    const nextUrl = `${pathWithAdsParams(path, window.location.search)}${hash ? `#${hash}` : ''}`
    setRoute(next)
    setRouteSlug(next === 'blogPost' || next === 'landing' || next === 'service' || next === 'lp' ? slug : '')
    setMenuOpen(false)
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.pushState({}, '', nextUrl)
    }
    setScrollRequest((count) => count + 1)
  }

  // Opens a path on this site (for example /services/leqembi) as an in-app navigation.
  function openPath(path: string) {
    const next = readLocation(path.replace(/^\/+|\/+$/g, ''))
    navigate(next.route, next.slug)
  }

  // Landing page test variants have their own minimal header and footer and no site navigation.
  if (route === 'lp' && isLpVariant(routeSlug)) {
    return (
      <main>
        <LpPage
          key={routeSlug}
          variant={routeSlug}
          onStart={(target: CtaTarget, ctaLocation, ctaLabel) => navigate(target, '', ctaLocation, ctaLabel)}
          onTrackCta={trackCtaClick}
          onOpenPath={openPath}
        />
      </main>
    )
  }

  return (
    <main>
      <Header route={route} routeSlug={routeSlug} menuOpen={menuOpen} onToggleMenu={() => setMenuOpen((open) => !open)} onNavigate={navigate} />
      {route === 'home' && <HomePage onNavigate={navigate} />}
      {route === 'services' && (
        <ServicesPage onStart={(ctaLocation, ctaLabel) => navigate('start', '', ctaLocation, ctaLabel)} onOpenPath={openPath} />
      )}
      {route === 'service' && isServicePageSlug(routeSlug) && (
        <ServicePage
          key={routeSlug}
          slug={routeSlug}
          onStart={(ctaLocation, ctaLabel, hash) => navigate('start', '', ctaLocation, ctaLabel, hash)}
          onOpenPath={openPath}
        />
      )}
      {route === 'treatments' && <TreatmentsPage onNavigate={navigate} onOpenPath={openPath} />}
      {route === 'how' && <HowPage onNavigate={navigate} />}
      {route === 'about' && <AboutPage onNavigate={navigate} />}
      {route === 'start' && <StartPage />}
      {route === 'evaluation' && (
        <EvaluationPage onBookVisit={(hash) => navigate('start', '', 'evaluation_secondary', seeVisitTimesLabel, hash)} />
      )}
      {route === 'faq' && <FaqPage onNavigate={navigate} />}
      {route === 'blog' && <BlogPage onNavigate={navigate} />}
      {route === 'blogPost' && <BlogPostPage slug={routeSlug} onNavigate={navigate} />}
      {route === 'refer' && <ReferPage onNavigate={navigate} />}
      {route === 'privacy' && <PrivacyPage />}
      {route === 'terms' && <TermsPage />}
      {route === 'patientRights' && <PatientRightsPage />}
      {route === 'consent' && <ConsentPage />}
      {route === 'contact' && <ContactPage />}
      {route === 'landing' && isEvaluationLandingSlug(routeSlug) && (
        <MemoryEvaluationLanding
          key={routeSlug}
          slug={routeSlug}
          onStart={(target: CtaTarget, ctaLocation, ctaLabel) => navigate(target, '', ctaLocation, ctaLabel)}
          onBook={(ctaLocation, ctaLabel, hash) => navigate('start', '', ctaLocation, ctaLabel, hash)}
          onTrackCta={trackCtaClick}
          onOpenPath={openPath}
        />
      )}
      {route === 'landing' && !isEvaluationLandingSlug(routeSlug) && isLandingSlug(routeSlug) && (
        <LandingPage
          key={routeSlug}
          slug={routeSlug}
          onStart={(target: CtaTarget, ctaLocation, ctaLabel) => navigate(target, '', ctaLocation, ctaLabel)}
          onTrackCta={trackCtaClick}
          onOpenPath={openPath}
        />
      )}
      <Footer route={route} routeSlug={routeSlug} onNavigate={navigate} />
    </main>
  )
}

function BrandLink({ variant = 'color', onNavigate }: { variant?: 'color' | 'reverse'; onNavigate: Navigate }) {
  const src = variant === 'reverse' ? '/assets/brand/local-doctor-logo-reverse.svg' : '/assets/brand/local-doctor-logo.svg'

  return (
    <a
      className="brand-link"
      href="/"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
        event.preventDefault()
        onNavigate('home')
      }}
    >
      <img src={src} alt="Local Doctor home" width={1337} height={270} />
    </a>
  )
}

function Header({
  route,
  routeSlug,
  menuOpen,
  onToggleMenu,
  onNavigate,
}: {
  route: Route
  routeSlug: string
  menuOpen: boolean
  onToggleMenu: () => void
  onNavigate: Navigate
}) {
  const landingPage = route === 'landing' && isLandingSlug(routeSlug) ? landingPages[routeSlug] : null
  const phone = useClinicPhone(route === 'landing' ? routeSlug : undefined)
  // The header button follows the page's funnel destination (src/landing/destinations.ts).
  const headerTarget = landingPage && resolveDestination(landingDestinations[landingPage.funnel]).kind === 'evaluation'
    ? ('evaluation' as const)
    : ('start' as const)
  const headerCta = landingPage?.funnel === 'evaluationForm'
    ? { target: headerTarget, label: landingPage.ctaLabel }
    : { target: 'start' as const, label: headerGetStartedLabel }
  const navItems = enabledLinks<[Route, string]>([
    ['how', 'How it works'],
    ['services', 'Services'],
    ['treatments', 'Treatments'],
  ])
  const aboutItems = enabledLinks<[Route, string]>([
    ['about', 'Meet the Team'],
    ['blog', 'Blog'],
    ['faq', 'FAQs'],
  ])
  const aboutActive = route === 'about' || route === 'blog' || route === 'blogPost' || route === 'faq'
  // Ads landing pages keep the header to the logo, the phone, and the page's own button, so the
  // page has one job. Google counts the links on a landing page; the footer still links out.
  // The memory and Alzheimer's doctor pages use the standard site navigation instead. The three evaluation
  // pages (memory, dementia, Alzheimer's) are the other exception: they keep the full site menu.
  const minimal = route === 'landing' && !isEvaluationLandingSlug(routeSlug) && !isMemoryRedesignSlug(routeSlug)

  return (
    <header className={minimal ? 'site-header site-header-minimal' : 'site-header'}>
      <div className="header-inner">
        <BrandLink onNavigate={onNavigate} />
        {!minimal && <nav className="desktop-nav" aria-label="Main navigation">
          {navItems.map(([itemRoute, label]) => (
            <button className={route === itemRoute || (route === 'service' && itemRoute === 'services') ? 'active' : ''} key={itemRoute} type="button" onClick={() => onNavigate(itemRoute)}>
              {label}
            </button>
          ))}
          {aboutItems.length > 0 && (
            <div className="nav-dropdown">
              <button className={aboutActive ? 'active' : ''} type="button" aria-haspopup="true">
                About
              </button>
              <div>
                {aboutItems.map(([itemRoute, label]) => (
                  <button key={itemRoute} type="button" onClick={() => onNavigate(itemRoute)}>{label}</button>
                ))}
              </div>
            </div>
          )}
        </nav>}
        <div className="header-actions">
          <a className="header-phone" href={phone.href}>{phone.display}</a>
          <button className="header-cta" type="button" onClick={() => onNavigate(headerCta.target, '', 'header', headerCta.label)}>
            {headerCta.label}
          </button>
        </div>
        <a className="header-phone-mobile" href={phone.href}>{phone.display}</a>
        {!minimal && <button
          className="menu-button"
          type="button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={onToggleMenu}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>}
      </div>
      {menuOpen && !minimal && (
        <nav className="mobile-nav" aria-label="Mobile navigation">
          {navItems.map(([itemRoute, label]) => (
            <button key={itemRoute} type="button" onClick={() => onNavigate(itemRoute)}>
              {label}
            </button>
          ))}
          {aboutItems.length > 0 && <span className="mobile-nav-label">About</span>}
          {aboutItems.map(([itemRoute, label]) => (
            <button className="mobile-nav-sub" key={itemRoute} type="button" onClick={() => onNavigate(itemRoute)}>
              {label}
            </button>
          ))}
          <a className="mobile-nav-phone" href={phone.href}>
            <span className="mobile-nav-phone-label">Call or text</span> {phone.display}
          </a>
          <button type="button" onClick={() => onNavigate(headerCta.target, '', 'header', headerCta.label)}>{headerCta.label}</button>
        </nav>
      )}
    </header>
  )
}

function HomePage({ onNavigate }: { onNavigate: Navigate }) {
  const search = useLocationSearch()

  return (
    <>
      <section className="hero">
        <img className="hero-image" src="/assets/hero-home-family.webp" alt="Four adults laughing together outdoors in front of a stone house" width={1289} height={855} fetchPriority="high" />
        <div className="hero-overlay" />
        <div className="hero-content">
          <div className="hero-copy">
            <h1>Get specialist care and treatment for changes in <em>memory and thinking</em></h1>
            <p>
              Your path to better care starts here. With neurologists who care and tailor treatment to your specific needs.
            </p>
            <div className="hero-actions">
              <button className="primary" type="button" onClick={() => onNavigate('start', '', 'hero', 'Speak with a neurologist', 'book')}>Speak with a neurologist</button>
              {routeEnabled('how') && <button className="secondary" type="button" onClick={() => onNavigate('how')}>Learn more</button>}
            </div>
            <div className="trust-note"><span /> Backed by a national infusion network and a focused treatment-readiness pathway.</div>
          </div>
        </div>
      </section>

      <section className="stat-band">
        <Metric value="3.5 years" label="average gap between first symptoms and diagnosis of Alzheimer's" />
        <Metric value="6-9 months" label="typical wait for a new patient visit with a neurologist in most areas" />
        <Metric tone="light" value="From home" label="Video visits with a board-certified neurologist from the comfort of your home" />
        <Metric tone="light" value="1,500+" label="patients treated successfully by our infusion network" />
      </section>

      <section className="section ivory compact-section">
        <SectionIntro eyebrow="Why Local Doctor" title="We're designed around one goal: a clear, credible answer on treatment options." />
        <div className="value-grid">
          {valueProps.map((prop) => {
            const Icon = prop.icon
            return (
              <article className="value-card" key={prop.title}>
                <span><Icon size={24} /></span>
                <h3>{prop.title}</h3>
                <p>{prop.copy}</p>
              </article>
            )
          })}
        </div>
      </section>

      <InsuranceStrip
        tone="blue"
        title="We accept Medicare, Medicaid, and most major health plans"
        copy="Whether we're in network with your insurance or not, we're committed to financial transparency and we do whatever is in our control to minimize your costs. No surprise bills or hidden costs."
      />

      <section className="section white compact-section">
        <div className="section-row">
          <SectionIntro eyebrow="How it works" title="Real treatment in 4 easy steps" />
          {routeEnabled('how') && <button className="text-link" type="button" onClick={() => onNavigate('how')}>See the full process <ArrowRight size={16} /></button>}
        </div>
        <ProcessGrid onNavigate={onNavigate} />
      </section>

      <TeamRoulette toneClass="team-tone-sunken" idPrefix="home-team" />

      <section className="section ivory compact-section">
        <TreatmentPreview onNavigate={onNavigate} />
      </section>

      <ConversionPanel
        onNavigate={onNavigate}
        eyebrow="Ready to make a step towards better memory care?"
        title="Book a video visit with a board-certified neurologist."
        copy="Our neurologists specialize in cognitive impairment and can help you understand your treatment options. Insurance accepted, including Medicare."
        ctaLabel="Book now"
      />
      <StickyCta
        label="Get Started"
        href={pathWithAdsParams(routePaths.start, search)}
        anchorSelector=".hero .hero-actions"
        stopSelectors={['.conversion-panel', '.footer']}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
          event.preventDefault()
          onNavigate('start', '', 'sticky_mobile', 'Get Started')
        }}
      />
    </>
  )
}

const treatmentProcess: Array<{ title: string; copy: string; cta?: string }> = [
  {
    title: 'Book a virtual visit',
    copy: "Schedule a video visit with one of our leading neurology specialists. We'll reach out to verify your insurance and eligibility prior to the visit.",
    cta: 'Book now',
  },
  {
    title: 'Meet your specialist',
    copy: 'Talk through symptoms, medical history, and medications by video. Your specialist orders any needed tests, such as a brain MRI, bloodwork, or PET scan.',
  },
  {
    title: 'Confirm eligibility',
    copy: 'Complete tests at a local lab (Quest or LabCorp) and imaging center, then review results together to confirm whether Leqembi or Kisunla is right for you.',
  },
  {
    title: 'Coordinate local infusions',
    copy: 'If you qualify and choose to move forward, we coordinate your local infusion center and ongoing safety MRIs every step of the way.',
  },
]

function TreatmentsPage({ onNavigate, onOpenPath }: { onNavigate: Navigate; onOpenPath: (path: string) => void }) {
  const phone = useClinicPhone()
  const search = useLocationSearch()
  const adCopy = useAdCopy({
    h1: 'FDA-approved treatments: Leqembi and Kisunla infusions',
    subhead:
      "Leqembi (lecanemab) and Kisunla (donanemab) are FDA-approved infusion treatments shown to slow early Alzheimer's disease, not just manage symptoms. Start with a virtual evaluation to confirm eligibility, check your insurance coverage, and coordinate local infusions if you qualify.",
  })
  const bookingHref = `${pathWithAdsParams(routePaths.start, search)}#book`
  const isVirginia = phone.state === 'VA'
  const costVisitLine = isVirginia ? virginiaText(costFaqAnswer) : costFaqAnswer

  return (
    <>
      <section className="treatment-hero">
        <div className="treatment-hero-grid">
          <div>
            <p className="eyebrow">Alzheimer&apos;s infusion treatments</p>
            <h1 data-ad-h1="">{adCopy.h1}</h1>
            <p data-ad-subhead="">{adCopy.subhead}</p>
            <div className="treatment-hero-actions">
              <button className="primary" type="button" onClick={() => onNavigate('start', '', 'hero', 'Get started', 'book')}>
                Get started <ArrowRight size={20} />
              </button>
              <a className="secondary" href={phone.href}>
                <Phone size={18} aria-hidden="true" /> Call {phone.display}
              </a>
            </div>
          </div>
          <img src="/assets/services/treatments.webp" alt="An older woman and her adult daughter holding hands at home" width={1600} height={1200} fetchPriority="high" />
        </div>
        <TrustPills pills={trustPillsFor(phone.state)} />
      </section>
      <section className="section white drug-info-section">
        <SectionIntro eyebrow="Drug information" title="Leqembi and Kisunla, side by side." />
        <TreatmentComparison />
        <div className="treatment-compare-actions">
          <button className="primary" type="button" onClick={() => onNavigate('start', '', 'treatment_compare', 'Book now', 'book')}>
            Book now <ArrowRight size={20} />
          </button>
          <a
            className="text-link"
            href={pathWithAdsParams('/services/leqembi', search)}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
              event.preventDefault()
              onOpenPath('/services/leqembi')
            }}
          >
            Explore Leqembi (lecanemab) <ArrowRight size={16} aria-hidden="true" />
          </a>
          <a
            className="text-link"
            href={pathWithAdsParams('/services/kisunla', search)}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
              event.preventDefault()
              onOpenPath('/services/kisunla')
            }}
          >
            Explore Kisunla (donanemab) <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
        <div className="disclaimer">
          This information is from the primary trials performed with these medications and the pharmaceutical manufacturers directly. Most ARIA in the trials was asymptomatic and found on routine MRI, with the caveat that these were separate trials, not a head-to-head comparison. Prescribing information, monitoring schedules, and payer rules can change. This comparison is general information, not a recommendation.
        </div>
        <HonestCard isVirginia={isVirginia} />
      </section>
      <section className="section ivory compact-section" id="steps">
        <SectionIntro
          eyebrow="What to expect"
          title="From evaluation to local infusion"
          copy="An evaluation confirms whether an anti-amyloid infusion is clinically appropriate before anything starts."
        />
        <div className="process-grid">
          {treatmentProcess.map(({ title, copy, cta }, index) => (
            <article key={title}>
              <div>
                <b>{index + 1}</b>
                {index < treatmentProcess.length - 1 && <span />}
              </div>
              <h3>{title}</h3>
              <p>{isVirginia ? virginiaText(copy) : copy}</p>
              {cta && (
                <button className="primary process-cta" type="button" onClick={() => onNavigate('start', '', 'treatment_steps', cta, 'book')}>
                  {cta}
                </button>
              )}
            </article>
          ))}
        </div>
      </section>
      <section className="section white cost-band compact-section" id="coverage">
        <div>
          <p className="eyebrow">Insurance &amp; Cost</p>
          <h2>Coverage and cost, before you commit.</h2>
          <p>
            Most patients access care through Medicare, Medicaid, or major health plans (Aetna, CareFirst, Cigna, Kaiser, United, and others).{' '}
            {costVisitLine}
          </p>
          <p className="treatment-cost-more">
            Whether we&apos;re in network with your insurance or not, we verify your insurance and eligibility prior to the visit and walk through
            your specific coverage before you commit to anything. Coverage for infusion treatment, labs, and imaging depends on your specific plan,
            clinical criteria, and the sites you use. You will never receive a surprise bill or hidden cost, and you can ask for a Good Faith Estimate.
          </p>
          <div className="treatment-cost-actions">
            <button className="primary" type="button" onClick={() => onNavigate('start', '', 'treatment_cost', 'Check your coverage', 'book')}>
              Check your coverage <ArrowRight size={20} />
            </button>
            <a className="secondary" href={phone.href}>
              <Phone size={18} aria-hidden="true" /> Call {phone.display}
            </a>
          </div>
        </div>
      </section>
      <section className="section ivory fit-section">
        <SectionIntro eyebrow="Safety" title="The safety screen is part of the evaluation, not an afterthought." copy="Risks and monitoring are reviewed before any treatment decision. Urgent symptoms belong with emergency care." />
        <div className="safety-grid">
          {safetyChecks.map((item) => (
            <article key={item}>
              <ShieldAlert size={20} />
              <span>{item}</span>
            </article>
          ))}
        </div>
      </section>
      <QualificationSection tone="white" />
      <PracticeFacts idPrefix="treatments" tone="ivory" onOpenPath={onOpenPath} />
      <ConversionPanel
        onNavigate={onNavigate}
        eyebrow=""
        title={isVirginia ? 'Ready to meet with a specialist?' : 'Ready to meet with a Neurologist?'}
        copy={
          isVirginia
            ? 'Book a video visit with a clinician licensed in Virginia. Insurance accepted, including Medicare.'
            : 'Book a video visit with a board-certified neurologist. Insurance accepted, including Medicare.'
        }
        ctaLabel="Book now"
        secondaryLabel="See how it works"
        secondaryRoute="how"
        compact
      />
      <StickyCta
        label="Book now"
        bookText="Book now"
        href={bookingHref}
        phone={phone}
        ctaLocation="sticky_mobile"
        bookFirst
        stopSelectors={['.conversion-panel', '.footer']}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
          event.preventDefault()
          onNavigate('start', '', 'sticky_mobile', 'Book now', 'book')
        }}
      />
    </>
  )
}

function HowPage({ onNavigate }: { onNavigate: Navigate }) {
  return (
    <>
      <PageHero
        eyebrow="How it works"
        title="A clear path you can trust from first concern to treatment"
        copy="Our trusted team of neurologists and specialists have over 20 years of experience in treating Alzheimer's disease, dementia, and mild cognitive impairment. We can help you understand what you might be facing and your best options going forward."
        icon={<CalendarClock size={38} />}
        aside={{ title: 'Family and loved ones', text: 'Our preference is for loved ones to join the virtual provider visits and be a part of the process.' }}
        onPrimary={() => onNavigate('start', '', 'hero', 'Book now')}
        primaryLabel="Book now"
        wideCopy
        hideAsideOnMobile
      />
      <section className="section white compact-section">
        <div className="journey-list">
          {journeySteps.map((step, index) => (
            <article key={step.title} className="journey-step">
              <b>{index + 1}</b>
              <div>
                <div className="journey-heading">
                  <h3>{step.title}</h3>
                  {step.cta ? (
                    <button className="primary journey-cta" type="button" onClick={() => onNavigate('start', '', 'journey_step', step.cta)}>
                      {step.cta}
                    </button>
                  ) : (
                    <span>{step.meta}</span>
                  )}
                </div>
                <div className="journey-points">
                  {step.points.map((point) => (
                    <p key={point}>
                      <CheckCircle2 size={20} />
                      <span>{point}</span>
                    </p>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="section ivory cost-band compact-section">
        <div>
          <p className="eyebrow">Insurance & Cost</p>
          <h2>What this costs you, honestly.</h2>
          <p>Most patients access care through Medicare, Medicaid, or major health plans (Aetna, Cigna, United, Kaiser, etc.). Coverage for our virtual visits and treatment depends on your specific plan but we do whatever is in our control to minimize your costs. Whether we&apos;re in network with your insurance or not, we will walk through your specific coverage before you commit to anything and you will never receive a surprise bill or hidden cost.</p>
        </div>
      </section>
      <section className="section white mini-faq-section compact-section">
        <SectionIntro eyebrow="FAQ" title="Questions you might have." />
        <div className="mini-faq-list">
          {howFaqItems.map(([question, answer]) => (
            <details key={question}>
              <summary><h3>{question}</h3></summary>
              {answer.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </details>
          ))}
        </div>
      </section>
      <ConversionPanel onNavigate={onNavigate} eyebrow="" title="Speak with a leading neurology specialist" copy="Book a video visit with a board-certified neurologist." ctaLabel="Book now" secondaryLabel="See treatments" secondaryRoute="treatments" compact tall />
    </>
  )
}

function AboutPage({ onNavigate }: { onNavigate: Navigate }) {
  return (
    <>
      <PageHero
        eyebrow="Care model"
        title="A specialist evaluation built around getting you an answer"
        copy="Local Doctor is a virtual Alzheimer's specialty clinic, supported by navigators, diagnostic partners, prescribing clinicians, and Local Infusion's local treatment network."
        icon={<UsersRound size={38} />}
        onPrimary={() => onNavigate('start', '', 'hero', 'Get Started')}
        primaryLabel="Get Started"
      />
      <section className="section white">
        <SectionIntro eyebrow="Care team roles" title="The clinic is coordinated, not a directory of disconnected appointments." />
        <div className="team-grid">
          {[
            ['Navigator', 'Coordinates benefits, records, diagnostic orders, scheduling, prior authorization, and handoff.'],
            ['Intake coordinator', 'Follows up on missing information, caregiver context, MRI compatibility, and scheduling constraints.'],
            ['Virtual clinician', 'Reviews history, orders and interprets workup, discusses risks, and determines next clinical steps.'],
            ['Central reader', 'Supports consistent MRI review for ARIA and microhemorrhage interpretation.'],
          ].map(([role, copy]) => (
            <article className="team-card" key={role}>
              <UserRound size={24} />
              <h3>{role}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="section ivory" id="company">
        <SectionIntro
          eyebrow="Company"
          title="Who operates Local Doctor."
          copy="The legal name, the practice that provides clinical care, physical address, phone, and the state where a patient may be seen are listed here."
        />
        <LegalIdentity />
      </section>
      <section className="section white" id="providers">
        <SectionIntro
          eyebrow="Licensed providers"
          title="Clinicians who may see patients."
          copy="A virtual visit is available only when the clinician is licensed in the state where the patient is located during the visit."
        />
        <ProviderRoster />
      </section>
      <ConversionPanel onNavigate={onNavigate} />
    </>
  )
}

const startPhoto = { src: '/assets/hero-get-started.jpg', alt: 'Three generations of a family sitting together on a lakeside dock' }
const COMPACT_QUERY = '(max-width: 980px)'

function StartPage() {
  // On a phone the hero is short, the scheduler comes right after it, and the photo sits below.
  // The prerendered HTML cannot know the viewport (compact is null), so it carries both photos
  // and CSS at the same breakpoint hides the one that does not apply until the app takes over.
  const compact = useMediaQuery(COMPACT_QUERY)
  const phone = useClinicPhone()

  return (
    <div className="start-page">
      <PageHero
        eyebrow="Get started"
        title="Book a video visit with a board-certified neurologist to find out if treatment is right for you"
        titleStateWords
        copy="Everyone's situation is unique. Our neurology specialists listen to deeply understand yours and let you know if you're eligible for disease-modifying treatment."
        primaryLabel={`Call or text ${phone.display}`}
        href={phone.href}
        secondary={{
          label: 'Book now',
          href: '#book',
          onClick: () => sendCtaClick('get_started_hero', 'Book now', routePaths.start),
        }}
        showAside={false}
        image={compact ? undefined : startPhoto}
      />
      <BookingSection />
      {compact !== false && <img className="start-photo-below" src={startPhoto.src} alt={startPhoto.alt} width={385} height={515} loading="lazy" />}
      {/* No mobile sticky bar here for now: it did not behave well while scrolling. */}
    </div>
  )
}

function ReferPage({ onNavigate }: { onNavigate: Navigate }) {
  return (
    <>
      <PageHero
        eyebrow="For referring clinicians"
        title="Refer patients for Alzheimer's treatment-readiness review without ending your relationship"
        copy="Local Doctor is a focused pathway for patients who may need anti-amyloid treatment eligibility review, diagnostic workup coordination, payer support, and local infusion follow-through."
        icon={<Stethoscope size={38} />}
        onPrimary={() => onNavigate('start', '', 'hero', 'Prepare a referral')}
        primaryLabel="Prepare a referral"
      />
      <section className="section white">
        <div className="provider-grid">
          <article>
            <h2>Good-fit referrals</h2>
            <ul>
              <li>Suspected or diagnosed early Alzheimer's or mild cognitive impairment</li>
              <li>Patient needs a specialist-level second opinion on treatment eligibility</li>
              <li>Records, biomarker confirmation, MRI, or payer requirements are blocking action</li>
              <li>Patient may need local infusion follow-through if they qualify</li>
            </ul>
          </article>
          <article>
            <h2>Not a fit for this pathway</h2>
            <ul>
              <li>Moderate or severe dementia as the primary need</li>
              <li>Emergency neurologic symptoms or rapid decline</li>
              <li>Patient already actively receiving Leqembi or Kisunla elsewhere</li>
              <li>Known hard exclusion that rules out MRI or anti-amyloid therapy</li>
            </ul>
          </article>
        </div>
      </section>
    </>
  )
}

// Renders an FAQ answer. A link part opens a section of /get-started (for example #book), keeping
// the visitor's ad click ids, and counts as a CTA click like the other Get Started buttons.
function FaqAnswer({ answer, onNavigate }: { answer: string | FaqParagraph[]; onNavigate: Navigate }) {
  const paragraphs = Array.isArray(answer) ? answer : [answer]
  const search = useLocationSearch()

  return (
    <>
      {paragraphs.map((paragraph, index) => (
        <p key={index}>
          {(typeof paragraph === 'string' ? [paragraph] : paragraph).map((part, partIndex) =>
            typeof part === 'string' ? (
              part
            ) : (
              <a
                key={partIndex}
                href={`${pathWithAdsParams(routePaths.start, search)}#${part.hash}`}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
                  event.preventDefault()
                  onNavigate('start', '', 'faq', 'Book now', part.hash)
                }}
              >
                {part.linkText}
              </a>
            ),
          )}
        </p>
      ))}
    </>
  )
}

function FaqPage({ onNavigate }: { onNavigate: Navigate }) {
  const [openItem, setOpenItem] = useState('getting-started-0')

  return (
    <>
      <PageHero eyebrow="FAQ" title="Answers to what patients and families ask us most" copy="Straight, specific answers about eligibility, cost, visits, treatment, and safety." showAside={false} onPrimary={() => onNavigate('start', '', 'hero', 'Get Started')} primaryLabel="Get Started" />
      <section className="section white faq-section">
        <div className="faq-jump-list">
          {faqCategories.map((category) => (
            <a key={category.id} href={`#${category.id}`}>{category.title}</a>
          ))}
        </div>
        {faqCategories.map((category) => (
          <section className="faq-category" id={category.id} key={category.id}>
            <p className="eyebrow">{category.title}</p>
            <div className="faq-accordion">
              {category.items.map(([question, answer], index) => {
                const itemId = `${category.id}-${index}`
                const isOpen = openItem === itemId
                return (
                  <article className={isOpen ? 'open' : ''} key={question}>
                    <button type="button" onClick={() => setOpenItem(isOpen ? '' : itemId)} aria-expanded={isOpen}>
                      <span>{question}</span>
                      <ChevronDown size={18} />
                    </button>
                    {isOpen && <FaqAnswer answer={answer} onNavigate={onNavigate} />}
                  </article>
                )
              })}
            </div>
          </section>
        ))}
      </section>
      <section className="question-band">
        <div>
          <h2>Did not find your answer?</h2>
          <p>Our care team can help address any other question you have via the live chat option on this website, emailing hello@trylocaldoctor.com, or texting/calling (240) 376-5730.</p>
        </div>
        <a className="primary" href="mailto:hello@trylocaldoctor.com">Email our team</a>
      </section>
      <ConversionPanel
        onNavigate={onNavigate}
        eyebrow="Ready to make a step towards better memory care?"
        title="A short call will help us determine your eligibility."
        copy="We review your concerns, medical history, and insurance in a short conversation before coordinating the visit with a neurology specialist."
      />
    </>
  )
}

function BlogPage({ onNavigate }: { onNavigate: Navigate }) {
  return (
    <>
      <PageHero
        eyebrow="Blog"
        title="Our resources can help guide you along your journey"
        copy="We look forward to helping you find the best care possible."
        icon={<Sparkles size={38} />}
        onPrimary={() => onNavigate('start', '', 'hero', 'Get Started')}
        primaryLabel="Get Started"
      />
      <BlogList onNavigate={onNavigate} />
    </>
  )
}

// Landing pages ship a static shell with page-specific Open Graph tags (vite.config.ts),
// so leaving one has to put the site defaults back.
function setOpenGraph({ title, description, url }: { title: string; description: string; url?: string }) {
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', title)
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', description)
  let ogUrl = document.querySelector('meta[property="og:url"]')
  if (!url) {
    ogUrl?.remove()
    return
  }
  if (!ogUrl) {
    ogUrl = document.createElement('meta')
    ogUrl.setAttribute('property', 'og:url')
    document.head.appendChild(ogUrl)
  }
  ogUrl.setAttribute('content', url)
}

function setCanonical(url?: string) {
  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!url) {
    canonical?.remove()
    return
  }
  if (!canonical) {
    canonical = document.createElement('link')
    canonical.rel = 'canonical'
    document.head.appendChild(canonical)
  }
  canonical.href = url
}

function setJsonLd(data?: Record<string, unknown>) {
  let jsonLd = document.getElementById('blog-article-jsonld')
  if (!data) {
    jsonLd?.remove()
    return
  }
  if (!jsonLd) {
    jsonLd = document.createElement('script')
    jsonLd.id = 'blog-article-jsonld'
    jsonLd.setAttribute('type', 'application/ld+json')
    document.head.appendChild(jsonLd)
  }
  jsonLd.textContent = JSON.stringify(data)
}

function usePageMeta(route: Route, slug: string) {
  useEffect(() => {
    let active = true
    const description = document.querySelector('meta[name="description"]')
    // Blog articles and service pages keep their titles with their content, which loads in its own
    // chunk. Their prerendered HTML already has the right head on a direct load.
    if (route === 'blogPost' || route === 'service') {
      void import('./pageHead').then(({ pageHead }) => {
        if (active) applyHead(pageHead({ route, slug }))
      })
    } else {
      applyHead(basicPageHead({ route, slug }))
    }

    function applyHead(head: PageHead) {
      // /evaluation stays out of search results. The prerendered HTML already carries this tag on a direct load.
      const robots = document.querySelector('meta[name="robots"]')
      if (head.noindex) {
        if (!robots) {
          const tag = document.createElement('meta')
          tag.setAttribute('name', 'robots')
          tag.setAttribute('content', 'noindex, follow')
          document.head.appendChild(tag)
        }
      } else {
        robots?.remove()
      }

      document.title = head.title
      description?.setAttribute('content', head.description)
      setCanonical(head.canonical)
      setJsonLd(head.jsonLd)
      if (route === 'landing') setOpenGraph({ title: head.title, description: head.description, url: head.ogUrl })
    }

    return () => {
      active = false
      setCanonical()
      setJsonLd()
      setOpenGraph({ title: defaultMeta.ogTitle, description: defaultMeta.description })
      document.title = defaultMeta.title
      description?.setAttribute('content', defaultMeta.description)
    }
  }, [route, slug])
}

function BookingSection() {
  const phone = useClinicPhone()
  return (
    <section className="section white expect-section start-booking-section" id="book">
      <h2 className="expect-heading">Book a consultation</h2>
      <div className="booking-layout">
        <div className="booking-main">
          <p className="booking-trust">
            <strong>Video visit, about 1 hour.</strong> <StateWords text="Board-certified neurologist. Insurance accepted. No referral needed." />
          </p>
          <CalendlyEmbed />
        </div>
        <aside className="booking-aside">
          <div>
            <h3>What to expect</h3>
            <ol>
              <li>Book your appointment for the day and time that works best for you.</li>
              <li>We will call you to review your medical history and verify your insurance and eligibility.</li>
              <li>You join the virtual visit over a video call to meet your neurologist.</li>
            </ol>
          </div>
          <div>
            <h3>What to have handy</h3>
            <ul>
              <li>Insurance information</li>
              <li>Medication list</li>
              <li>Recent test results</li>
              <li>Any questions you and your family want to discuss</li>
            </ul>
          </div>
          <div>
            <h3>Prefer to speak with someone now?</h3>
            <p>
              Call or text <a href={phone.href}>{phone.display}</a> to speak with a member of our team
            </p>
          </div>
        </aside>
      </div>
      <StartFaq />
    </section>
  )
}

function StartFaq() {
  return (
    <div className="expect-faq">
      {[
        ['How does this work with my existing doctors?', 'Think of our neurology team as an extension of your current doctors. Our providers do not replace any of your existing provider relationships, and will work with them as needed.'],
        ['Can a caregiver be a part of this?', 'Yes! We have even seen maximal results when any loved one is involved in this journey.'],
        ['What if my insurance is not covered?', 'Not a problem. If we are not in network with your plan, we will tell you the cost of your visit before you book, and you can ask for a Good Faith Estimate. Any other costs will be communicated transparently.'],
        ["What if I'm not eligible?", 'If the honest answer is "not yet" we will let you know why and recommend resources that might still be helpful to address any of your concerns.'],
      ].map(([question, answer]) => (
        <article key={question}>
          <h3>{question}</h3>
          <p>{answer}</p>
        </article>
      ))}
    </div>
  )
}

function InsuranceStrip({
  tone,
  title,
  copy,
}: {
  tone: 'white' | 'ivory' | 'blue'
  title: string
  copy: string
}) {
  return (
    <section className={`insurance-strip ${tone}`}>
      <div>
        <h2>{title}</h2>
        <p>{copy}</p>
        <div className="payer-marquee" aria-label="Examples of plans patients ask about, not a list of accepted insurance">
          <div>
            {payerNames.map((payer, index) => <span key={`${payer}-${index}`}>{payer}</span>)}
            {payerNames.map((payer, index) => <span className="payer-repeat" aria-hidden="true" key={`${payer}-repeat-${index}`}>{payer}</span>)}
          </div>
        </div>
      </div>
    </section>
  )
}

function ProcessGrid({ onNavigate }: { onNavigate: Navigate }) {
  return (
    <div className="process-grid">
      {simpleProcess.map(({ title, copy, cta }, index) => (
        <article key={title}>
          <div>
            <b>{index + 1}</b>
            {index < simpleProcess.length - 1 && <span />}
          </div>
          <h3>{title}</h3>
          <p>{copy}</p>
          {cta && (
            <button className="primary process-cta" type="button" onClick={() => onNavigate('start', '', 'how_it_works', cta)}>
              {cta}
            </button>
          )}
        </article>
      ))}
    </div>
  )
}

function TreatmentPreview({ onNavigate }: { onNavigate: Navigate }) {
  return (
    <>
      <SectionIntro eyebrow="Treatments" title="Two FDA-approved treatments for early Alzheimer's." copy="Leqembi and Kisunla are disease-modifying IV therapies for early Alzheimer&apos;s disease. In clinical trials, they showed a real, moderate slowing of cognitive decline - roughly 25-33% over 18 months. Not a cure, and not right for everyone, but the first treatments that act on the disease itself. We help you and your family understand the requirements, risks, and everything it entails." />
      <div className="treatment-card-grid">
        <article>
          <h3>Leqembi</h3>
          <span>lecanemab-irmb</span>
          <p>IV infusion every two weeks; can transition to a once-weekly at-home injection after 18 months.</p>
        </article>
        <article>
          <h3>Kisunla</h3>
          <span>donanemab-azbt</span>
          <p>Monthly IV infusion; can stop once amyloid reaches minimal levels on a PET scan.</p>
        </article>
      </div>
      {routeEnabled('treatments') && <button className="text-link treatment-link" type="button" onClick={() => onNavigate('treatments')}>See treatment details <ArrowRight size={16} /></button>}
    </>
  )
}

function TreatmentComparison() {
  return (
    <div className="compare-wrap">
      <div className="compare-head">
        <span />
        <MedicineHeading color="leqembi" name="Leqembi" generic="lecanemab-irmb" />
        <MedicineHeading color="kisunla" name="Kisunla" generic="donanemab-azbt" />
      </div>
      <div className="compare-table" role="table" aria-label="Treatment comparison">
        {treatmentRows.map(([label, leqembi, kisunla]) => (
          <div className="compare-row" role="row" key={label}>
            <span>{label}</span>
            <p><strong className="compare-drug">Leqembi</strong>{leqembi}</p>
            <p><strong className="compare-drug">Kisunla</strong>{kisunla}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function HonestCard({ isVirginia = false }: { isVirginia?: boolean }) {
  const copy =
    'In clinical trials, both treatments showed a real, moderate slowing of cognitive decline. Neither is a cure and neither reverses symptoms already present. The goal is to weigh the potential benefits and risks clearly with our neurology specialists and decide what works best for you.'
  return (
    <div className="honest-card">
      <ShieldAlert size={24} />
      <div>
        <h2>What to expect, honestly</h2>
        <p>{isVirginia ? virginiaText(copy) : copy}</p>
      </div>
    </div>
  )
}

function QualificationSection({ tone, eyebrow = 'Qualification' }: { tone: 'white' | 'ivory'; eyebrow?: string }) {
  return (
    <section className={`section ${tone} fit-section`}>
      <SectionIntro eyebrow={eyebrow} title="Who is most likely to qualify." copy="We help adults with Alzheimer's disease, and their families, who want to understand whether disease-modifying treatment is an option." />
      <CheckList items={fitChecks} />
    </section>
  )
}

function MedicineHeading({ color, name, generic }: { color: 'leqembi' | 'kisunla'; name: string; generic: string }) {
  return (
    <div className="medicine-heading">
      <span className={color} />
      <div>
        <strong>{name}</strong>
        <small>{generic}</small>
      </div>
    </div>
  )
}

function CheckList({ items }: { items: string[] }) {
  return (
    <div className="check-list">
      {items.map((item) => (
        <div key={item}>
          <CheckCircle2 size={20} />
          <span>{item}</span>
        </div>
      ))}
    </div>
  )
}

const defaultHeroAside = {
  title: 'Clinical decisions require licensed review.',
  text: 'The website is a front door, not a diagnosis or treatment promise.',
}

function PageHero({
  eyebrow,
  title,
  copy,
  icon,
  primaryLabel,
  onPrimary,
  href,
  showAside = true,
  aside = defaultHeroAside,
  image,
  wideCopy = false,
  secondary,
  titleStateWords = false,
  hideAsideOnMobile = false,
}: {
  hideAsideOnMobile?: boolean
  eyebrow: string
  title: string
  copy: string
  icon?: ReactNode
  primaryLabel: string
  onPrimary?: () => void
  href?: string
  secondary?: { label: string; href: string; onClick?: () => void }
  showAside?: boolean
  aside?: { title: string; text: string }
  image?: { src: string; alt: string }
  wideCopy?: boolean
  // The title takes the visitor's state wording (Virginia: no neurologist claim), before paint.
  titleStateWords?: boolean
}) {
  const isPhoneLink = href?.startsWith('tel:')
  const heroClass = ['page-hero', image && 'has-image', wideCopy && 'wide-copy', hideAsideOnMobile && 'aside-hidden-mobile'].filter(Boolean).join(' ')

  return (
    <div className="page-hero-band">
    <section className={heroClass}>
      <div>
        <p className="eyebrow">{eyebrow}</p>
        {titleStateWords ? <StateWords as="h1" text={title} /> : <h1>{title}</h1>}
        <p>{copy}</p>
        {href ? (
          isPhoneLink ? (
            <a className="hero-phone-link" href={href}>{primaryLabel}</a>
          ) : (
            <a className="primary" href={href} target="_blank" rel="noreferrer">{primaryLabel} <ArrowRight size={20} /></a>
          )
        ) : (
          <button className="primary" type="button" onClick={onPrimary}>{primaryLabel} <ArrowRight size={20} /></button>
        )}
        {secondary && (
          <div className="page-hero-secondary">
            <a className="primary" href={secondary.href} onClick={secondary.onClick}>{secondary.label} <ArrowRight size={20} aria-hidden="true" /></a>
          </div>
        )}
      </div>
      {image && <img className="page-hero-image" src={image.src} alt={image.alt} width={385} height={515} fetchPriority="high" />}
      {showAside && (
        <aside>
          {icon}
          <strong>{aside.title}</strong>
          <span>{aside.text}</span>
        </aside>
      )}
    </section>
    </div>
  )
}

function ConversionPanel({
  onNavigate,
  eyebrow = 'Ready to find out where you stand?',
  title = 'Start with a short check, then move to full intake only when it makes sense.',
  copy = 'The intake is a request for review. It is not a diagnosis, a booked visit, or a promise of coverage.',
  ctaLabel = 'Get Started',
  secondaryLabel,
  secondaryRoute,
  compact = false,
  tall = false,
}: {
  tall?: boolean
  onNavigate: Navigate
  eyebrow?: string
  title?: string
  copy?: string
  ctaLabel?: string
  secondaryLabel?: string
  secondaryRoute?: Route
  compact?: boolean
}) {
  return (
    <section className={['conversion-panel', compact && 'compact', tall && 'tall'].filter(Boolean).join(' ')}>
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
        <p>{copy}</p>
      </div>
      <div className="conversion-actions">
        <button className="primary" type="button" onClick={() => onNavigate('start', '', 'closing', ctaLabel)}>{ctaLabel} <ArrowRight size={20} /></button>
        {secondaryLabel && secondaryRoute && routeEnabled(secondaryRoute) && (
          <button className="secondary" type="button" onClick={() => onNavigate(secondaryRoute)}>{secondaryLabel}</button>
        )}
      </div>
    </section>
  )
}

function SectionIntro({ eyebrow, title, copy }: { eyebrow: string; title: string; copy?: string }) {
  return (
    <div className="section-intro">
      <p className="eyebrow">{eyebrow}</p>
      <h2>{title}</h2>
      {copy && <p>{copy}</p>}
    </div>
  )
}

function Metric({ value, label, tone }: { value: string; label: string; tone?: 'light' }) {
  return (
    <article className={tone}>
      <strong>{value}</strong>
      <span>{label}</span>
    </article>
  )
}

function Footer({
  route,
  routeSlug,
  onNavigate,
}: {
  route: Route
  routeSlug: string
  onNavigate: Navigate
}) {
  const phone = useClinicPhone(route === 'landing' ? routeSlug : undefined)

  const exploreLinks = enabledLinks<[Route, string]>([
    ['home', 'Home'],
    ['how', 'How it works'],
    ['services', 'Services'],
    ['treatments', 'Treatments'],
    ['about', 'Meet the Team'],
    ['blog', 'Blog'],
  ])
  const startLinksBeforeEmail = enabledLinks<[Route, string]>([
    ['start', 'Get Started'],
    ['faq', 'FAQs'],
  ])
  const startLinksAfterEmail = enabledLinks<[Route, string]>([
    ['refer', 'For physicians'],
  ])
  // The Contact page is live but intentionally not linked from the footer.
  const legalLinks = enabledLinks<[Route, string, string]>([
    ['privacy', '/privacy', 'Privacy Policy'],
    ['terms', '/terms', 'Terms of Use'],
    ['patientRights', '/patient-rights', 'Patient Rights & Notices'],
  ])

  return (
    <footer className="footer">
      <div>
        <BrandLink variant="reverse" onNavigate={onNavigate} />
        <p>A virtual Alzheimer&apos;s specialty clinic connecting patients to specialist evaluation and treatment.</p>
        <p className="footer-identity">Phone: {phone.display}</p>
        <p className="footer-identity">Email: {publicEmail}</p>
      </div>
      <div>
        <strong>Explore</strong>
        {exploreLinks.map(([itemRoute, label]) => (
          <button key={label} type="button" onClick={() => onNavigate(itemRoute)}>{label}</button>
        ))}
      </div>
      <div>
        <strong>Get started</strong>
        {startLinksBeforeEmail.map(([itemRoute, label]) => (
          <button key={label} type="button" onClick={() => onNavigate(itemRoute, '', itemRoute === 'start' ? 'footer' : undefined, itemRoute === 'start' ? label : undefined)}>{label}</button>
        ))}
        <a href={`mailto:${publicEmail}`}>Email the team</a>
        {startLinksAfterEmail.map(([itemRoute, label]) => (
          <button key={label} type="button" onClick={() => onNavigate(itemRoute)}>{label}</button>
        ))}
      </div>
      <div>
        <strong>Legal</strong>
        {legalLinks.map(([, href, label]) => (
          <a key={href} href={href}>{label}</a>
        ))}
      </div>
      <div className="footer-legal">
        <LegitScriptSeal className="footer-seal" />
        <p>
          Leqembi and Kisunla are FDA-approved to help slow the progression of early Alzheimer&apos;s disease in people who qualify. Individual results vary, and these treatments are not a cure. Local Doctor provides specialist evaluation and care coordination; it does not replace emergency care. If you are experiencing a medical emergency, call 911.
        </p>
        <p className="footer-copy" suppressHydrationWarning>© {new Date().getFullYear()} Local Doctor. All rights reserved.</p>
      </div>
    </footer>
  )
}

export default App
