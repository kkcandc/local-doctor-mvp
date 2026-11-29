import { useEffect } from 'react'
import {
  CLINIC_STATE_STORAGE_KEY,
  clinicPhoneForState,
  resolveClinicState,
  stateFromSearch,
  stateFromSlug,
  type ClinicPhone,
} from './clinicPhones'
import { useHydrated, useLocationSearch } from './hydration'

function readStoredState(): string | null {
  try {
    return window.sessionStorage.getItem(CLINIC_STATE_STORAGE_KEY)
  } catch {
    return null
  }
}

/*
  The clinic number for this visitor: the Virginia line for Virginia pages and Virginia ads
  (utm_campaign), the Maryland line otherwise. The prerendered HTML only knows the page, so the
  first render uses the page alone and the ad's state applies right after hydration.
*/
export function useClinicPhone(slug?: string): ClinicPhone {
  const hydrated = useHydrated()
  const search = useLocationSearch()
  const decided = stateFromSlug(slug) ?? (hydrated ? stateFromSearch(search) : null)
  const state = hydrated ? resolveClinicState({ slug, search, stored: readStoredState() }) : (decided ?? 'MD')

  useEffect(() => {
    if (!hydrated || !decided) return
    try {
      window.sessionStorage.setItem(CLINIC_STATE_STORAGE_KEY, decided)
    } catch {
      // Storage can be blocked. The number still follows the page and the URL.
    }
  }, [hydrated, decided])

  return clinicPhoneForState(state)
}
