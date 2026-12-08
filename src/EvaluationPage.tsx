import { useEffect, useMemo } from 'react'
import type { MouseEvent } from 'react'
import { ArrowRight, Phone } from 'lucide-react'
import { useClinicPhone } from './useClinicPhone'
import { EVALUATION_LIVE_EMBED_ID } from './evaluationForm'
import { pathWithAdsParams, typeformHiddenFields } from './analytics/googleAdsConfig'
import { trackEvaluationStarted, trackEvaluationSubmitted } from './analytics/tracking'
import { useHydrated, useLocationSearch } from './hydration'
import { StateWords } from './landing/StateWords'

/*
  /evaluation embeds the evaluation Typeform so its start and submit can be measured.

  The click ids and utm params go in as Typeform hidden fields (typeformHiddenFields). Typeform
  only stores a hidden field that is defined on the form, so the form needs fields named gclid,
  gbraid, wbraid, utm_source, utm_medium, utm_campaign, utm_term and utm_content.

  The callbacks below take no arguments on purpose. Typeform passes a form id and a response id,
  and nothing from the form (answers, names, emails, phones, response ids) is read, logged, or
  sent to Google or GA4. Only the event name is sent (src/analytics/tracking.ts). PostHog runs
  on this page the same as every other route. The form is a cross-origin iframe, so PostHog
  cannot read what a visitor types into it.

  Some forms do not report a start when they have no welcome screen. onQuestionChanged covers
  that: the first question change counts as started, and the tracker sends each event once.

  On submit the form stays on screen so the visitor sees Typeform's own ending screens. This page only
  records the submit (the event name, nothing from the answers) and does not replace the widget.
*/
function onStarted() {
  trackEvaluationStarted()
}

function onQuestionChanged() {
  trackEvaluationStarted()
}

function onSubmit() {
  trackEvaluationSubmitted()
}

// Typeform's own embed snippet for the evaluation form:
//   <div data-tf-live="..."></div><script src="//embed.typeform.com/next/embed.js"></script>
// A script tag inside React markup never runs, so the script is added here once the div is on the page. If it is
// already there (the visitor came back to this page), asking it to scan again picks up the new div.
// The data-tf-on-* attributes name functions on window; they are set before the script scans the div.
const typeformScript = '//embed.typeform.com/next/embed.js'

function EvaluationTypeform({ hidden }: { hidden: Record<string, string> }) {
  const hiddenAttr = Object.entries(hidden)
    .map(([key, value]) => `${key}=${value}`)
    .join(',')
  useEffect(() => {
    const w = window as unknown as Record<string, unknown>
    w.localDoctorEvalStarted = onStarted
    w.localDoctorEvalQuestionChanged = onQuestionChanged
    w.localDoctorEvalSubmit = onSubmit
    const existing = Array.from(document.scripts).find((script) => script.getAttribute('src') === typeformScript)
    if (existing) {
      ;(w as { tf?: { load?: () => void } }).tf?.load?.()
      return
    }
    const script = document.createElement('script')
    script.src = typeformScript
    script.async = true
    document.body.appendChild(script)
  }, [])
  // The live embed is a full-page type: its child is absolutely positioned at the top left of the page and covers
  // the viewport, over the site header. Keep the page behind it from scrolling while it shows.
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])
  return (
    <div
      data-tf-live={EVALUATION_LIVE_EMBED_ID}
      data-tf-hidden={hiddenAttr || undefined}
      // Without this the embed forwards every query param on the page (email, phone...) into the form's URL.
      data-tf-transitive-search-params={Object.keys(hidden).join(',') || 'none'}
      data-tf-inline-on-mobile
      data-tf-auto-focus="false"
      data-tf-hide-headers
      data-tf-on-started="localDoctorEvalStarted"
      data-tf-on-question-changed="localDoctorEvalQuestionChanged"
      data-tf-on-submit="localDoctorEvalSubmit"
    />
  )
}

export function EvaluationPage({ onBookVisit }: { onBookVisit: (hash?: string) => void }) {
  // The widget builds its iframe from the hidden fields when it mounts, so it waits for
  // hydration: the prerendered HTML has no query params to give it.
  const hydrated = useHydrated()
  const search = useLocationSearch()
  const hidden = useMemo(() => typeformHiddenFields(search), [search])
  // #book is the calendar section on /get-started (id in BookingSection, src/App.tsx).
  const bookingHref = `${pathWithAdsParams('/get-started', search)}#book`
  const phone = useClinicPhone()

  function openBooking(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    onBookVisit('book')
  }

  return (
    <div className="evaluation-page">
      <div className="page-hero-band">
        <section className="evaluation-hero">
          <p className="eyebrow">Evaluation</p>
          <h1>Start your evaluation</h1>
          <StateWords as="p" className="evaluation-trust" text="Board-certified neurologist. Insurance accepted. No referral needed." />
        </section>
      </div>

      <section className="section white evaluation-form-section" aria-label="Evaluation form">
            {hydrated ? <EvaluationTypeform hidden={hidden} /> : null}
            <div className="evaluation-alt">
              <p>
                Prefer to book directly?{' '}
                <a className="evaluation-book-link" href={bookingHref} data-cta-location="evaluation_secondary" onClick={openBooking}>
                  See open visit times <ArrowRight size={16} aria-hidden="true" />
                </a>
              </p>
              <p>
                <a className="evaluation-phone" href={phone.href}>
                  <Phone size={16} aria-hidden="true" /> Call or text {phone.display}
                </a>
              </p>
              <p className="evaluation-safety">The evaluation form is not a diagnosis. If this is a medical emergency, call 911.</p>
            </div>
      </section>
    </div>
  )
}
