import { useEffect } from 'react'
import { useNearViewport } from '../useNearViewport'

/*
  The "Not sure if this care is right for you?" Typeform, shared by /memory-evaluation
  (MemoryEvaluationLanding.tsx) and the memory specialist and memory doctor pages (LandingPage.tsx).
  The individual service pages embed the same form without the box (src/services/TypeformEmbed.tsx).
*/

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
