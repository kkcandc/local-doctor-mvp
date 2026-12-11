import { useEffect, useState } from 'react'
import type { MouseEvent } from 'react'
import { ArrowRight, Phone } from 'lucide-react'
import type { ClinicPhone } from './clinicPhones'
import './stickyCta.css'

/*
  Phone-only bottom bar. With a phone it has two actions: Call (the primary, a tel: link that the
  site-wide click listener counts as phone_tap, the same as every other clinic number) and a
  shorter Book link. Without a phone it has the one booking action. It appears once the page's own
  primary CTA (anchorSelector) has scrolled out of view, and hides again while
  any stopSelectors element is on screen, so it never sits on top of a closing
  CTA, the intake form, or the footer. CSS hides it above 680px.

  It leaves room on the right for the site chatbot launcher, which sits in the
  bottom right corner.
*/
export function StickyCta({
  label,
  href,
  onClick,
  anchorSelector,
  stopSelectors,
  ctaLocation = 'sticky_mobile',
  describedBy,
  phone,
  bookText,
  chatbotGutter = true,
  bookFirst = false,
}: {
  label: string
  href: string
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void
  // Leave out to show the bar from the first paint, until a stopSelectors element is on screen.
  anchorSelector?: string
  stopSelectors: string[]
  ctaLocation?: string
  describedBy?: string
  // Clinic number for the visitor's state (useClinicPhone). Makes Call the primary action.
  phone?: ClinicPhone
  // Visible text of the Book link when Call is shown. label stays the tracked label and the
  // accessible name.
  bookText?: string
  // Pages without the chatbot launcher (the /lp test pages) can use the full width.
  chatbotGutter?: boolean
  // With a phone: Book (primary, uses bookText) first, then the number as the secondary action.
  bookFirst?: boolean
}) {
  const [anchorOut, setAnchorOut] = useState(!anchorSelector)
  const [stopsInView, setStopsInView] = useState(0)
  const stopKey = stopSelectors.join(',')

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const anchor = anchorSelector ? document.querySelector(anchorSelector) : null
    if (anchorSelector && !anchor) return

    const anchorObserver = new IntersectionObserver(([entry]) => {
      // Only count the anchor as passed once it is above the viewport, not below it.
      setAnchorOut(!entry.isIntersecting && entry.boundingClientRect.top < 0)
    })
    if (anchor) anchorObserver.observe(anchor)

    const visible = new Set<Element>()
    const stopObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target)
        else visible.delete(entry.target)
      }
      setStopsInView(visible.size)
    })
    if (stopKey) document.querySelectorAll(stopKey).forEach((element) => stopObserver.observe(element))

    return () => {
      anchorObserver.disconnect()
      stopObserver.disconnect()
    }
  }, [anchorSelector, stopKey])

  if (!anchorOut || stopsInView > 0) return null

  const className = ['sticky-cta', phone && 'sticky-cta-duo', phone && bookFirst && 'sticky-cta-book-first', !chatbotGutter && 'sticky-cta-full']
    .filter(Boolean)
    .join(' ')

  if (phone && bookFirst) {
    return (
      <div className={className} data-sticky-cta>
        <a
          className="primary sticky-book"
          href={href}
          data-sticky-book
          data-cta-location={onClick ? ctaLocation : undefined}
          data-cta-label={label}
          aria-describedby={describedBy}
          onClick={onClick}
        >
          {bookText ?? label}
        </a>
        <a className="secondary sticky-call" href={phone.href} data-sticky-call data-cta-location={`${ctaLocation}_call`}>
          <Phone size={18} aria-hidden="true" /> {phone.display}
        </a>
      </div>
    )
  }

  if (phone) {
    return (
      <div className={className} data-sticky-cta>
        <a className="primary sticky-call" href={phone.href} data-sticky-call data-cta-location={`${ctaLocation}_call`}>
          <Phone size={20} aria-hidden="true" /> <span className="sticky-call-word">Call </span>{phone.display}
        </a>
        <a
          className="secondary sticky-book"
          href={href}
          data-sticky-book
          data-cta-location={onClick ? ctaLocation : undefined}
          data-cta-label={label}
          aria-describedby={describedBy}
          onClick={onClick}
        >
          {bookText ?? 'Book'}
        </a>
      </div>
    )
  }

  return (
    <div className={className} data-sticky-cta>
      <a className="primary" href={href} data-sticky-book data-cta-label={label} data-cta-location={onClick ? ctaLocation : undefined} aria-describedby={describedBy} onClick={onClick}>
        {label} <ArrowRight size={20} aria-hidden="true" />
      </a>
    </div>
  )
}
