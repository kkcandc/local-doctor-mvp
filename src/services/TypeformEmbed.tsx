import { memo, useEffect } from 'react'
import { useNearViewport } from '../useNearViewport'

/*
  Typeform's "live embed": an empty <div data-tf-live="FORM_ID"> plus Typeform's embed script. The
  script finds that div, fetches the form from Typeform, and fills the div with it. The form sizes
  itself to the width of its parent and resizes to its own height, so it needs no box around it: put
  it directly in a section (ServicePage.tsx does). The memory landing pages show the same form inside
  a card (src/landing/TypeformEmbed.tsx); this one has none.

  Like that one, it waits until the div is within a screen or so of the viewport before it asks for
  anything. The form is far down the page, so the script and the iframe stay off the first paint, and
  they only load after hydration, when the page's query params exist. Until then the div has no
  data-tf-live, so nothing picks it up.

  The script tag is the one Typeform gives out. A <script> inside React markup never runs, so it is
  added here, once. It is looked up by the same src as the one in EvaluationPage.tsx and
  landing/TypeformEmbed.tsx, so visiting more than one of those pages in a session never loads it
  twice. If it is already there, window.tf.load() asks it to scan again for this page's div.

  The div has no React children on purpose. Typeform writes into it, and React must not touch what
  it wrote, so the component is memoized.
*/

const embedScriptSrc = '//embed.typeform.com/next/embed.js'

declare global {
  interface Window {
    tf?: { load: () => void }
  }
}

function TypeformEmbedBase({ id }: { id: string }) {
  const [near, ref] = useNearViewport<HTMLDivElement>()

  useEffect(() => {
    if (!near) return
    const existing = Array.from(document.scripts).find((script) => script.getAttribute('src') === embedScriptSrc)
    if (existing) {
      window.tf?.load?.()
      return
    }
    const script = document.createElement('script')
    script.src = embedScriptSrc
    script.async = true
    document.body.appendChild(script)
  }, [near])

  return <div ref={ref} data-tf-live={near ? id : undefined} />
}

export const TypeformEmbed = memo(TypeformEmbedBase)
