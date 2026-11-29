/*
  Runs a task once, on the visitor's first tap, click, key, or scroll, or after a fallback delay
  once the page has loaded, whichever comes first. Used to keep optional scripts (PostHog with its
  recorder and surveys, other route chunks, the chatbot) off the first seconds of a paid landing page.
*/
export const INTERACTION_FALLBACK_MS = 15_000

const EVENTS = ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'scroll', 'wheel'] as const

export function afterFirstInteraction(task: () => void, fallbackMs = INTERACTION_FALLBACK_MS) {
  if (typeof window === 'undefined') return
  let done = false
  let timer = 0
  const run = () => {
    if (done) return
    done = true
    window.clearTimeout(timer)
    for (const name of EVENTS) window.removeEventListener(name, run)
    task()
  }
  for (const name of EVENTS) window.addEventListener(name, run, { once: true, passive: true })
  const startTimer = () => {
    timer = window.setTimeout(run, fallbackMs)
  }
  if (document.readyState === 'complete') startTimer()
  else window.addEventListener('load', startTimer, { once: true })
}
