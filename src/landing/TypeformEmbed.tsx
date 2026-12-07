import { useEffect, useRef, useState } from 'react'

/*
  The "Not sure if this care is right for you?" Typeform, shared by /memory-evaluation
  (MemoryEvaluationLanding.tsx) and the memory specialist and memory doctor pages (LandingPage.tsx).
*/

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

// The form box: an empty box of the same size until the section is near the screen, then the embed.
export function TypeformBox() {
  const [formRequested, formRef] = useNearViewport<HTMLDivElement>()
  return (
    <div className="me-form" ref={formRef}>
      {formRequested ? <TypeformEmbed /> : <div className="me-form-widget" />}
    </div>
  )
}
