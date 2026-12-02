import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Phone } from 'lucide-react'
import { trackCallbackRequest } from '../analytics/tracking'
import { CLINIC_STATE_STORAGE_KEY, isClinicState, stateFromSearch, stateFromSlug } from '../clinicPhones'
import { useHydrated, useLocationSearch } from '../hydration'
import { currentLpVariant } from '../lp/lpVariants'
import { useClinicPhone } from '../useClinicPhone'
import {
  BEST_TIMES,
  NAME_MAX,
  NOTE_MAX,
  RELATIONSHIPS,
  SOURCE_PARAM_KEYS,
  STATES,
  bestTimeLabels,
  relationshipLabels,
  validateCallbackRequest,
  type BestTime,
  type CallbackField,
  type CallbackInput,
  type CallbackState,
  type Relationship,
} from './callbackRequest'
import './callback.css'

/*
  "Talk with our care team": the call-back request form, the main ask on the paid landing pages.
  It posts to /api/callback (see api/callback.ts). What the visitor types goes to that endpoint
  and nowhere else. On success the only thing sent to Google is the event name
  callback_request_submit (trackCallbackRequest takes no arguments).

  Copy rules for this component: no speed or availability words, no online diagnosis, no drug
  names, and "a clinician licensed in your state" instead of any credential claim.
*/

export const callbackFormId = 'callback'

const stateNames: Record<CallbackState, string> = { MD: 'Maryland', VA: 'Virginia' }

type Status = 'idle' | 'sending' | 'sent' | 'error'

function knownStateFromBrowser(slug: string | undefined, search: string): CallbackState | null {
  let stored: string | null
  try {
    stored = window.sessionStorage.getItem(CLINIC_STATE_STORAGE_KEY)
  } catch {
    stored = null
  }
  return stateFromSlug(slug) ?? stateFromSearch(search) ?? (isClinicState(stored) ? stored : null)
}

function sourceFromBrowser() {
  const pathname = window.location.pathname
  const query = new URLSearchParams(window.location.search)
  const params: Record<string, string> = {}
  for (const key of SOURCE_PARAM_KEYS) {
    const value = query.get(key)
    if (value) params[key] = value
  }
  return { path: pathname, variant: currentLpVariant(pathname) ?? '', params }
}

export function CallbackForm({ slug, headingLevel = 2 }: { slug?: string; headingLevel?: 2 | 3 }) {
  const uid = useId()
  const phone = useClinicPhone(slug)
  const hydrated = useHydrated()
  const search = useLocationSearch()
  const known = hydrated ? knownStateFromBrowser(slug, search) : stateFromSlug(slug)

  const [values, setValues] = useState<CallbackInput>({ name: '', phone: '', bestTime: '', relationship: '', state: '', note: '' })
  const [stateTouched, setStateTouched] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<CallbackField, string>>>({})
  const [status, setStatus] = useState<Status>('idle')
  const [website, setWebsite] = useState('')
  const formRef = useRef<HTMLFormElement>(null)
  const sentHeadingRef = useRef<HTMLHeadingElement>(null)

  // The ad's or page's state is the default until the visitor picks one.
  const stateValue = stateTouched ? values.state : (known ?? values.state)

  useEffect(() => {
    if (status === 'sent') sentHeadingRef.current?.focus()
  }, [status])

  const Heading = `h${headingLevel}` as 'h2' | 'h3'
  const titleId = `${uid}-title`

  function setField<K extends keyof CallbackInput>(field: K, value: CallbackInput[K]) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function focusFirstInvalid() {
    window.requestAnimationFrame(() => {
      const target = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"] input')
      target?.focus()
    })
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'sending') return
    const input: CallbackInput = { ...values, state: stateValue }
    const result = validateCallbackRequest(input)
    if (!result.ok) {
      setErrors(result.errors)
      focusFirstInvalid()
      return
    }
    setErrors({})
    setStatus('sending')
    try {
      const response = await fetch('/api/callback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...result.value, website, source: sourceFromBrowser() }),
      })
      const body = (await response.json().catch(() => null)) as { ok?: unknown; fields?: Partial<Record<CallbackField, string>> } | null
      if (response.ok && body?.ok === true) {
        setStatus('sent')
        trackCallbackRequest()
        return
      }
      if (response.status === 400 && body?.fields) {
        setErrors(body.fields)
        setStatus('idle')
        focusFirstInvalid()
        return
      }
      setStatus('error')
    } catch {
      setStatus('error')
    }
  }

  const describedBy = (field: CallbackField, extra?: string) => [errors[field] ? `${uid}-${field}-error` : '', extra ?? ''].filter(Boolean).join(' ') || undefined
  const errorText = (field: CallbackField) =>
    errors[field] ? (
      <p className="field-error" id={`${uid}-${field}-error`}>
        {errors[field]}
      </p>
    ) : null

  if (status === 'sent') {
    return (
      <section className="callback-card callback-sent" id={callbackFormId} aria-labelledby={titleId}>
        <Heading id={titleId} ref={sentHeadingRef} tabIndex={-1}>
          Thank you. We have your request.
        </Heading>
        <p>A care coordinator will call the number you gave to answer your questions and help schedule a visit.</p>
        <p>
          You can also call or text us at{' '}
          <a href={phone.href}>
            {phone.display}
          </a>
          .
        </p>
      </section>
    )
  }

  return (
    <section className="callback-card" id={callbackFormId} aria-labelledby={titleId}>
      <Heading id={titleId}>Talk with our care team</Heading>
      <p className="callback-lead">Leave your number. A care coordinator calls to answer your questions and help schedule a visit.</p>

      <form ref={formRef} className="callback-form ph-no-capture" onSubmit={onSubmit} noValidate data-callback-form>
        <div className="field">
          <label className="field-label" htmlFor={`${uid}-name`}>
            Your name
          </label>
          <input
            id={`${uid}-name`}
            className="input"
            name="name"
            type="text"
            autoComplete="name"
            maxLength={NAME_MAX}
            value={values.name}
            onChange={(event) => setField('name', event.target.value)}
            aria-invalid={errors.name ? 'true' : undefined}
            aria-describedby={describedBy('name')}
            required
          />
          {errorText('name')}
        </div>

        <div className="field">
          <label className="field-label" htmlFor={`${uid}-phone`}>
            Best phone number
          </label>
          <input
            id={`${uid}-phone`}
            className="input"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={20}
            value={values.phone}
            onChange={(event) => setField('phone', event.target.value)}
            aria-invalid={errors.phone ? 'true' : undefined}
            aria-describedby={describedBy('phone')}
            required
          />
          {errorText('phone')}
        </div>

        <fieldset className="callback-group" data-invalid={errors.bestTime ? 'true' : undefined} aria-describedby={describedBy('bestTime')}>
          <legend className="field-label">Best time to call</legend>
          <div className="callback-options callback-options-3">
            {BEST_TIMES.map((time: BestTime) => (
              <label className="callback-option" key={time}>
                <input
                  type="radio"
                  name={`${uid}-bestTime`}
                  value={time}
                  checked={values.bestTime === time}
                  onChange={() => setField('bestTime', time)}
                />
                <span>{bestTimeLabels[time]}</span>
              </label>
            ))}
          </div>
          {errorText('bestTime')}
        </fieldset>

        <fieldset className="callback-group" data-invalid={errors.relationship ? 'true' : undefined} aria-describedby={describedBy('relationship')}>
          <legend className="field-label">Who is this for?</legend>
          <div className="callback-options callback-options-2">
            {RELATIONSHIPS.map((relationship: Relationship) => (
              <label className="callback-option" key={relationship}>
                <input
                  type="radio"
                  name={`${uid}-relationship`}
                  value={relationship}
                  checked={values.relationship === relationship}
                  onChange={() => setField('relationship', relationship)}
                />
                <span>{relationshipLabels[relationship]}</span>
              </label>
            ))}
          </div>
          {errorText('relationship')}
        </fieldset>

        <fieldset className="callback-group" data-invalid={errors.state ? 'true' : undefined} aria-describedby={describedBy('state')}>
          <legend className="field-label">State where the patient lives</legend>
          <div className="callback-options callback-options-2">
            {STATES.map((state: CallbackState) => (
              <label className="callback-option" key={state}>
                <input
                  type="radio"
                  name={`${uid}-state`}
                  value={state}
                  checked={stateValue === state}
                  onChange={() => {
                    setStateTouched(true)
                    setField('state', state)
                  }}
                />
                <span>{stateNames[state]}</span>
              </label>
            ))}
          </div>
          {errorText('state')}
        </fieldset>

        <div className="field">
          <label className="field-label" htmlFor={`${uid}-note`}>
            Anything you would like us to know <span className="callback-optional">(optional)</span>
          </label>
          <textarea
            id={`${uid}-note`}
            className="textarea callback-note"
            name="note"
            rows={3}
            maxLength={NOTE_MAX}
            value={values.note}
            onChange={(event) => setField('note', event.target.value)}
            aria-describedby={`${uid}-note-help`}
          />
          <p className="field-help" id={`${uid}-note-help`}>
            Please keep medical details for the call.
          </p>
        </div>

        <div className="callback-trap" aria-hidden="true">
          <label>
            Website
            <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
          </label>
        </div>

        <button type="submit" className="primary callback-submit" disabled={status === 'sending'}>
          {status === 'sending' ? 'Sending...' : 'Request a call back'}
        </button>

        <div aria-live="polite">
          {status === 'error' && (
            <p className="callback-error" role="alert">
              We could not send your request. Please call or text{' '}
              <a href={phone.href}>
                {phone.display}
              </a>{' '}
              and our team will help you.
            </p>
          )}
        </div>

        <p className="callback-consent">
          By selecting Request a call back, you agree that Local Doctor may call or text the number you provided about your request. You can ask us to stop at any time.{' '}
          <a href="/privacy" target="_blank" rel="noopener noreferrer">
            Privacy Policy
          </a>
        </p>
      </form>

      <p className="callback-call">
        <Phone size={18} aria-hidden="true" /> Prefer to call or text?{' '}
        <a href={phone.href}>
          {phone.display}
        </a>
      </p>
    </section>
  )
}
