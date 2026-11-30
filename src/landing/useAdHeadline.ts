import { clientAdCopy, type AdCopy } from './adHeadlines'

/*
  The page's own headline and subhead, or the ad-matched ones (see adHeadlines.ts). On the server
  this is the page's own copy. In the browser the first render already uses the ad copy: the
  inline script has put the same text in the prerendered HTML before hydration, so React finds
  matching text and nothing is replaced or shifted.
*/
export function useAdCopy(fallback: AdCopy, slug?: string): AdCopy {
  return clientAdCopy(slug) ?? fallback
}

export function useAdHeadline(fallback: string, slug?: string): string {
  return useAdCopy({ h1: fallback, subhead: '' }, slug).h1
}
