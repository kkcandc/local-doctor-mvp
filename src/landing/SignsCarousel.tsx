import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { CalendarClock, ChevronLeft, ChevronRight, KeyRound, MapPin, MessageCircle, Wallet } from 'lucide-react'

/*
  The "signs of memory and thinking issues" cards on /memory-evaluation.

  Desktop (981px and up): four cards are in view, and the row moves one card at a time, looping,
  on a timer. The timer stops while the pointer or keyboard focus is inside, and never runs for
  visitors who ask for reduced motion (they get the arrow buttons only). To loop without a jump,
  the first four cards are repeated after the last one (aria-hidden), and when the row reaches the
  repeat it snaps back to the start with no animation. Phone and tablet: a plain two column grid of
  small cards, with no movement and no buttons (memoryEvaluation.css hides the repeats and the controls).
  The server render is the same markup with the row at its start, so it hydrates cleanly.
*/

const VISIBLE = 4
const STEP_MS = 500
const AUTO_MS = 5000

type Sign = { title: string; Icon: typeof KeyRound }

const memorySigns: Sign[] = [
  { title: 'Trouble finding the right words', Icon: MessageCircle },
  { title: 'Occasional mistakes with managing finances or household bills', Icon: Wallet },
  { title: 'Forgetting appointments for upcoming events', Icon: CalendarClock },
  { title: 'Trouble recalling the day of the week or place', Icon: MapPin },
  { title: 'Misplacing important items like keys or phone', Icon: KeyRound },
]

function SignCard({ sign, hidden = false }: { sign: Sign; hidden?: boolean }) {
  const { title, Icon } = sign
  return (
    <li className={hidden ? 'me-sign me-sign-repeat' : 'me-sign'} aria-hidden={hidden || undefined}>
      <span className="me-sign-icon" aria-hidden="true">
        <Icon size={24} />
      </span>
      <span className="me-sign-title">{title}</span>
    </li>
  )
}

export function SignsCarousel({ signs = memorySigns }: { signs?: Sign[] }) {
  const count = signs.length
  const [index, setIndex] = useState(0)
  const [animate, setAnimate] = useState(true)
  const [paused, setPaused] = useState(false)
  const wrapBack = useRef(false)

  // Reached the repeated cards: they look the same as the start, so jump back with no animation.
  useEffect(() => {
    if (index !== count) return
    const timer = window.setTimeout(() => {
      setAnimate(false)
      setIndex(0)
    }, STEP_MS)
    return () => window.clearTimeout(timer)
  }, [index, count])

  // Turn the animation back on right after a jump (and finish a wrap backwards, if that caused the jump).
  useEffect(() => {
    if (animate) return
    const timer = window.setTimeout(() => {
      setAnimate(true)
      if (wrapBack.current) {
        wrapBack.current = false
        setIndex(count - 1)
      }
    }, 60)
    return () => window.clearTimeout(timer)
  }, [animate, count])

  // The timer only runs on a wide screen and only for visitors who have not asked for reduced motion.
  useEffect(() => {
    if (paused) return
    const wide = window.matchMedia('(min-width: 981px)')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!wide.matches || reduced.matches) return
    const timer = window.setInterval(() => setIndex((current) => (current >= count ? current : current + 1)), AUTO_MS)
    return () => window.clearInterval(timer)
  }, [paused, count])

  function next() {
    setIndex((current) => (current >= count ? current : current + 1))
  }

  function previous() {
    if (index === 0) {
      wrapBack.current = true
      setAnimate(false)
      setIndex(count)
      return
    }
    setIndex(index - 1)
  }

  return (
    <div
      className="me-signs"
      role="group"
      aria-roledescription="carousel"
      aria-label="Signs of memory and thinking changes"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="me-signs-viewport">
        <ul className="me-signs-track" data-animate={animate} style={{ '--me-index': index } as CSSProperties}>
          {signs.map((sign) => (
            <SignCard key={sign.title} sign={sign} />
          ))}
          {signs.slice(0, VISIBLE).map((sign) => (
            <SignCard key={`repeat-${sign.title}`} sign={sign} hidden />
          ))}
        </ul>
      </div>
      <div className="me-signs-controls">
        <button type="button" onClick={previous} aria-label="Previous signs">
          <ChevronLeft size={22} aria-hidden="true" />
        </button>
        <button type="button" onClick={next} aria-label="Next signs">
          <ChevronRight size={22} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
