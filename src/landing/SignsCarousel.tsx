import { useCallback, useEffect, useRef, useState } from 'react'
import { CalendarClock, ChevronLeft, ChevronRight, KeyRound, MapPin, MessageSquareText, Pause, Play, Wallet } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

/*
  "Signs of memory and thinking issues" cards on the memory landing pages.

  Wide screens: a short roulette. Four cards show at once (three on a narrow desktop), the row
  slides one card every few seconds and wraps around, and arrow buttons and a pause button give
  the visitor control. It pauses while the pointer or keyboard focus is inside it, and it never
  moves by itself for visitors who prefer reduced motion.

  Phones: no motion. Every card is shown, small, in rows of two.

  The first render is always the first four cards in order, so the prerendered HTML and the first
  client render match. Everything that moves starts in an effect after hydration.
*/

const cardIcons: LucideIcon[] = [MessageSquareText, Wallet, CalendarClock, MapPin, KeyRound]
const slideMs = 450
const autoplayMs = 4500

type Slide = 'none' | 'next' | 'prev-start' | 'prev'

export function SignsCarousel({ items }: { items: string[] }) {
  const count = items.length
  const [start, setStart] = useState(0)
  const [slide, setSlideState] = useState<Slide>('none')
  const [wide, setWide] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [paused, setPaused] = useState(false)
  const [holding, setHolding] = useState(false)
  const slideRef = useRef<Slide>('none')
  const reducedRef = useRef(false)
  const timers = useRef<number[]>([])

  const setSlide = useCallback((next: Slide) => {
    slideRef.current = next
    setSlideState(next)
  }, [])

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id))
    timers.current = []
  }, [])

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 741px)')
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      setWide(desktop.matches)
      setReduced(motion.matches)
      reducedRef.current = motion.matches
      // Phones show every card in order, so leaving the wide layout puts the row back at the start.
      if (!desktop.matches) {
        clearTimers()
        setStart(0)
        setSlide('none')
      }
    }
    sync()
    desktop.addEventListener('change', sync)
    motion.addEventListener('change', sync)
    return () => {
      desktop.removeEventListener('change', sync)
      motion.removeEventListener('change', sync)
      clearTimers()
    }
  }, [clearTimers, setSlide])

  const go = useCallback(
    (direction: 1 | -1) => {
      if (slideRef.current !== 'none' || count < 2) return
      if (reducedRef.current) {
        setStart((current) => (current + direction + count) % count)
        return
      }
      if (direction === 1) {
        setSlide('next')
        timers.current.push(
          window.setTimeout(() => {
            setStart((current) => (current + 1) % count)
            setSlide('none')
          }, slideMs),
        )
        return
      }
      // Backwards: put the last card first, already shifted out of view, then slide it in.
      setStart((current) => (current - 1 + count) % count)
      setSlide('prev-start')
      timers.current.push(
        window.setTimeout(() => {
          setSlide('prev')
          timers.current.push(window.setTimeout(() => setSlide('none'), slideMs))
        }, 30),
      )
    },
    [count, setSlide],
  )

  useEffect(() => {
    if (!wide || reduced || paused || holding || count < 2) return
    const id = window.setInterval(() => go(1), autoplayMs)
    return () => window.clearInterval(id)
  }, [wide, reduced, paused, holding, count, go])

  const order = items.map((_, position) => (start + position) % count)

  return (
    <div
      className="signs"
      role="region"
      aria-roledescription="carousel"
      aria-label="Signs of memory and thinking issues"
      onMouseEnter={() => setHolding(true)}
      onMouseLeave={() => setHolding(false)}
      onFocus={() => setHolding(true)}
      onBlur={() => setHolding(false)}
    >
      <div className="signs-viewport">
        <ul className={`signs-track is-${slide}`}>
          {order.map((index) => {
            const Icon = cardIcons[index % cardIcons.length]
            return (
              <li key={items[index]}>
                <article className="signs-card">
                  <span className="signs-icon" aria-hidden="true">
                    <Icon size={22} />
                  </span>
                  <p className="signs-text">{items[index]}</p>
                </article>
              </li>
            )
          })}
        </ul>
      </div>
      {count > 4 && (
        <div className="signs-controls">
          <button type="button" onClick={() => go(-1)} aria-label="Previous sign">
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => setPaused((current) => !current)} aria-label={paused ? 'Play the signs carousel' : 'Pause the signs carousel'}>
            {paused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Next sign">
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
