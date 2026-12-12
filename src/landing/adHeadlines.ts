import {
  CLINIC_STATE_STORAGE_KEY,
  MARYLAND_CAMPAIGN_IDS,
  VIRGINIA_CAMPAIGN_IDS,
  stateFromSlug,
  type ClinicState,
} from '../clinicPhones'

/*
  Ad-matched headlines. An ad group adds ?h=<key> to its final URL (through the ad group final URL
  suffix, after utm_campaign={campaignid}) so the H1 and the subhead echo the search, with the
  visitor's state filled in. For example ?h=tested on testing keywords shows "Getting tested for
  dementia in Maryland". Without the parameter, or with an unknown key, the page keeps its own
  headline and subhead.

  The topic (dementia, Alzheimer's, memory) comes from the key when the key names one
  (h=alzheimers, or a topic after a dash such as h=diagnosis-alzheimers), otherwise from the page path: a path with "alzheimers" is Alzheimer's, a path with
  "memory" is memory, anything else is dementia.

  The state follows the same order as the phone number (clinicPhones.ts): the page's own state,
  then the ad's campaign id in utm_campaign, then the state remembered for the visit, then Maryland.

  No layout shift: the prerendered HTML has the page's own headline. An inline script that runs
  right after the page markup (adCopyScript, added by scripts/prerender.mjs) puts the ad headline
  in place before the first paint, and the app's first render computes the same text from the
  same URL, so hydration matches and nothing moves. resolveAdCopy and inlineClinicState are
  serialized into that script with Function.prototype.toString, so they must stay self-contained:
  no imports, no helpers from outside their own bodies, only their arguments.

  Copy rules: no speed claims, no online test or diagnosis claims, no drug names, no new facts.
  Every claim below is already on the site (board-certified neurologist in Maryland, a clinician
  licensed in Virginia for Virginia visits, video visits from home,
  Medicare accepted, no referral needed, a family member can join, labs or imaging at local sites
  only if ordered).
*/

export const HEADLINE_PARAM = 'h'

export const headlineKeys = [
  'tested',
  'evaluation',
  'specialist',
  'doctor',
  'near-me',
  'neurologist',
  'diagnosis',
  'know',
  'second-opinion',
  'dementia',
  'alzheimers',
  'memory',
] as const
export type HeadlineKey = (typeof headlineKeys)[number]

// Ad-group headline keys for the treatment pages (/treatments, /services/leqembi, /services/kisunla).
// Kept separate from headlineKeys because the general evaluation/doctor landing pages never name drugs.
export const treatmentHeadlineKeys = [
  'infusion',
  'infusion-cost',
  'leqembi',
  'leqembi-cost',
  'kisunla',
  'kisunla-cost',
  'donanemab',
] as const
export type TreatmentHeadlineKey = (typeof treatmentHeadlineKeys)[number]

export type AdCopy = { h1: string; subhead: string }

type TopicName = 'dementia' | 'alzheimers' | 'memory'

type TopicWords = {
  // "Getting tested for ___"
  tested: string
  // "___ evaluation"
  Title: string
  specialist: string
  doctor: string
  Doctor: string
  neurologist: string
  diagnosed: string
  worried: string
  diagnosis: string
}

export type AdCopyConfig = {
  param: string
  aliases: Record<string, string>
  topicKeys: Record<string, TopicName>
  topics: Record<TopicName, TopicWords>
  states: Record<ClinicState, string>
  copy: Record<string, AdCopy>
  treatmentAliases: Record<string, string>
  treatmentCopy: Record<string, AdCopy>
  // Wording swaps per state, applied in order after the template is filled.
  stateWords: Record<string, ReadonlyArray<readonly [string, string]>>
}

const subheads = {
  evaluation:
    'A board-certified neurologist reviews symptoms, history, and past results with you by video, then explains which tests, if any, make sense next.',
  tested:
    'Testing starts with a visit. A board-certified neurologist reviews symptoms and history by video, then orders labs or imaging at local sites only if they make sense.',
  specialist: 'Video visits from home with a board-certified neurologist. Medicare accepted. No referral needed.',
  doctor: 'Video visits from home with a board-certified neurologist. A family member is welcome to join. Medicare accepted.',
  nearMe:
    'No drive to an office for the visit. You meet a board-certified neurologist by video from home, and any labs or imaging that are ordered happen at sites near you.',
  neurologist:
    'A board-certified neurologist reviews symptoms, history, and past results with you and your family by video, and explains what comes next.',
  diagnosis:
    'There is no single test. A board-certified neurologist reviews symptoms and history by video, orders labs or imaging at local sites only if needed, and goes over the results with you.',
  know: 'An online quiz cannot tell you. A board-certified neurologist reviews what you or your family have noticed, by video, and explains which tests, if any, make sense next.',
  secondOpinion:
    'A board-certified neurologist reviews your records, past tests, and history by video, and explains what they show and what could come next.',
}

export const adCopyConfig: AdCopyConfig = {
  param: HEADLINE_PARAM,
  // Spellings an ad group might use for the same key.
  aliases: {
    test: 'tested',
    testing: 'tested',
    'get-tested': 'tested',
    eval: 'evaluation',
    evaluations: 'evaluation',
    assessment: 'evaluation',
    specialists: 'specialist',
    doctors: 'doctor',
    near: 'near-me',
    nearme: 'near-me',
    near_me: 'near-me',
    neurology: 'neurologist',
    neurologists: 'neurologist',
    diagnosed: 'diagnosis',
    diagnose: 'diagnosis',
    questions: 'know',
    'know-if': 'know',
    second: 'second-opinion',
    secondopinion: 'second-opinion',
    second_opinion: 'second-opinion',
    alzheimer: 'alzheimers',
    "alzheimer's": 'alzheimers',
    alz: 'alzheimers',
  },
  topicKeys: { dementia: 'dementia', alzheimers: 'alzheimers', memory: 'memory' },
  topics: {
    dementia: {
      tested: 'dementia',
      Title: 'Dementia',
      specialist: 'a dementia specialist',
      doctor: 'a dementia doctor',
      Doctor: 'A dementia doctor',
      neurologist: 'a dementia neurologist',
      diagnosed: 'How is dementia diagnosed?',
      worried: 'Worried it might be dementia?',
      diagnosis: 'a dementia diagnosis',
    },
    alzheimers: {
      tested: "Alzheimer's",
      Title: "Alzheimer's",
      specialist: "an Alzheimer's specialist",
      doctor: "an Alzheimer's doctor",
      Doctor: "An Alzheimer's doctor",
      neurologist: "an Alzheimer's neurologist",
      diagnosed: "How is Alzheimer's diagnosed?",
      worried: "Worried it might be Alzheimer's?",
      diagnosis: "an Alzheimer's diagnosis",
    },
    memory: {
      tested: 'memory problems',
      Title: 'Memory',
      specialist: 'a memory specialist',
      doctor: 'a memory doctor',
      Doctor: 'A memory doctor',
      neurologist: 'a neurologist for memory loss',
      diagnosed: 'What is causing the memory changes?',
      worried: 'Worried about memory changes?',
      diagnosis: 'a memory loss diagnosis',
    },
  },
  states: { MD: 'Maryland', VA: 'Virginia' },
  // {state} is the state name. Other {words} come from the topic.
  copy: {
    tested: { h1: 'Getting tested for {tested} in {state}', subhead: subheads.tested },
    evaluation: { h1: '{Title} evaluation in {state}, by video', subhead: subheads.evaluation },
    dementia: { h1: '{Title} evaluation in {state}, by video', subhead: subheads.evaluation },
    alzheimers: { h1: '{Title} evaluation in {state}, by video', subhead: subheads.evaluation },
    memory: { h1: '{Title} evaluation in {state}, by video', subhead: subheads.evaluation },
    specialist: { h1: 'See {specialist} in {state}, by video', subhead: subheads.specialist },
    doctor: { h1: 'See {doctor} in {state}, by video', subhead: subheads.doctor },
    'near-me': { h1: '{Doctor} near you in {state}, by video from home', subhead: subheads.nearMe },
    neurologist: { h1: 'See {neurologist} in {state}, by video', subhead: subheads.neurologist },
    diagnosis: { h1: '{diagnosed} Start with a neurologist in {state}', subhead: subheads.diagnosis },
    know: { h1: '{worried} Talk with a neurologist in {state}', subhead: subheads.know },
    'second-opinion': { h1: 'A second opinion on {diagnosis} in {state}', subhead: subheads.secondOpinion },
  },
  treatmentAliases: {
    lecanemab: 'leqembi',
    'lecanemab-cost': 'leqembi-cost',
    'donanemab-cost': 'kisunla-cost',
    infusions: 'infusion',
    'alzheimers-infusion': 'infusion',
    cost: 'infusion-cost',
  },
  treatmentCopy: {
    infusion: {
      h1: "Alzheimer's infusion treatments in {state}",
      subhead:
        "Leqembi and Kisunla are FDA-approved infusions for early Alzheimer's. Start with a virtual visit with a board-certified neurologist to check eligibility and insurance coverage.",
    },
    'infusion-cost': {
      h1: "Alzheimer's infusion cost and coverage in {state}",
      subhead:
        'Most patients access care through Medicare, Medicaid, or major health plans. Book a virtual visit and we will verify your insurance and eligibility before you commit.',
    },
    leqembi: {
      h1: 'Leqembi (lecanemab) infusion treatment in {state}',
      subhead:
        'Start with a virtual visit with a board-certified neurologist to confirm if Leqembi is right for you, verify your insurance coverage, and coordinate local infusions.',
    },
    'leqembi-cost': {
      h1: 'Leqembi cost and insurance coverage in {state}',
      subhead:
        'Most patients access care through Medicare, Medicaid, or major health plans. We verify your insurance and walk through your specific coverage before you commit.',
    },
    kisunla: {
      h1: 'Kisunla (donanemab) infusion treatment in {state}',
      subhead:
        'Start with a virtual visit with a board-certified neurologist to confirm if Kisunla is right for you, verify your insurance coverage, and coordinate local infusions.',
    },
    'kisunla-cost': {
      h1: 'Kisunla cost and insurance coverage in {state}',
      subhead:
        'Most patients access care through Medicare, Medicaid, or major health plans. We verify your insurance and walk through your specific coverage before you commit.',
    },
    donanemab: {
      h1: 'Donanemab (Kisunla) infusion treatment in {state}',
      subhead:
        'Start with a virtual visit with a board-certified neurologist to confirm if Kisunla (donanemab) is right for you, verify your insurance coverage, and coordinate local infusions.',
    },
  },
  /*
    The neurologist named on the site holds a Maryland license, not a Virginia one, so Virginia copy
    says "a clinician licensed in Virginia" and "specialist" instead of claiming a neurologist.
  */
  stateWords: {
    VA: [
      ['Top rated neurology doctors in the country', 'Top rated neurology specialists in the country'],
      ['a neurologist for memory loss', 'a memory specialist'],
      ['Board-certified clinicians', 'Clinicians licensed in Virginia'],
      ['Board certified clinicians', 'Clinicians licensed in Virginia'],
      ['Board-certified neurologist', 'Clinician licensed in Virginia'],
      ['A board-certified neurologist', 'A clinician licensed in Virginia'],
      ['a board-certified neurologist', 'a clinician licensed in Virginia'],
      [' neurologist', ' specialist'],
    ],
  },
}

// Self-contained (serialized into the inline script). Returns null for a missing or unknown key.
export function resolveAdCopy(config: AdCopyConfig, search: string, state: string, pathname: string): AdCopy | null {
  let raw: string
  try {
    raw = (new URLSearchParams(search).get(config.param) || '').trim().toLowerCase()
  } catch {
    return null
  }
  const has = (object: object, name: string) => Object.prototype.hasOwnProperty.call(object, name)
  const path = String(pathname || '').toLowerCase()
  const stateName = (config.states as Record<string, string>)[state] || config.states.MD
  const isTreatmentPath =
    path === '/treatments' ||
    path === '/treatments/' ||
    path === '/services/leqembi' ||
    path === '/services/leqembi/' ||
    path === '/services/kisunla' ||
    path === '/services/kisunla/'
  if (isTreatmentPath && config.treatmentCopy) {
    const tKey = has(config.treatmentAliases, raw) ? config.treatmentAliases[raw] : raw
    if (has(config.treatmentCopy, tKey)) {
      const tEntry = config.treatmentCopy[tKey]
      const fillState = (template: string) => template.replace(/\{state\}/g, stateName)
      return {
        h1: stateWords(config, state, fillState(tEntry.h1)),
        subhead: stateWords(config, state, fillState(tEntry.subhead)),
      }
    }
  }
  // A key can name its topic after a dash, for example h=diagnosis-alzheimers on a dementia page.
  let suffixTopic = ''
  const dash = raw.lastIndexOf('-')
  if (dash > 0 && has(config.topicKeys, raw.slice(dash + 1))) {
    const base = raw.slice(0, dash)
    const baseKey = has(config.aliases, base) ? config.aliases[base] : base
    if (has(config.copy, baseKey)) {
      suffixTopic = raw.slice(dash + 1)
      raw = base
    }
  }
  const key = has(config.aliases, raw) ? config.aliases[raw] : raw
  if (!has(config.copy, key)) return null
  const fromPath = path.indexOf('alzheimer') !== -1 ? 'alzheimers' : path.indexOf('memory') !== -1 ? 'memory' : 'dementia'
  const topicName = suffixTopic ? config.topicKeys[suffixTopic] : has(config.topicKeys, key) ? config.topicKeys[key] : fromPath
  const topic = config.topics[topicName as TopicName] as unknown as Record<string, string>
  const fill = (template: string) =>
    template.replace(/\{(\w+)\}/g, (match: string, word: string) => (word === 'state' ? stateName : has(topic, word) ? topic[word] : match))
  const entry = config.copy[key]
  return { h1: stateWords(config, state, fill(entry.h1)), subhead: stateWords(config, state, fill(entry.subhead)) }
}

// Self-contained (serialized into the inline script). The state's wording swaps, or the text as is.
export function stateWords(config: AdCopyConfig, state: string, text: string): string {
  const swaps = Object.prototype.hasOwnProperty.call(config.stateWords, state) ? config.stateWords[state] : []
  let out = text
  for (let i = 0; i < swaps.length; i += 1) out = out.split(swaps[i][0]).join(swaps[i][1])
  return out
}

export type InlineStateConfig = { va: readonly string[]; md: readonly string[]; storageKey: string }

export const inlineStateConfig: InlineStateConfig = {
  va: VIRGINIA_CAMPAIGN_IDS,
  md: MARYLAND_CAMPAIGN_IDS,
  storageKey: CLINIC_STATE_STORAGE_KEY,
}

/*
  Self-contained copy of resolveClinicState (clinicPhones.ts) for the inline script: the page's own
  state, then utm_campaign, then ?state=, then the remembered state, then Maryland.
  tests/ad-headlines.spec.ts checks that both give the same answer.
*/
export function inlineClinicState(config: InlineStateConfig, pageState: string | null, search: string, stored: string | null): ClinicState {
  if (pageState === 'MD' || pageState === 'VA') return pageState
  let params: URLSearchParams
  try {
    params = new URLSearchParams(search)
  } catch {
    return stored === 'MD' || stored === 'VA' ? stored : 'MD'
  }
  const campaign = params.get('utm_campaign') || ''
  const ids = campaign.match(/\d+/g) || []
  for (let i = 0; i < ids.length; i += 1) if (config.va.indexOf(ids[i]) !== -1) return 'VA'
  for (let i = 0; i < ids.length; i += 1) if (config.md.indexOf(ids[i]) !== -1) return 'MD'
  const stateParam = (params.get('state') || '').trim().toUpperCase()
  if (stateParam === 'VA') return 'VA'
  if (stateParam === 'MD') return 'MD'
  return stored === 'MD' || stored === 'VA' ? stored : 'MD'
}

function readStoredState(): string | null {
  try {
    return window.sessionStorage.getItem(CLINIC_STATE_STORAGE_KEY)
  } catch {
    return null
  }
}

export function isHeadlineKey(value: string): value is HeadlineKey {
  return (headlineKeys as readonly string[]).includes(value)
}

// The ad copy for this visit in the browser, or null on the server and when no key applies.
export function clientAdCopy(slug?: string): AdCopy | null {
  if (typeof window === 'undefined') return null
  const state = inlineClinicState(inlineStateConfig, stateFromSlug(slug), window.location.search, readStoredState())
  return resolveAdCopy(adCopyConfig, window.location.search, state, window.location.pathname)
}

// The visitor's state in the browser (same order as the inline script), or null on the server.
export function clientState(slug?: string): ClinicState | null {
  if (typeof window === 'undefined') return null
  return inlineClinicState(inlineStateConfig, stateFromSlug(slug), window.location.search, readStoredState())
}

// Text with the visitor's state wording (data-ad-words), matching what the inline script wrote.
export function clientStateWords(text: string, slug?: string): string {
  const state = clientState(slug)
  return state ? stateWords(adCopyConfig, state, text) : text
}

// Kept for callers and tests that pass the state themselves.
export function adHeadline(search: string, state: ClinicState, pathname: string): string | null {
  return resolveAdCopy(adCopyConfig, search, state, pathname)?.h1 ?? null
}

/*
  Inline script for prerendered pages, placed right after the page markup. Elements marked
  data-ad-h1 and data-ad-subhead get the ad copy; data-ad-state on the H1 is the page's own state,
  if it has one. Without ad copy, the H1 and subhead get the state's wording swaps (stateWords),
  and so does every element marked data-ad-words; elements marked data-ad-va get that attribute's
  text for Virginia visitors. It changes text only, before the first paint.
*/
export function adCopyScript(): string {
  return `(function(){try{var h=document.querySelector('[data-ad-h1]');var resolve=${resolveAdCopy.toString()};var stateWords=${stateWords.toString()};var stateFor=${inlineClinicState.toString()};var config=${JSON.stringify(adCopyConfig)};var stored=null;try{stored=sessionStorage.getItem(${JSON.stringify(CLINIC_STATE_STORAGE_KEY)})}catch(e){}var state=stateFor(${JSON.stringify(inlineStateConfig)},h?h.getAttribute('data-ad-state'):null,location.search,stored);var copy=resolve(config,location.search,state,location.pathname);var s=document.querySelector('[data-ad-subhead]');if(h&&copy){h.textContent=copy.h1;if(s)s.textContent=copy.subhead}else if(h){h.textContent=stateWords(config,state,h.textContent);if(s)s.textContent=stateWords(config,state,s.textContent)}var w=document.querySelectorAll('[data-ad-words]');for(var i=0;i<w.length;i++)w[i].textContent=stateWords(config,state,w[i].textContent);if(state==='VA'){var v=document.querySelectorAll('[data-ad-va]');for(var j=0;j<v.length;j++)v[j].textContent=v[j].getAttribute('data-ad-va')}}catch(e){}})()`
}
