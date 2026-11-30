import { clientAdCopy, clientState, clientStateWords, type AdCopy } from './adHeadlines'

/*
  The page's own headline and subhead, or the ad-matched ones (see adHeadlines.ts). On the server
  this is the page's own copy. In the browser the first render already uses the ad copy: the
  inline script has put the same text in the prerendered HTML before hydration, so React finds
  matching text and nothing is replaced or shifted.
*/
export function useAdCopy(fallback: AdCopy, slug?: string): AdCopy {
  return clientAdCopy(slug) ?? { h1: clientStateWords(fallback.h1, slug), subhead: clientStateWords(fallback.subhead, slug) }
}

// Text marked data-ad-words: the state's wording swaps, set before paint by the inline script.
export function useStateWords(text: string, slug?: string): string {
  return clientStateWords(text, slug)
}

// Text marked data-ad-va: the Virginia text for Virginia visitors.
export function useVaText(text: string, vaText: string, slug?: string): string {
  return clientState(slug) === 'VA' ? vaText : text
}

export function useAdHeadline(fallback: string, slug?: string): string {
  return useAdCopy({ h1: fallback, subhead: '' }, slug).h1
}
