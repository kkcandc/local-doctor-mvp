import type { ClinicState } from '../clinicPhones'

/*
  Ad-matched headlines. An ad group can add ?h=<key> to its final URL so the H1 echoes the search,
  for example ?h=tested on testing keywords shows "Getting tested for dementia in Maryland".
  Without the parameter, or with an unknown key, the page keeps its own headline. The prerendered
  HTML always has the page's own headline; the ad headline applies after hydration.
  Copy rules: no speed claims, no online test or diagnosis claims, no drug names.
*/

export const HEADLINE_PARAM = 'h'

export const headlineKeys = ['tested', 'specialist'] as const
export type HeadlineKey = (typeof headlineKeys)[number]

type Topic = { tested: string; specialist: string }

const topics: Record<'dementia' | 'alzheimers' | 'memory', Topic> = {
  dementia: { tested: 'dementia', specialist: 'a dementia specialist' },
  alzheimers: { tested: "Alzheimer's", specialist: "an Alzheimer's specialist" },
  memory: { tested: 'memory problems', specialist: 'a memory specialist' },
}

const stateNames: Record<ClinicState, string> = { MD: 'Maryland', VA: 'Virginia' }

function topicForPath(pathname: string): Topic {
  const path = pathname.toLowerCase()
  if (path.includes('alzheimers')) return topics.alzheimers
  if (path.includes('memory')) return topics.memory
  return topics.dementia
}

export function isHeadlineKey(value: string): value is HeadlineKey {
  return (headlineKeys as readonly string[]).includes(value)
}

export function adHeadline(search: string, state: ClinicState, pathname: string): string | null {
  let key: string
  try {
    key = (new URLSearchParams(search).get(HEADLINE_PARAM) ?? '').trim().toLowerCase()
  } catch {
    return null
  }
  if (!isHeadlineKey(key)) return null
  const topic = topicForPath(pathname)
  const state_ = stateNames[state]
  if (key === 'tested') return `Getting tested for ${topic.tested} in ${state_}`
  return `See ${topic.specialist} in ${state_}, by video`
}
