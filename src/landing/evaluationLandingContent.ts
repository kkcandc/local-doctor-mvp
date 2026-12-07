import type { RichText } from '../services/servicePages'

/*
  Copy for the redesigned /dementia-evaluation and /alzheimers-evaluation landing pages (rendered
  by EvaluationLandingPage.tsx). The other landing pages keep using landingContent.ts. The page
  title, description, and canonical for these two slugs still come from landingMeta.ts.

  The "what to expect" and "who it is for" sections are not here: the page reads them from the
  Memory evaluation service page (servicePages.ts), so a change there shows on these pages too.
  No dashes (en or em) anywhere in this copy.
*/

export const evaluationLandingSlugs = ['dementia-evaluation', 'alzheimers-evaluation'] as const

export type EvaluationLandingSlug = (typeof evaluationLandingSlugs)[number]

export function isEvaluationLandingSlug(slug: string): slug is EvaluationLandingSlug {
  return (evaluationLandingSlugs as readonly string[]).includes(slug)
}

// The primary buttons and the header button say these, and go to the on-site /evaluation form.
export const evaluationHeaderLabel = 'Start evaluation'
export const evaluationHeroLabel = 'Get an answer now'
export const bookSpecialistLabel = 'Or book a specialist now'

export const evaluationHero = {
  h1: 'Is it just aging, or something more?',
  subhead:
    "Occasional forgetfulness is a normal part of life, but ongoing or worsening memory changes are worth talking through with a specialist. If you're thinking about it, it's time to talk about it.",
  bullets: [
    'Free full evaluation by a cognitive specialist, no frills or obligations',
    'All of our doctors are rigorously vetted and in the top 2% of their field',
    'No insurance or referral needed',
    'Trusted by over 3,000 people just like you',
  ],
  // Icons are chosen in the component, in this order.
  pills: ['Board-certified clinicians', 'No surprise bills', 'Virtual care from your home'],
}

export const signsSection = {
  title: 'What are signs of memory & thinking issues?',
  intro:
    'You may dismiss minor memory and thinking issues at first. These changes could become more common and progress over time and could be due to many reasons. A full evaluation by our specialists will get you tailored guidance on what is best for you.',
  // Icon names map to lucide icons in the component.
  cards: [
    { icon: 'words', text: 'Trouble finding the right words' },
    { icon: 'money', text: 'Occasional mistakes with managing finances or household bills' },
    { icon: 'calendar', text: 'Forgetting appointments for upcoming events' },
    { icon: 'place', text: 'Trouble recalling the day of the week or place' },
    { icon: 'keys', text: 'Misplacing important items like keys or phone' },
  ],
} as const

export const notSureSection = {
  title: 'Not sure if this care is right for you?',
  // The phone number follows this text (a tel: link) and the rest follows the number.
  beforePhone: 'Call or text us now at ',
  afterPhone: " or fill out the form below and we will let you know if you're a good fit.",
  typeformId: '01M64J1XGXT19BH7GGWPKJ243K',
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

export const evaluationFaqs: Record<EvaluationLandingSlug, EvaluationFaq[]> = {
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
