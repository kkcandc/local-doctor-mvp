import { useEffect, useRef, useState } from 'react'

// True once the element is within a screen or so of the viewport (or at once where IntersectionObserver is missing).
// A Typeform iframe is far below the first screen, so it waits for this instead of loading with the page. That
// keeps it off the ad click's first paint, and it only mounts after hydration, when the query params exist.
export function useNearViewport<T extends Element>() {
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
