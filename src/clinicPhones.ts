export const marylandPhone = '(240) 376-5730'
export const virginiaPhone = '(571) 609-5338'

export const publicPhone = marylandPhone

export type ClinicState = 'MD' | 'VA'

export const VIRGINIA_LANDING_SLUGS = ['alzheimers-doctor-virginia', 'memory-specialist-virginia'] as const
export const MARYLAND_LANDING_SLUGS = ['alzheimers-doctor-maryland', 'memory-specialist-maryland'] as const

/*
  Google Ads campaign ids by state. Every campaign carries the final URL suffix
  utm_campaign={campaignid}, so the landing URL says which state's ad was clicked.
  Add a new campaign here when one launches, or its visitors fall back to the Maryland number.
*/
export const VIRGINIA_CAMPAIGN_IDS = ['24533466180', '24533466183', '24553346854', '24547109939'] as const
export const MARYLAND_CAMPAIGN_IDS = ['24437868713', '24437868716', '24547109234', '24553346878'] as const

// The state a visitor's ad or page pointed to, kept for the browser session so /get-started and
// later pages show the same number. Only "MD" or "VA" is stored.
export const CLINIC_STATE_STORAGE_KEY = 'ld_clinic_state'

export function isVirginiaLandingSlug(slug: string): boolean {
  return (VIRGINIA_LANDING_SLUGS as readonly string[]).includes(slug)
}

export function isMarylandLandingSlug(slug: string): boolean {
  return (MARYLAND_LANDING_SLUGS as readonly string[]).includes(slug)
}

export function telHref(phone: string): string {
  return `tel:+1${phone.replace(/\D/g, '')}`
}

export type ClinicPhone = {
  state: ClinicState
  display: string
  href: string
  telephone: string
}

export function isClinicState(value: unknown): value is ClinicState {
  return value === 'MD' || value === 'VA'
}

// A state-specific landing page decides the state on its own.
export function stateFromSlug(slug?: string): ClinicState | null {
  if (!slug) return null
  if (isVirginiaLandingSlug(slug)) return 'VA'
  if (isMarylandLandingSlug(slug)) return 'MD'
  return null
}

// utm_campaign from the ad's final URL suffix. Ids are matched as whole digit runs.
export function stateFromSearch(search = ''): ClinicState | null {
  let campaign: string
  try {
    campaign = new URLSearchParams(search).get('utm_campaign') ?? ''
  } catch {
    return null
  }
  const ids = campaign.match(/\d+/g) ?? []
  if (ids.some((id) => (VIRGINIA_CAMPAIGN_IDS as readonly string[]).includes(id))) return 'VA'
  if (ids.some((id) => (MARYLAND_CAMPAIGN_IDS as readonly string[]).includes(id))) return 'MD'
  return null
}

/*
  Order: the page's own state (a Virginia or Maryland page), then the ad's campaign, then the
  state remembered from earlier in the session, then Maryland.
*/
export function resolveClinicState({
  slug,
  search,
  stored,
}: {
  slug?: string
  search?: string
  stored?: string | null
}): ClinicState {
  return stateFromSlug(slug) ?? stateFromSearch(search) ?? (isClinicState(stored) ? stored : 'MD')
}

export function clinicPhoneForState(state: ClinicState): ClinicPhone {
  if (state === 'VA') {
    return {
      state,
      display: virginiaPhone,
      href: telHref(virginiaPhone),
      telephone: '+1-571-609-5338',
    }
  }
  return {
    state,
    display: marylandPhone,
    href: telHref(marylandPhone),
    telephone: '+1-240-376-5730',
  }
}

// Page-only decision, used where no browser state exists (prerender, static head tags).
export function clinicPhoneForLanding(slug?: string): ClinicPhone {
  return clinicPhoneForState(stateFromSlug(slug) ?? 'MD')
}
