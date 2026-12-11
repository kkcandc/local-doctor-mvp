import type { RichText } from '../services/servicePages'

/*
  What differs between the three evaluation landing pages that share one design
  (MemoryEvaluationLanding.tsx): /memory-evaluation, /dementia-evaluation, and /alzheimers-evaluation.
  Memory reads its FAQ, steps, fit, and More care from its service page (servicePages.ts). The dementia
  and Alzheimer's pages use the same steps and fit, the dementia evaluation page's More care row, and the
  FAQs below. Their title, description, and canonical still come from landingMeta.ts.
  No dashes (en or em) anywhere in this copy.
*/

export const evaluationLandingSlugs = ['memory-evaluation', 'dementia-evaluation', 'alzheimers-evaluation'] as const

export type EvaluationLandingSlug = (typeof evaluationLandingSlugs)[number]

export function isEvaluationLandingSlug(slug: string): slug is EvaluationLandingSlug {
  return (evaluationLandingSlugs as readonly string[]).includes(slug)
}

// The two pages with their own FAQ. /memory-evaluation uses its service page's.
export type TopicEvaluationSlug = Exclude<EvaluationLandingSlug, 'memory-evaluation'>

export function isTopicEvaluationSlug(slug: string): slug is TopicEvaluationSlug {
  return slug === 'dementia-evaluation' || slug === 'alzheimers-evaluation'
}

// The line under the "not sure" heading on the dementia and Alzheimer's pages. The phone number goes between.
export const topicNotSureCopy = {
  beforePhone: 'Call/text us at ',
  afterPhone: ' or fill out the form below and we can reach out to you to help you find out.',
}

// What the two topic pages call themselves where the memory evaluation service copy says "memory evaluation".
export const topicEvaluationNames: Record<TopicEvaluationSlug, string> = {
  'dementia-evaluation': 'dementia evaluation',
  'alzheimers-evaluation': "Alzheimer's evaluation",
}

const diagnosedAnswer = (condition: string) =>
  `Neurology specialists combine a medical history review, thinking and physical exams, and lab or imaging tests to spot signs of ${condition} and rule out other causes of memory problems.`

const differenceAnswer =
  "Dementia is an umbrella term for a group of symptoms that affect memory, thinking, and daily life. Alzheimer's disease is a specific progressive brain disease and the most common cause of dementia. Other common causes of dementia are Vascular Dementia, Lewy body dementia, and frontotemporal dementia."

const normalAgingAnswer =
  "No, it's not. Early signs often include trouble remembering recent events, misplacing items, difficulty finding words, struggling with familiar tasks or decisions, and shifts in mood or social withdrawal."

const virtualVisitNeededAnswer =
  'Yes, you need to speak with a doctor on a virtual visit to review symptoms, history, medications, and any prior results to explain what they mean and what to do next.'

const howVisitWorksAnswer =
  "To join the virtual visit we will provide you with a video link that you will click at the time of the visit from a laptop or mobile phone of your choice. The link will then provide step by step instructions on what exactly to do to join the visit. Don't worry, we have a human from our care team on stand by at all times to help ensure it goes smoothly."

const treatmentAnswer = (): RichText => [
  "That depends on the cause. Your clinician explains options and risks before anything starts. If you qualify for an Alzheimer's treatment such as ",
  { slug: 'leqembi', text: 'Leqembi' },
  ' or ',
  { slug: 'kisunla', text: 'Kisunla' },
  ', it can slow down the progression of symptoms.',
]

const insuranceAnswer =
  'We will be providing one free evaluation per person, so insurance would not be billed or needed for that visit. Any testing that is needed outside of that visit could go through your insurance, but that transaction would be directly between you and the labwork or imaging center you choose (Local Doctor would not be involved in that transaction).'

export type EvaluationFaq = { question: string; answer: RichText }

export const evaluationFaqs: Record<TopicEvaluationSlug, EvaluationFaq[]> = {
  'dementia-evaluation': [
    { question: 'How is Dementia diagnosed?', answer: [diagnosedAnswer('dementia')] },
    { question: "What is the difference between dementia and Alzheimer's?", answer: [differenceAnswer] },
    { question: 'Is dementia a normal part of aging?', answer: [normalAgingAnswer] },
    { question: 'Is a virtual visit needed to diagnose dementia?', answer: [virtualVisitNeededAnswer] },
    { question: 'How does the virtual visit take place?', answer: [howVisitWorksAnswer] },
    { question: 'What treatment options are there for Dementia?', answer: treatmentAnswer() },
    { question: 'Will insurance cover this?', answer: [insuranceAnswer] },
  ],
  'alzheimers-evaluation': [
    { question: "How is Alzheimer's disease diagnosed?", answer: [diagnosedAnswer("Alzheimer's")] },
    { question: 'What is the difference between dementia and Alzheimer\'s?', answer: [differenceAnswer] },
    { question: "Is Alzheimer's a normal part of aging?", answer: [normalAgingAnswer] },
    { question: "Is a virtual visit needed to diagnose Alzheimer's?", answer: [virtualVisitNeededAnswer] },
    { question: 'How does the virtual visit take place?', answer: [howVisitWorksAnswer] },
    { question: "What treatment options are there for Alzheimer's?", answer: treatmentAnswer() },
    { question: 'Will insurance cover this?', answer: [insuranceAnswer] },
  ],
}
