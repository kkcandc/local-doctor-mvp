import type { MouseEvent, ReactNode } from 'react'
import { providerName, publicEmail } from '../compliancePages'
import { isPageEnabled } from '../featureFlags'
import { useClinicPhone } from '../useClinicPhone'
import { acceptedPlans } from '../acceptedPlans'
import { isMemoryRedesignSlug, type LandingSlug } from './landingMeta'

/*
  "Who you will see" block on every intent landing page: the clinician, the practice, where the
  visit happens, cost and insurance, privacy, and how to reach us. It answers the questions a
  careful visitor (and Google's landing page review) asks of a virtual practice before booking.

  Facts only from the site's compliance pages (src/compliancePages.tsx) and existing landing copy.
  No new credentials, prices, or speed claims. The professional corporation's name and the
  business address stay on the Contact page, as on every landing page since PR 37; this block
  links there.

  The named neurologist line shows for Maryland visits only. Her license on file is Maryland; who
  sees Virginia patients is still to be confirmed with the practice, so a Virginia visit points to
  the Contact page roster instead. The state follows useClinicPhone, so the first render matches
  the prerendered HTML (page state, else Maryland) and a Virginia ad visit updates after hydration.
  The block sits below the fold, so that update does not shift anything on screen.
*/

const planList = acceptedPlans.join(', ').replace(/, ([^,]+)$/, ' and $1')

function isPlainClick(event: MouseEvent) {
  return !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
}

export function PracticeFacts({
  slug,
  idPrefix,
  tone,
  toneClass,
  showEyebrow,
  onOpenPath,
}: {
  slug?: LandingSlug
  idPrefix?: string
  tone?: 'white' | 'ivory'
  toneClass?: string
  showEyebrow?: boolean
  onOpenPath: (path: string) => void
}) {
  const phone = useClinicPhone(slug)
  const prefix = idPrefix ?? slug ?? 'practice'
  const eyebrowVisible = showEyebrow ?? (slug ? !isMemoryRedesignSlug(slug) : true)
  const surfaceClass = toneClass ?? (tone ?? 'white')
  const contactLink = (children: ReactNode) =>
    isPageEnabled('contact') ? (
      <a
        href="/contact#providers"
        onClick={(event) => {
          if (!isPlainClick(event)) return
          event.preventDefault()
          onOpenPath('/contact')
        }}
      >
        {children}
      </a>
    ) : (
      children
    )
  const items: Array<{ title: string; copy: ReactNode }> = [
    {
      title: 'Who you will see',
      copy:
        phone.state === 'MD' ? (
          <>
            Maryland visits are with {providerName}, MD, a neurologist licensed in Maryland. The clinicians who may see
            patients are listed on our {contactLink('Contact page')}.
          </>
        ) : (
          <>The clinicians who may see patients, and the states they are licensed in, are listed on our {contactLink('Contact page')}.</>
        ),
    },
    {
      title: 'Who provides the care',
      copy: <>Local Doctor is a virtual practice. The company name, address, and licensed clinicians are on our {contactLink('Contact page')}.</>,
    },
    {
      title: 'Where the visit happens',
      copy: 'By live video from home. You need to be located in Maryland or Virginia during the visit. If labs are ordered, you go to a local Quest or LabCorp. Imaging, if ordered, is at a local imaging center.',
    },
    {
      title: 'Insurance',
      copy: `We take ${planList}. No referral needed.`,
    },
    {
      title: 'Your privacy',
      copy: (
        <>
          Please do not email health details or records. After you get in touch, the team explains how to share them. Read our{' '}
          <a href="/privacy">Privacy Policy</a>.
        </>
      ),
    },
    {
      title: 'How to reach us',
      copy: (
        <>
          Call or text <a href={phone.href}>{phone.display}</a>. Email <a href={`mailto:${publicEmail}`}>{publicEmail}</a>. If this is a
          medical emergency, call 911.
        </>
      ),
    },
  ]
  // The blood test page makes no coverage claims (tests/landing-pages.spec.ts), so it leaves out the insurance card.
  const shown = slug === 'alzheimers-blood-test' ? items.filter((item) => item.title !== 'Insurance') : items
  return (
    <section className={`section ${surfaceClass} compact-section landing-section landing-practice`} aria-labelledby={`${prefix}-practice`}>
      <div className="section-intro">
        {eyebrowVisible && <p className="eyebrow">About Local Doctor</p>}
        <h2 id={`${prefix}-practice`}>Who you will see, and who we are.</h2>
      </div>
      <div className="landing-cards cols-3">
        {shown.map((item) => (
          <article key={item.title}>
            <h3>{item.title}</h3>
            <p>{item.copy}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
