import { useHydrated, useLocationSearch } from '../hydration'
import { useClinicPhone } from '../useClinicPhone'
import { adHeadline } from './adHeadlines'

// The page's own headline, or the ad-matched one once hydrated (see adHeadlines.ts).
export function useAdHeadline(fallback: string, slug?: string): string {
  const hydrated = useHydrated()
  const search = useLocationSearch()
  const phone = useClinicPhone(slug)
  if (!hydrated) return fallback
  return adHeadline(search, phone.state, window.location.pathname) ?? fallback
}
