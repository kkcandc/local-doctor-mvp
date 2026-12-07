import type { LandingFunnel } from './destinations'
import type { LandingSlug } from './landingMeta'

/*
  Copy for the intent landing pages. Every claim here has to be backed by
  existing site copy or the compliance pages: no credentials, wait times,
  prices, outcome rates, or promises of diagnosis, eligibility, or medication.
  Keep screening, evaluation, and diagnosis as separate ideas.

  Exception: 'memory-evaluation', 'dementia-evaluation', and 'alzheimers-evaluation' have their own
  design (MemoryEvaluationLanding.tsx) with approved hero claims ("Free", "top 2%", "over 3,000
  people"). Only their h1, subhead, and ctaLabel are read by that page and the head tags; the rest of
  their entries is left over from the old layout.
*/

export type LandingCard = { title: string; copy: string; label?: string }
export type LandingStep = { title: string; copy: string }
export type LandingColumn = { title: string; items: string[]; ctaLocation?: string; ctaContext?: string }
export type LandingFaq = [question: string, answer: string]

export type LandingSection =
  | { kind: 'cards'; id?: string; eyebrow: string; title: string; intro?: string; items: LandingCard[]; columns?: 2 | 3 | 4 }
  | { kind: 'steps'; id?: string; eyebrow: string; title: string; intro?: string; steps: LandingStep[] }
  | { kind: 'checklist'; id?: string; eyebrow: string; title: string; intro?: string; items: string[]; note?: string }
  | { kind: 'split'; id?: string; eyebrow: string; title: string; intro?: string; columns: [LandingColumn, LandingColumn] }
  | { kind: 'callout'; id?: string; tone: 'note' | 'urgent'; title: string; copy: string }
  | { kind: 'providers'; id?: string; eyebrow: string; title: string; copy: string }
  | { kind: 'midCta'; title: string; copy: string }

export type LandingPageContent = {
  slug: LandingSlug
  funnel: LandingFunnel
  eyebrow: string
  h1: string
  subhead: string
  lede: string
  ctaLabel: string
  reassurance: string
  heroNote?: string
  heroSecondary?: { label: string; href: `#${string}` }
  // Optional text link beside the primary button. Intake goes to /get-started. location is a cta_click slot.
  secondaryLink?: { label: string; location: string }
  facts: { title: string; items: string[] }
  sections: LandingSection[]
  faqTitle: string
  faqs: LandingFaq[]
  closing: { title: string; copy: string }
  related: LandingSlug[]
}

export const relatedLabels: Record<LandingSlug, { title: string; copy: string }> = {
  'dementia-evaluation': { title: 'Dementia evaluation', copy: 'A virtual specialist visit to review concerns and next-step testing.' },
  'alzheimers-evaluation': { title: "Alzheimer's evaluation", copy: 'What an early Alzheimer\'s workup can include, and how it starts.' },
  'memory-evaluation': { title: 'Memory evaluation from home', copy: 'Paths for the person noticing changes and for worried family.' },
  'alzheimers-doctor-maryland': { title: 'Doctors serving Maryland', copy: 'Who you meet, how licensing works, and what stays local.' },
  'memory-specialist-maryland': { title: 'Memory specialist near you', copy: 'What happens by video and what happens at sites near you.' },
  'alzheimers-doctor-virginia': { title: 'Doctors serving Virginia', copy: 'Who you meet, how licensing works, and what stays local.' },
  'memory-specialist-virginia': { title: 'Memory specialist near you in Virginia', copy: 'What happens by video and what happens at sites near you.' },
  'alzheimers-second-opinion': { title: 'Second opinion', copy: 'A records-based review of an existing diagnosis or workup.' },
  'dementia-test-online': { title: 'Online dementia tests', copy: 'Screening, evaluation, and diagnosis, explained plainly.' },
  'memory-doctor-near-me': {
    title: 'Memory doctor near you',
    copy: 'A clinician licensed in MD or VA can see you by video from home, so the visit does not require a drive.',
  },
  'dementia-second-opinion': {
    title: 'Dementia second opinion',
    copy: "A neurologist reviews an existing dementia or Alzheimer's diagnosis and records.",
  },
  'how-is-dementia-diagnosed': {
    title: 'How dementia is diagnosed',
    copy: 'The steps doctors use, and how to start with a neurologist by video.',
  },
  'dementia-neurologist': {
    title: 'Dementia neurologist',
    copy: "A board-certified neurologist for dementia, Alzheimer's, and memory loss, by video.",
  },
  'alzheimers-blood-test': {
    title: "Alzheimer's blood test",
    copy: 'The pTau217 blood test, requested before a visit and reviewed with a neurologist.',
  },
}

// No visit-speed claim.
// Plans: the same list the /lp/b and /lp/c test pages show. No new plan claims.
export const acceptedPlans = ['Medicare', 'Medicaid', 'Aetna', 'CareFirst', 'Cigna', 'Kaiser', 'United'] as const

const heroReassurance =
  'Board-certified neurologist. We take Medicare, Medicaid, Aetna, CareFirst, Cigna, Kaiser and United, and check your coverage with you before the visit.'

// Virginia pages: the neurologist named on the site is licensed in Maryland, not Virginia.
const vaHeroReassurance =
  'Care from a clinician licensed in Virginia. We take Medicare, Medicaid, Aetna, CareFirst, Cigna, Kaiser and United, and check your coverage with you before the visit.'

// Trust points on every intent hero. No visit-speed claim.
const trustFacts = [
  'MD & VA video visits',
  'Board-certified neurologist',
  'Medicare accepted',
  'No referral needed',
]

const mdTrustFacts = [
  'Maryland video visits',
  'Board-certified neurologist',
  'Medicare accepted',
  'No referral needed',
]

const vaTrustFacts = [
  'Virginia video visits',
  'Virginia-licensed clinician',
  'Medicare accepted',
  'No referral needed',
]

const emergencyCallout: LandingSection = {
  kind: 'callout',
  tone: 'urgent',
  title: 'Sudden changes are an emergency.',
  copy: 'Sudden confusion, trouble speaking, facial drooping, or weakness on one side can be signs of a stroke or another emergency. Call 911. Do not wait for a form, a callback, or a virtual visit.',
}

const prepareChecklist = [
  'Insurance information',
  'A current medication list',
  'Recent test results or visit notes, if you have them',
  'The questions you and your family want to ask',
]

export const landingPages: Record<LandingSlug, LandingPageContent> = {
  'dementia-evaluation': {
    slug: 'dementia-evaluation',
    funnel: 'evaluationForm',
    ctaLabel: 'Start evaluation',
    reassurance: heroReassurance,
    eyebrow: 'Dementia evaluation',
    h1: 'Is it just aging, or something more?',
    subhead: "Occasional forgetfulness is a normal part of life, but ongoing or worsening memory changes are worth talking through with a specialist. If you're thinking about it, it's time to talk about it.",
    lede: "If it's memory loss, you'll know. If it's something treatable, you'll know that too. Either way you leave with a plan: what testing to do, what treatment options exist, and how to move forward. Medicare accepted, no referral needed.",
    heroSecondary: { label: 'How the evaluation works', href: '#how-it-works' },
    facts: {
      title: 'How this evaluation works',
      items: [...trustFacts],
    },
    sections: [
      {
        kind: 'cards',
        eyebrow: 'What the evaluation looks at',
        title: 'More than a memory score.',
        intro: 'A dementia evaluation is a clinician working through the full story with you. The specialist uses what you share to decide what, if anything, should be tested next.',
        columns: 4,
        items: [
          { title: 'Your concerns and timeline', copy: 'What changed, when it started, how it has progressed, and what family members have noticed at home.' },
          { title: 'Health history and medications', copy: 'Other conditions, past tests, and the medications you take, since several things besides dementia can affect thinking.' },
          { title: 'Daily life', copy: 'How the changes show up in everyday activities, from conversations and appointments to bills and household tasks.' },
          { title: 'What to test next', copy: 'Whether labs, imaging, or other tests are worth ordering. If they are, you complete them at local sites.' },
        ],
      },
      {
        kind: 'steps',
        id: 'how-it-works',
        eyebrow: 'How it works',
        title: 'From a short form to a clear next step.',
        steps: [
          { title: 'Send a request', copy: 'Fill out the short form, or call us. Either way, a team member follows up with you by phone.' },
          { title: 'Eligibility call', copy: 'We go over current concerns, daily activities, medical history, medications, and insurance, and confirm whether a specialist visit fits your needs.' },
          { title: 'Video visit with a specialist', copy: 'Plan for about an hour. You and a loved one share concerns and history, and the specialist explains their clinical summary and recommended plan.' },
          { title: 'Local testing, only if ordered', copy: 'If the plan includes new tests, you schedule them with a local lab (Quest or LabCorp) or imaging center.' },
          { title: 'Follow-up visit', copy: 'The specialist reviews results with you and your family and talks through the options that fit your situation.' },
        ],
      },
      {
        kind: 'callout',
        tone: 'note',
        title: 'An evaluation is not a guaranteed diagnosis or treatment plan.',
        copy: 'Some evaluations end with a clear answer. Others point to more testing, a different kind of care, or a referral elsewhere. If Local Doctor is not the right fit, the team will tell you why and suggest resources that may still help.',
      },
      {
        kind: 'checklist',
        eyebrow: 'Before the eligibility call',
        title: 'What to have handy.',
        items: prepareChecklist,
        note: 'Missing something? That is fine. Start the request and the team will follow up on anything else the specialist needs.',
      },
      { kind: 'midCta', title: 'Request a dementia evaluation.', copy: 'Nothing is booked until you have talked with our team and confirmed the visit.' },
    ],
    faqTitle: 'Dementia evaluation questions.',
    faqs: [
      ['How do I get tested for dementia?', "Testing starts with a neurologist's evaluation. The neurologist reviews your symptoms, history, medications, and any past results, then decides which memory tests, labs, or imaging make sense. Any labs happen at a Quest or LabCorp near you. This website does not test or diagnose."],
      ['Which states do you serve?', 'You need to be located in Maryland or Virginia during the visit, because the clinician must be licensed in the state where the patient is. Virtual visits are not available in other states at this time.'],
      ['Is there an office I go to?', 'No. Local Doctor is a virtual practice and visits happen by video. If labs or imaging are ordered, those are done in person at a local lab or imaging center.'],
      ['Do I need a referral from my doctor?', 'No referral is needed. Start with the short form or call our team, and we review eligibility and insurance with you before a visit is booked.'],
      ['Will I get a prescription?', 'Not from this website. If a medication is ever appropriate, that decision is made by the evaluating clinician after the evaluation and follows the law of the state where you are located.'],
      ['Who do I contact in a medical emergency?', 'Call 911 immediately. Local Doctor provides specialist evaluation and does not replace emergency care.'],
    ],
    closing: { title: 'Ready to request a dementia evaluation?', copy: 'Start with the short form or call our team. We review eligibility and insurance with you first.' },
    related: ['alzheimers-evaluation', 'memory-evaluation', 'alzheimers-second-opinion'],
  },

  'alzheimers-evaluation': {
    slug: 'alzheimers-evaluation',
    funnel: 'evaluationForm',
    ctaLabel: 'Start evaluation',
    reassurance: heroReassurance,
    eyebrow: "Alzheimer's evaluation",
    h1: 'Is it just aging, or something more?',
    subhead: "Occasional forgetfulness is a normal part of life, but ongoing or worsening memory changes are worth talking through with a specialist. If you're thinking about it, it's time to talk about it.",
    lede: 'You leave with a plan: which tests may help, what treatment options may exist, and how to move forward. Medicare accepted, no referral needed.',
    heroSecondary: { label: 'How the evaluation works', href: '#how-it-works' },
    facts: {
      title: 'What to expect',
      items: [...trustFacts],
    },
    sections: [
      {
        kind: 'cards',
        eyebrow: "What an Alzheimer's workup can include",
        title: 'Your specialist decides which tests make sense.',
        intro: 'Every workup is different. Some people need several of these, and some need none. The point is to order what will actually help answer your question.',
        columns: 2,
        items: [
          { title: 'History and cognitive assessment', copy: 'A detailed conversation during the video visit about symptoms, timeline, daily function, and family history.' },
          { title: 'Blood work', copy: 'Labs at a local Quest or LabCorp location, when your specialist orders them.' },
          { title: 'Brain imaging', copy: 'An MRI or other imaging at a local imaging center, and a review of any prior imaging you already have.' },
          { title: 'Biomarker or genetic testing', copy: 'Tests such as amyloid biomarkers or APOE, discussed only when the clinician thinks the result would inform the plan.' },
        ],
      },
      {
        kind: 'callout',
        tone: 'note',
        title: 'Treatment questions come after the workup, not before.',
        copy: "Newer FDA-approved therapies for early Alzheimer's are not right for everyone and carry real risks. Whether any treatment is appropriate is a clinical decision made with your specialist after evaluation and testing. This page does not promise eligibility for any medication.",
      },
      {
        kind: 'steps',
        id: 'how-it-works',
        eyebrow: 'How it works',
        title: "The path through an Alzheimer's evaluation.",
        steps: [
          { title: 'Request a review', copy: 'Send the short form or call us, and a team member follows up by phone.' },
          { title: 'Eligibility call', copy: 'We confirm insurance and whether your needs fit a visit with our neurology team.' },
          { title: 'Specialist video visit', copy: 'About an hour. The specialist shares a clinical summary and a plan, which may include orders for labs, genetic testing, or imaging.' },
          { title: 'Results and options', copy: 'After local testing, a follow-up visit covers what the results show and the paths that fit you, including referrals to other care.' },
        ],
      },
      {
        kind: 'checklist',
        eyebrow: 'Records that help',
        title: 'If you have past results, gather them.',
        items: [
          'Earlier memory or cognitive test results',
          'Brain MRI, CT, or PET reports',
          'Recent bloodwork',
          'Notes from a neurologist or primary care visit',
          'A current medication list',
        ],
        note: 'You do not need all of these to start. Bring what you have to the eligibility call.',
      },
      { kind: 'midCta', title: "Start an Alzheimer's evaluation request.", copy: 'A team member will call to review eligibility and insurance before scheduling.' },
    ],
    faqTitle: "Alzheimer's evaluation questions.",
    faqs: [
      ["Can a video visit tell me whether I have Alzheimer's?", 'The video visit is where the evaluation starts. A diagnosis often depends on testing ordered afterward and reviewed with you at a follow-up visit. Nothing on this website or in the evaluation form makes a diagnosis.'],
      ["What if I already have a diagnosis of mild cognitive impairment or Alzheimer's?", 'Tell us during the eligibility call. Prior diagnoses and records help the specialist focus the visit. If you mainly want a fresh look at an existing diagnosis, our second opinion page explains that path.'],
      ["Does Local Doctor treat Alzheimer's?", 'Local Doctor focuses on evaluation, diagnosis, and treatment eligibility. If a treatment is appropriate and you choose to proceed, the team coordinates it with a local site. If other care fits better, the team helps with referrals.'],
      ['How much will this cost?', 'Coverage depends on your plan. The team reviews your insurance during the eligibility call, before anything is booked. Costs for labs and imaging depend on the sites you use and your coverage.'],
      ['Can a family member join?', 'Yes. We prefer that a loved one joins the first visit with the patient when possible.'],
    ],
    closing: { title: "Questions about Alzheimer's? Start with a specialist.", copy: 'Request a virtual evaluation, or call our team to talk it through first.' },
    related: ['dementia-evaluation', 'alzheimers-second-opinion', 'alzheimers-doctor-maryland'],
  },

  'memory-evaluation': {
    slug: 'memory-evaluation',
    funnel: 'evaluationForm',
    ctaLabel: 'Start evaluation',
    reassurance: heroReassurance,
    eyebrow: 'Memory evaluation',
    h1: 'Is it just aging, or something more?',
    subhead: "Occasional forgetfulness is a normal part of life, but ongoing or worsening memory changes are worth talking through with a specialist. If you're thinking about it, it's time to talk about it.",
    lede: 'You leave with a plan: what testing may help, what else can affect memory, and how to move forward. Medicare accepted, no referral needed.',
    heroSecondary: { label: 'How the evaluation works', href: '#how-it-works' },
    facts: {
      title: 'Built for families',
      items: [...trustFacts],
    },
    sections: [
      {
        kind: 'split',
        eyebrow: 'Two ways in',
        title: 'Start from wherever you are.',
        columns: [
          {
            title: 'If you are the one noticing changes',
            items: [
              'Start the request yourself, whenever you are ready',
              'Tell us what you have noticed and roughly when it started',
              'Bring a family member or friend to the video visit if you can',
            ],
            ctaLocation: 'patient_path',
            ctaContext: 'Request an evaluation for yourself.',
          },
          {
            title: 'If you are worried about a loved one',
            items: [
              'You can start the request and talk with our team on their behalf',
              'The person being evaluated attends the video visit with you',
              'What you see at home helps the specialist understand the full picture',
            ],
            ctaLocation: 'caregiver_path',
            ctaContext: 'Request an evaluation for a family member.',
          },
        ],
      },
      {
        kind: 'cards',
        eyebrow: 'Common reasons people ask',
        title: 'You do not need to be certain something is wrong.',
        intro: 'These are examples, not a checklist. A change that worries you or your family is reason enough to ask a specialist.',
        columns: 4,
        items: [
          { title: 'Repeating or forgetting', copy: 'Asking the same questions, or losing track of recent conversations and plans.' },
          { title: 'Familiar tasks feel harder', copy: 'Trouble with bills, recipes, appointments, or routines that used to be easy.' },
          { title: 'Getting turned around', copy: 'Confusion about time or place, or getting lost somewhere familiar.' },
          { title: 'Changes others notice', copy: 'Shifts in mood, judgment, or personality that family or friends point out.' },
        ],
      },
      {
        kind: 'callout',
        tone: 'note',
        title: 'Memory changes have many possible causes.',
        copy: 'Sleep, mood, stress, medications, hearing, and other medical conditions can all affect memory. Part of an evaluation is looking at causes like these, not only dementia. A screening score or a form alone cannot sort that out.',
      },
      {
        kind: 'steps',
        id: 'how-it-works',
        eyebrow: 'How it works',
        title: 'What happens after you reach out.',
        steps: [
          { title: 'A short request or a call', copy: 'You tell us how to reach you, and a team member follows up by phone.' },
          { title: 'Eligibility call', copy: 'We talk through memory concerns, daily activities, history, medications, and insurance.' },
          { title: 'Video visit', copy: 'About an hour with a neurology specialist, with a loved one if possible. You leave with a summary and a plan.' },
          { title: 'Next steps', copy: 'Local testing if ordered, then a follow-up visit to go over results and options together.' },
        ],
      },
      {
        kind: 'checklist',
        eyebrow: 'What we do and do not do',
        title: 'Local Doctor is a medical evaluation service.',
        items: [
          'We do: specialist evaluation, testing recommendations, and a clear plan for next steps',
          'We do not: memory-care placement, residential care, or day programs',
          'We do not: ongoing daily caregiving or medication management, though we can suggest partner services when appropriate',
          'We do not: emergency care. Call 911 for sudden changes',
        ],
      },
    ],
    faqTitle: 'Memory evaluation questions.',
    faqs: [
      ['Do I need a diagnosis before asking for an evaluation?', 'No. Many people reach out with concerns and no diagnosis. If there is already a diagnosis, share it during the eligibility call.'],
      ['How long is the video visit?', 'Plan for about an hour. Use a device with video and audio, in a place with a strong Wi-Fi or data connection.'],
      ['Can I call on behalf of my spouse or parent?', 'Yes. We welcome family members who want to be part of the process, and we prefer that one joins the first visit with the patient.'],
      ['Is the online evaluation a memory test?', 'No. The evaluation form is not a diagnosis, and it does not replace a visit with a neurologist. A clinician reviews your situation by video.'],
      ['Can you help with memory care placement or daily caregiving?', 'That is not what Local Doctor does. Our focus is evaluation and treatment eligibility. If caregiving support is what you need, the team can suggest partner services where appropriate.'],
    ],
    closing: { title: 'Take the first step toward answers about memory.', copy: 'Start a request for yourself or someone you love, or call our team.' },
    related: ['dementia-evaluation', 'memory-specialist-maryland', 'dementia-test-online'],
  },

  'alzheimers-doctor-maryland': {
    slug: 'alzheimers-doctor-maryland',
    funnel: 'evaluation',
    ctaLabel: 'See open visit times',
    reassurance: heroReassurance,
    eyebrow: 'Serving Maryland by video',
    h1: "Talk to an Alzheimer's doctor in Maryland",
    subhead: 'A board-certified neurologist meets you by video from home, reviews what you are seeing, and explains in plain language what comes next.',
    lede: 'You leave with a plan: what testing may help, what treatment options may exist, and how to move forward. Medicare accepted, no referral needed.',
    heroSecondary: { label: 'How virtual visits work', href: '#how-virtual-visits-work' },
    facts: {
      title: 'Serving Maryland, virtually',
      items: [...mdTrustFacts],
    },
    sections: [
      {
        kind: 'cards',
        id: 'how-virtual-visits-work',
        eyebrow: 'How virtual visits work',
        title: 'What "serving Maryland" means here.',
        columns: 4,
        items: [
          { title: 'Virtual, not a local office', copy: 'Local Doctor does not run walk-in clinics in Maryland cities. Specialist visits happen by live video.' },
          { title: 'Licensed where you are', copy: 'The clinician must be licensed in the state where you are during the visit, so you need to be in Maryland for it.' },
          { title: 'Testing close to home', copy: 'If labs or imaging are ordered, you schedule them at a local lab such as Quest or LabCorp, or a local imaging center.' },
          { title: 'Alongside your doctors', copy: 'Our specialists do not replace your primary care doctor or other providers, and work with them as needed.' },
        ],
      },
      {
        kind: 'providers',
        eyebrow: 'Who you will meet',
        title: 'A board-certified neurologist licensed in Maryland.',
        copy: 'The clinicians who may see patients are listed by name, specialty, and state license on our Contact page, together with the company that operates Local Doctor.',
      },
      {
        kind: 'split',
        eyebrow: 'Is this the right fit?',
        title: 'Who this pathway is built for.',
        columns: [
          {
            title: 'Often a good fit',
            items: [
              'Memory or thinking changes that need a specialist look',
              "A diagnosis of mild cognitive impairment, dementia, or Alzheimer's you want reviewed",
              'Questions about whether further testing or treatment options apply',
            ],
          },
          {
            title: 'Other care may fit better',
            items: [
              'Sudden or emergency symptoms: call 911',
              'Day-to-day caregiving or medication management as the main need',
              'Moderate or severe dementia as the primary concern',
            ],
          },
        ],
      },
      {
        kind: 'steps',
        eyebrow: 'Getting started',
        title: 'Four steps, mostly from home.',
        steps: [
          { title: 'Pick a time or call', copy: 'Choose an open visit time on our calendar, or call us.' },
          { title: 'Eligibility call', copy: 'Our team calls to verify your insurance and review your history before the visit.' },
          { title: 'Video visit', copy: 'About an hour with the specialist. A loved one is welcome to join.' },
          { title: 'Local testing and follow-up', copy: 'Any ordered tests happen at local sites, then a follow-up visit covers results and options.' },
        ],
      },
    ],
    faqTitle: 'Questions about seeing a doctor through Local Doctor.',
    faqs: [
      ['Is Local Doctor a clinic I can visit in person?', 'No. Local Doctor is a virtual practice. Visits are by video. Only labs, imaging, and any treatment that is appropriate happen in person, at local sites.'],
      ['Which parts of Maryland do you serve?', 'Virtual visits are available when the patient is located in Maryland at the time of the visit. Lab and imaging appointments, if needed, are scheduled at sites near you.'],
      ['When are visits offered?', 'The scheduling calendar shows the open visit times. Pick one that works for you, and our team calls to review your history and insurance before the visit.'],
      ['Do you take my insurance?', 'The team verifies your insurance during the eligibility call and walks through your coverage before the visit.'],
      ['Will this replace my neurologist or primary care doctor?', 'No. Think of our team as an extension of your current doctors. Your existing provider relationships stay in place.'],
    ],
    closing: { title: 'Talk with a specialist serving Maryland.', copy: 'Pick an open visit time or call our team. We confirm eligibility and insurance with you before the visit.' },
    related: ['memory-specialist-maryland', 'memory-doctor-near-me', 'alzheimers-evaluation', 'alzheimers-second-opinion'],
  },

  'memory-specialist-maryland': {
    slug: 'memory-specialist-maryland',
    funnel: 'evaluation',
    ctaLabel: 'See open visit times',
    reassurance: heroReassurance,
    eyebrow: 'For families in Maryland',
    h1: 'Talk to a memory specialist in Maryland',
    subhead: 'A board-certified neurologist meets you by video from home, reviews memory changes, and explains in plain language what comes next.',
    lede: 'You leave with a plan: what testing to do near you, what options may fit, and how to move forward. Medicare accepted, no referral needed.',
    facts: {
      title: 'Near you, honestly',
      items: [...mdTrustFacts],
    },
    sections: [
      {
        kind: 'split',
        eyebrow: 'Online and nearby',
        title: 'What happens by video, and what happens near you.',
        columns: [
          {
            title: 'By phone or video',
            items: [
              'The eligibility call with our team',
              'Your visit with the neurology specialist, about an hour',
              'Your follow-up visit to review results and options',
            ],
          },
          {
            title: 'In person, near you',
            items: [
              'Blood work at a local Quest or LabCorp location, if ordered',
              'MRI or other imaging at a local imaging center, if ordered',
              'Treatment at a local site, only if it is appropriate and you choose it',
            ],
          },
        ],
      },
      {
        kind: 'cards',
        eyebrow: 'Getting ready for a video visit',
        title: 'A few things make the visit go smoothly.',
        columns: 4,
        items: [
          { title: 'A device with video and audio', copy: 'A phone, tablet, or computer with a working camera and microphone.' },
          { title: 'A strong connection', copy: 'Reliable Wi-Fi or data service so the video stays clear.' },
          { title: 'A private, quiet room', copy: 'Somewhere you can talk openly without being overheard.' },
          { title: 'Someone you trust', copy: 'A family member or care partner, if you would like one to join.' },
        ],
      },
      {
        kind: 'callout',
        tone: 'note',
        title: 'Looking for memory care housing or a day program?',
        copy: 'Local Doctor is a medical evaluation service, not a memory-care community, assisted living facility, or adult day program. If day-to-day care is what your family needs, the team can suggest other resources when appropriate.',
      },
      {
        kind: 'steps',
        eyebrow: 'How to start',
        title: 'Booking a virtual memory visit.',
        steps: [
          { title: 'Pick a time or call', copy: 'Choose an open visit time on our calendar, or call us.' },
          { title: 'Eligibility call', copy: 'Our team calls to review concerns, history, medications, and insurance before the visit.' },
          { title: 'Join your video visit', copy: 'You get a confirmation and reminders with the link to join.' },
        ],
      },
      { kind: 'midCta', title: 'Book a visit with a memory specialist.', copy: 'Pick an open time on our calendar. Our team calls to review your history and insurance before the visit.' },
    ],
    faqTitle: 'Memory specialist questions.',
    faqs: [
      ['Is there a Local Doctor office near me?', 'No. Local Doctor is a virtual practice. Your specialist visit happens by video from home, and only ordered tests take place in person at sites near you.'],
      ['What kind of specialist will I see?', 'A board-certified neurologist licensed in Maryland. The clinicians who may see patients are listed on our Contact page.'],
      ['Do I have to travel for tests?', 'Only if tests are ordered. Labs and imaging are scheduled at local sites, such as a Quest or LabCorp location or an imaging center near you.'],
      ['Can I call instead of booking online?', 'Yes. Call or text our team at the number on this page and we will take it from there.'],
      ['Do you accept insurance?', 'The team verifies your insurance during the eligibility call, before the visit, so you know where you stand.'],
    ],
    closing: { title: 'See a memory specialist without leaving home.', copy: 'Book a virtual visit, or call our team with questions first.' },
    related: ['memory-doctor-near-me', 'alzheimers-doctor-maryland', 'memory-evaluation', 'dementia-evaluation'],
  },

  'alzheimers-doctor-virginia': {
    slug: 'alzheimers-doctor-virginia',
    funnel: 'evaluation',
    ctaLabel: 'See open visit times',
    reassurance: vaHeroReassurance,
    eyebrow: 'Serving Virginia by video',
    h1: "Talk to an Alzheimer's doctor in Virginia",
    subhead: 'A clinician licensed in Virginia meets you by video from home, reviews what you are seeing, and explains in plain language what comes next.',
    lede: 'You leave with a plan: what testing may help, what treatment options may exist, and how to move forward. Medicare accepted, no referral needed.',
    heroSecondary: { label: 'How virtual visits work', href: '#how-virtual-visits-work' },
    facts: {
      title: 'Serving Virginia, virtually',
      items: [...vaTrustFacts],
    },
    sections: [
      {
        kind: 'cards',
        id: 'how-virtual-visits-work',
        eyebrow: 'How virtual visits work',
        title: 'What "serving Virginia" means here.',
        columns: 4,
        items: [
          { title: 'Virtual, not a local office', copy: 'Local Doctor does not run walk-in clinics in Virginia cities. Specialist visits happen by live video.' },
          { title: 'Licensed where you are', copy: 'The clinician must be licensed in the state where you are during the visit, so you need to be in Virginia for it.' },
          { title: 'Testing close to home', copy: 'If labs or imaging are ordered, you schedule them at a local lab such as Quest or LabCorp, or a local imaging center.' },
          { title: 'Alongside your doctors', copy: 'Our specialists do not replace your primary care doctor or other providers, and work with them as needed.' },
        ],
      },
      {
        kind: 'providers',
        eyebrow: 'Who you will meet',
        title: 'A clinician licensed in Virginia.',
        copy: 'The clinicians who may see patients are listed by name, specialty, and state license on our Contact page, together with the company that operates Local Doctor.',
      },
      {
        kind: 'split',
        eyebrow: 'Is this the right fit?',
        title: 'Who this pathway is built for.',
        columns: [
          {
            title: 'Often a good fit',
            items: [
              'Memory or thinking changes that need a specialist look',
              "A diagnosis of mild cognitive impairment, dementia, or Alzheimer's you want reviewed",
              'Questions about whether further testing or treatment options apply',
            ],
          },
          {
            title: 'Other care may fit better',
            items: [
              'Sudden or emergency symptoms: call 911',
              'Day-to-day caregiving or medication management as the main need',
              'Moderate or severe dementia as the primary concern',
            ],
          },
        ],
      },
      {
        kind: 'steps',
        eyebrow: 'Getting started',
        title: 'Four steps, mostly from home.',
        steps: [
          { title: 'Pick a time or call', copy: 'Choose an open visit time on our calendar, or call us.' },
          { title: 'Eligibility call', copy: 'Our team calls to verify your insurance and review your history before the visit.' },
          { title: 'Video visit', copy: 'About an hour with the specialist. A loved one is welcome to join.' },
          { title: 'Local testing and follow-up', copy: 'Any ordered tests happen at local sites, then a follow-up visit covers results and options.' },
        ],
      },
    ],
    faqTitle: 'Questions about seeing a doctor through Local Doctor.',
    faqs: [
      ['Is Local Doctor a clinic I can visit in person?', 'No. Local Doctor is a virtual practice. Visits are by video. Only labs, imaging, and any treatment that is appropriate happen in person, at local sites.'],
      ['Which parts of Virginia do you serve?', 'Virtual visits are available when the patient is located in Virginia at the time of the visit. Lab and imaging appointments, if needed, are scheduled at sites near you.'],
      ['When are visits offered?', 'The scheduling calendar shows the open visit times. Pick one that works for you, and our team calls to review your history and insurance before the visit.'],
      ['Do you take my insurance?', 'The team verifies your insurance during the eligibility call and walks through your coverage before the visit.'],
      ['Will this replace my neurologist or primary care doctor?', 'No. Think of our team as an extension of your current doctors. Your existing provider relationships stay in place.'],
    ],
    closing: { title: 'Talk with a specialist serving Virginia.', copy: 'Pick an open visit time or call our team. We confirm eligibility and insurance with you before the visit.' },
    related: ['memory-specialist-virginia', 'memory-doctor-near-me', 'alzheimers-evaluation', 'alzheimers-second-opinion'],
  },

  'memory-specialist-virginia': {
    slug: 'memory-specialist-virginia',
    funnel: 'evaluation',
    ctaLabel: 'See open visit times',
    reassurance: vaHeroReassurance,
    eyebrow: 'For families in Virginia',
    h1: 'Talk to a memory specialist in Virginia',
    subhead: 'A clinician licensed in Virginia meets you by video from home, reviews memory changes, and explains in plain language what comes next.',
    lede: 'You leave with a plan: what testing to do near you, what options may fit, and how to move forward. Medicare accepted, no referral needed.',
    facts: {
      title: 'Near you, honestly',
      items: [...vaTrustFacts],
    },
    sections: [
      {
        kind: 'split',
        eyebrow: 'Online and nearby',
        title: 'What happens by video, and what happens near you.',
        columns: [
          {
            title: 'By phone or video',
            items: [
              'The eligibility call with our team',
              'Your visit with the neurology specialist, about an hour',
              'Your follow-up visit to review results and options',
            ],
          },
          {
            title: 'In person, near you',
            items: [
              'Blood work at a local Quest or LabCorp location, if ordered',
              'MRI or other imaging at a local imaging center, if ordered',
              'Treatment at a local site, only if it is appropriate and you choose it',
            ],
          },
        ],
      },
      {
        kind: 'cards',
        eyebrow: 'Getting ready for a video visit',
        title: 'A few things make the visit go smoothly.',
        columns: 4,
        items: [
          { title: 'A device with video and audio', copy: 'A phone, tablet, or computer with a working camera and microphone.' },
          { title: 'A strong connection', copy: 'Reliable Wi-Fi or data service so the video stays clear.' },
          { title: 'A private, quiet room', copy: 'Somewhere you can talk openly without being overheard.' },
          { title: 'Someone you trust', copy: 'A family member or care partner, if you would like one to join.' },
        ],
      },
      {
        kind: 'callout',
        tone: 'note',
        title: 'Looking for memory care housing or a day program?',
        copy: 'Local Doctor is a medical evaluation service, not a memory-care community, assisted living facility, or adult day program. If day-to-day care is what your family needs, the team can suggest other resources when appropriate.',
      },
      {
        kind: 'steps',
        eyebrow: 'How to start',
        title: 'Booking a virtual memory visit.',
        steps: [
          { title: 'Pick a time or call', copy: 'Choose an open visit time on our calendar, or call us.' },
          { title: 'Eligibility call', copy: 'Our team calls to review concerns, history, medications, and insurance before the visit.' },
          { title: 'Join your video visit', copy: 'You get a confirmation and reminders with the link to join.' },
        ],
      },
      { kind: 'midCta', title: 'Book a visit with a memory specialist.', copy: 'Pick an open time on our calendar. Our team calls to review your history and insurance before the visit.' },
    ],
    faqTitle: 'Memory specialist questions.',
    faqs: [
      ['Is there a Local Doctor office near me?', 'No. Local Doctor is a virtual practice. Your specialist visit happens by video from home, and only ordered tests take place in person at sites near you.'],
      ['What kind of specialist will I see?', 'A clinician licensed in Virginia. The clinicians who may see patients are listed on our Contact page.'],
      ['Do I have to travel for tests?', 'Only if tests are ordered. Labs and imaging are scheduled at local sites, such as a Quest or LabCorp location or an imaging center near you.'],
      ['Can I call instead of booking online?', 'Yes. Call or text our team at the number on this page and we will take it from there.'],
      ['Do you accept insurance?', 'The team verifies your insurance during the eligibility call, before the visit, so you know where you stand.'],
    ],
    closing: { title: 'See a memory specialist without leaving home.', copy: 'Book a virtual visit, or call our team with questions first.' },
    related: ['memory-doctor-near-me', 'alzheimers-doctor-virginia', 'memory-evaluation', 'dementia-evaluation'],
  },

  'alzheimers-second-opinion': {
    slug: 'alzheimers-second-opinion',
    funnel: 'evaluation',
    ctaLabel: 'See open visit times',
    reassurance: heroReassurance,
    eyebrow: "Alzheimer's second opinion",
    h1: 'Get a clear second look',
    subhead: "An Alzheimer's second opinion by video. A board-certified neurologist reviews the diagnosis and plan, then explains what comes next.",
    lede: 'You leave with a plan: what the diagnosis may mean, what tests may still help, and next steps. A second look may not change the diagnosis. Medicare accepted, no referral needed.',
    heroNote: 'Bring past notes and test results to the visit.',
    heroSecondary: { label: 'See the records checklist', href: '#records' },
    facts: {
      title: 'A focused review',
      items: [...trustFacts],
    },
    sections: [
      {
        kind: 'cards',
        eyebrow: 'Why people ask',
        title: 'Common reasons for a second opinion.',
        intro: 'Wanting another look is reasonable. It is not a judgment on the clinicians you have already seen.',
        columns: 4,
        items: [
          { title: 'Little explanation', copy: 'The diagnosis came without much detail on what it means or what to do next.' },
          { title: 'Unclear or partial testing', copy: 'Some tests were not done, or the results did not seem to settle the question.' },
          { title: 'Symptoms have changed', copy: 'Things have shifted since the first evaluation and you want a fresh look.' },
          { title: 'Questions about options', copy: 'You want to know whether newer testing or treatment options apply to you.' },
        ],
      },
      {
        kind: 'checklist',
        id: 'records',
        eyebrow: 'Records checklist',
        title: 'What to gather before the eligibility call.',
        intro: 'You do not need everything on this list. Bring what you have; the intake team follows up on anything the specialist still needs.',
        items: [
          'The diagnosis, who made it, and visit notes if you have them',
          'Memory or cognitive test results',
          'Brain MRI, CT, or PET reports',
          'Recent bloodwork',
          'Any biomarker or genetic test results',
          'A current medication list and insurance information',
        ],
        note: 'Please do not email records or health details. The team will explain how to share them after you get in touch.',
      },
      {
        kind: 'steps',
        eyebrow: 'How it works',
        title: 'How a second opinion review runs.',
        steps: [
          { title: 'Pick a time or call', copy: 'Choose an open visit time on our calendar, or call us.' },
          { title: 'Eligibility call', copy: 'We review the diagnosis so far, the records you have, medications, and insurance.' },
          { title: 'Specialist review visit', copy: 'About an hour by video. The specialist goes through your history and records with you and a loved one.' },
          { title: 'Added testing, only if useful', copy: 'If the specialist recommends new labs or imaging, you complete them locally, then review results at a follow-up.' },
        ],
      },
      {
        kind: 'callout',
        tone: 'note',
        title: 'A second opinion does not promise a different answer.',
        copy: 'The goal is an accurate, well-explained answer. The review may confirm an earlier diagnosis, refine it, or recommend more testing. Our specialists work alongside your existing doctors as needed.',
      },
    ],
    faqTitle: 'Second opinion questions.',
    faqs: [
      ['Will a second opinion change my diagnosis?', 'It might confirm it, refine it, or recommend more testing first. We cannot promise a different result, and the aim is an accurate one.'],
      ['Do I need all my records before I start?', 'No. Book a visit and bring what you have to the eligibility call. The team follows up on anything missing.'],
      ['Do I have to stop seeing my current neurologist?', 'No. Our specialists do not replace your existing providers and will work with them as needed.'],
      ['Can a family member set this up?', 'Yes. A spouse, adult child, or other loved one can book the visit and join it with the patient.'],
      ['Do I need a referral?', 'No referral is needed. Pick a visit time or call our team, and we review eligibility and insurance with you before the visit.'],
    ],
    closing: { title: 'Book a second opinion review.', copy: 'Pick a visit time or call our team. Have your records nearby for the eligibility call.' },
    related: ['alzheimers-evaluation', 'alzheimers-doctor-maryland', 'dementia-evaluation'],
  },

  'dementia-test-online': {
    slug: 'dementia-test-online',
    funnel: 'onlineScreening',
    ctaLabel: 'See open visit times',
    reassurance: heroReassurance,
    eyebrow: 'Not an online quiz',
    h1: 'Skip the online dementia test',
    subhead: 'This is a video visit with a board-certified neurologist, not a quiz. They review symptoms and history and explain, in plain language, what comes next.',
    lede: 'You leave with a plan: what testing may help, what else could explain the changes, and how to move forward. No quiz, no score, and no diagnosis on this page. Medicare accepted, no referral needed.',
    heroSecondary: { label: 'Screening vs. evaluation vs. diagnosis', href: '#three-steps' },
    facts: {
      title: 'There is no quiz on this page',
      items: [...trustFacts, 'Local Doctor does not currently offer an online screening tool'],
    },
    sections: [
      {
        kind: 'cards',
        id: 'three-steps',
        eyebrow: 'Three different things',
        title: 'Screening, evaluation, and diagnosis are not the same.',
        intro: 'Search results often use "dementia test" for all three. Knowing the difference helps you decide what you actually need.',
        columns: 3,
        items: [
          { label: 'Screening', title: 'Flags a possible concern', copy: 'Short questions or brief tasks. A screen can suggest that a closer look is worthwhile, but it cannot tell you whether you have dementia. Sleep, stress, mood, hearing, vision, and language can all affect the result.' },
          { label: 'Evaluation', title: 'A clinician looks closely', copy: 'A clinician reviews symptoms, history, medications, daily function, and past results, and decides whether tests such as bloodwork or imaging are needed. This is what Local Doctor offers, by video.' },
          { label: 'Diagnosis', title: "A clinician's conclusion", copy: 'Reached by a clinician after an appropriate evaluation and any testing it calls for. A diagnosis does not come from a website, a quiz score, or an intake form.' },
        ],
      },
      {
        kind: 'split',
        eyebrow: 'Online quizzes',
        title: 'What an online quiz can and cannot do.',
        columns: [
          {
            title: 'It can',
            items: [
              'Help you put your concerns into words',
              'Prompt a conversation with family or a doctor',
            ],
          },
          {
            title: 'It cannot',
            items: [
              "Tell you whether you have dementia or Alzheimer's",
              'Rule out a problem because the score looks normal',
              'Find other causes of memory change, like medications, sleep, or mood',
              'Replace an evaluation by a clinician',
            ],
          },
        ],
      },
      {
        kind: 'cards',
        eyebrow: 'Worth raising with a clinician',
        title: 'Examples people often bring to an evaluation.',
        intro: 'This is not a self-test. If changes like these worry you or your family, a clinician is the right person to talk to.',
        columns: 4,
        items: [
          { title: 'Memory that disrupts daily life', copy: 'Forgetting recent events, appointments, or conversations more than before.' },
          { title: 'Words and conversations', copy: 'Trouble finding words or following along in a conversation.' },
          { title: 'Misplacing things', copy: 'Putting items in unusual places and being unable to retrace steps.' },
          { title: 'What others notice', copy: 'Changes that family, friends, or coworkers have pointed out.' },
        ],
      },
      emergencyCallout,
      {
        kind: 'steps',
        eyebrow: "If you want a clinician's view",
        title: 'How to book a clinician visit instead.',
        steps: [
          { title: 'Pick a visit time', copy: 'Choose an open time on our calendar. Booking is not a test and does not produce a score.' },
          { title: 'Eligibility call', copy: 'A team member calls to talk through your concerns, history, medications, and insurance.' },
          { title: 'Video evaluation', copy: 'About an hour with a neurology specialist, with a loved one if you like.' },
          { title: 'Testing only if ordered', copy: 'Any labs or imaging happen locally, followed by a visit to review results.' },
        ],
      },
    ],
    faqTitle: 'Online dementia test questions.',
    faqs: [
      ['Can I take a dementia screening on this site?', 'No. Local Doctor does not currently offer an online screening tool. You can book a video visit with a clinician instead.'],
      ['Is booking a visit a dementia test?', 'No. Booking only picks a visit time. It does not score memory, and it does not give a result or a diagnosis.'],
      ['Should I take a free online test first?', 'You do not need one to request an evaluation. If you have already taken one, you can mention it during the eligibility call. Whatever the score, a clinician is the right person to interpret it.'],
      ['Does an evaluation mean I will be diagnosed with dementia?', 'No. An evaluation may point to a different cause, recommend more testing, or find that no further workup is needed.'],
      ['Which states do you serve?', 'Virtual visits are available only when the patient is located in Maryland or Virginia during the visit.'],
    ],
    closing: { title: 'Want a clinician to look at your concerns?', copy: 'Book a virtual evaluation visit. Our team calls to review eligibility and insurance before the visit. No test, score, or diagnosis happens on this website.' },
    related: ['memory-evaluation', 'dementia-evaluation', 'alzheimers-evaluation'],
  },

  'memory-doctor-near-me': {
    slug: 'memory-doctor-near-me',
    funnel: 'evaluation',
    ctaLabel: 'See open visit times',
    reassurance: heroReassurance,
    eyebrow: 'Memory doctor near you',
    h1: 'See a memory doctor from home',
    subhead: 'Need a memory doctor near me in Maryland or Virginia? The visit comes to you by video. A board-certified neurologist reviews symptoms and history and explains what comes next.',
    lede: 'You leave with a plan: what testing to do at sites near you, what options may fit, and how to move forward. Medicare accepted, no referral needed.',
    heroSecondary: { label: 'What near you means here', href: '#what-near-you-means' },
    facts: {
      title: 'Near you, from home',
      items: [...trustFacts],
    },
    sections: [
      {
        kind: 'cards',
        id: 'what-near-you-means',
        eyebrow: 'Why people search near me',
        title: 'Convenient means the visit comes to you.',
        intro: 'Near me is about not having to travel for the appointment. For this visit, you stay home. You need to be located in Maryland or Virginia during the video visit, because the clinician must be licensed in the state where the patient is.',
        columns: 2,
        items: [
          { title: 'Memory doctor near me', copy: 'A neurology clinician reviews memory changes with you by video. You do not drive to an office for that visit.' },
          { title: 'Dementia doctor near me', copy: 'The same virtual visit covers dementia concerns, your history, and what testing, if any, should come next.' },
          { title: "Alzheimer's doctor near me", copy: "Questions about Alzheimer's start with a specialist visit by video. Further testing is ordered only when the clinician thinks it will help." },
          { title: 'Neurologist for memory near me', copy: 'You meet a neurology clinician licensed in your state (Maryland or Virginia). Local Doctor does not run a walk-in clinic in your city.' },
        ],
      },
      {
        kind: 'split',
        eyebrow: 'Video and local',
        title: 'What happens at home, and what happens near you.',
        columns: [
          {
            title: 'From home, by video',
            items: [
              'The eligibility call with our team',
              'Your visit with the neurology specialist, about an hour',
              'Your follow-up visit to review results and options',
            ],
          },
          {
            title: 'In person, near you',
            items: [
              'Blood work at a local Quest or LabCorp location, if ordered',
              'MRI or other imaging at a local imaging center, if ordered',
              'Treatment at a local site, only if it is appropriate and you choose it',
            ],
          },
        ],
      },
      {
        kind: 'callout',
        tone: 'note',
        title: 'This is a medical visit, not a clinic you can walk into.',
        copy: 'Local Doctor does not have a local office, and it is not a memory-care community or day program. The doctor sees you online from home. If day-to-day care is what your family needs, the team can suggest other resources when appropriate.',
      },
      {
        kind: 'steps',
        eyebrow: 'How to start',
        title: 'See a memory doctor without leaving home.',
        steps: [
          { title: 'Pick a time or call', copy: 'Choose an open visit time on our calendar, or call the number on this page.' },
          { title: 'Eligibility call', copy: 'We review concerns, history, medications, and insurance, and confirm whether a visit fits.' },
          { title: 'Video visit from home', copy: 'About an hour with a neurology specialist. A family member or care partner is welcome to join.' },
          { title: 'Local testing only if ordered', copy: 'If the plan includes labs or imaging, you schedule those at sites near you, then review results at a follow-up.' },
        ],
      },
      { kind: 'midCta', title: 'See a memory doctor from home.', copy: 'Choose a time that works for you. Our team calls to review your history and insurance before the visit.' },
    ],
    faqTitle: 'Memory doctor near you questions.',
    faqs: [
      ['Is there a memory doctor office near me?', 'No. Local Doctor is a virtual practice. Your specialist visit happens by video from home. Only ordered tests take place in person, at labs or imaging centers near you.'],
      ['Which states do you serve?', 'You need to be located in Maryland or Virginia during the visit, because the clinician must be licensed in the state where the patient is. Virtual visits are not available in other states at this time.'],
      ['Will I have to drive at all?', 'Not for the visit with the specialist. If labs or imaging are ordered, those appointments are at local sites, such as a Quest or LabCorp location or an imaging center near you.'],
      ['What kind of doctor will I see?', 'In Maryland, a board-certified neurologist licensed in Maryland. In Virginia, a clinician licensed in Virginia. The clinicians who may see patients are listed on our Contact page.'],
      ['Do I need a referral?', 'No referral is needed. Pick a visit time or call our team, and we review eligibility and insurance with you before the visit.'],
      ['Can a family member join?', 'Yes. A spouse, adult child, or other loved one can book the visit and join the video visit with the patient.'],
    ],
    closing: { title: 'See a memory doctor without leaving home.', copy: 'Pick an open visit time or call our team. We confirm eligibility and insurance with you before the visit.' },
    related: ['memory-specialist-maryland', 'alzheimers-doctor-maryland', 'memory-evaluation'],
  },

  'alzheimers-blood-test': {
    slug: 'alzheimers-blood-test',
    funnel: 'evaluationForm',
    ctaLabel: 'Request the blood test',
    secondaryLink: { label: 'See open visit times', location: 'visit_times' },
    reassurance: heroReassurance,
    eyebrow: "Alzheimer's blood test",
    h1: "Get an Alzheimer's blood test, reviewed by a neurologist",
    subhead: 'Request the pTau217 blood test before a visit. A board-certified neurologist reviews the results with you.',
    lede: "Local Doctor offers the pTau217 blood test. It measures a protein linked to Alzheimer's changes in the brain. You can request it before a visit, and it does not require seeing the neurologist first. A blood test alone does not diagnose Alzheimer's.",
    heroSecondary: { label: 'How the blood test request works', href: '#how-it-works' },
    facts: {
      title: 'How this works',
      items: [...trustFacts, 'pTau217 blood test', 'Request it before a visit'],
    },
    sections: [
      {
        kind: 'cards',
        eyebrow: 'What people search for',
        title: 'A blood test for Alzheimer\'s.',
        intro: 'People look this up in different words: blood test for Alzheimer\'s, Alzheimer\'s blood test, pTau217 blood test, Alzheimer\'s test, test for Alzheimer\'s, or dementia test. Local Doctor offers the pTau217 blood test.',
        columns: 2,
        items: [
          {
            title: 'Blood test for Alzheimer\'s',
            copy: 'Local Doctor offers the pTau217 blood test. It measures a protein linked to Alzheimer\'s changes in the brain.',
          },
          {
            title: 'Is there a blood test for Alzheimer\'s?',
            copy: 'Yes. You can request the pTau217 blood test before a visit. It does not require seeing the neurologist first.',
          },
          {
            title: 'pTau217 blood test',
            copy: 'pTau217 is the blood test Local Doctor offers. Results are reviewed with a neurologist.',
          },
          {
            title: 'Alzheimer\'s test, or a dementia test',
            copy: 'If you are looking for an Alzheimer\'s test, a test for Alzheimer\'s, or a dementia test, this is the pTau217 blood test. A blood test alone does not diagnose Alzheimer\'s.',
          },
        ],
      },
      {
        kind: 'callout',
        tone: 'note',
        title: 'A blood test alone does not diagnose Alzheimer\'s.',
        copy: 'The pTau217 blood test measures a protein linked to Alzheimer\'s changes in the brain. Results are reviewed with a neurologist. The result is not, by itself, a diagnosis.',
      },
      {
        kind: 'steps',
        id: 'how-it-works',
        eyebrow: 'How it works',
        title: 'From a request to a review with a neurologist.',
        steps: [
          {
            title: 'Request the blood test',
            copy: 'You can request the pTau217 blood test before a visit. It does not require seeing the neurologist first.',
          },
          {
            title: 'What the test measures',
            copy: 'The pTau217 blood test measures a protein linked to Alzheimer\'s changes in the brain.',
          },
          {
            title: 'Results reviewed with a neurologist',
            copy: 'A board-certified neurologist reviews the results with you by video. A blood test alone does not diagnose Alzheimer\'s.',
          },
        ],
      },
      {
        kind: 'midCta',
        title: 'Request the pTau217 blood test.',
        copy: 'You can request it before a visit. It does not require seeing the neurologist first.',
      },
    ],
    faqTitle: "Alzheimer's blood test questions.",
    faqs: [
      [
        'What is pTau217?',
        "pTau217 is the blood test Local Doctor offers. It measures a protein linked to Alzheimer's changes in the brain. Results are reviewed with a neurologist.",
      ],
      [
        'Can I request the blood test without a visit?',
        'Yes. You can request the pTau217 blood test before a visit. It does not require seeing the neurologist first.',
      ],
      [
        "Does a blood test diagnose Alzheimer's?",
        "No. A blood test alone does not diagnose Alzheimer's. The pTau217 blood test measures a protein linked to Alzheimer's changes in the brain, and results are reviewed with a neurologist.",
      ],
      [
        'What happens after results?',
        'Results are reviewed with a board-certified neurologist. Local Doctor care is by video.',
      ],
    ],
    closing: {
      title: "Request an Alzheimer's blood test.",
      copy: "The pTau217 blood test measures a protein linked to Alzheimer's changes in the brain. Results are reviewed with a neurologist. A blood test alone does not diagnose Alzheimer's.",
    },
    related: ['alzheimers-evaluation', 'dementia-evaluation', 'dementia-test-online'],
  },

  'dementia-second-opinion': {
    slug: 'dementia-second-opinion',
    funnel: 'evaluation',
    ctaLabel: 'See open visit times',
    reassurance: heroReassurance,
    eyebrow: 'Dementia second opinion',
    h1: "Dementia or Alzheimer's second opinion",
    subhead: 'A board-certified neurologist reviews your records, past tests, and history with you by video, and explains what comes next.',
    lede: 'A second look may confirm the first answer, refine it, or suggest more testing. Medicare accepted, no referral needed.',
    heroSecondary: { label: 'See what to bring', href: '#records' },
    facts: {
      title: 'A focused second look',
      items: [...trustFacts],
    },
    sections: [
      {
        kind: 'cards',
        eyebrow: 'Why families ask',
        title: 'Good reasons to want another look.',
        intro: 'Asking for a second opinion is common and reasonable. It is not a judgment on the doctors you have already seen.',
        columns: 4,
        items: [
          { title: 'The diagnosis came fast', copy: 'A label was given after a short visit, with little explanation of how it was reached.' },
          { title: 'Testing felt incomplete', copy: 'Some tests were not done, or the results did not seem to settle the question.' },
          { title: 'Things have changed', copy: 'Symptoms have shifted since the first evaluation and you want a fresh review.' },
          { title: 'You want to know the options', copy: 'You want a specialist to explain what the diagnosis means for testing, care, and planning.' },
        ],
      },
      {
        kind: 'checklist',
        id: 'records',
        eyebrow: 'What to bring',
        title: 'Records that help a second opinion.',
        intro: 'You do not need everything on this list. Bring what you have. The team follows up on anything the neurologist still needs.',
        items: [
          'The diagnosis, who made it, and visit notes if you have them',
          'Memory or cognitive test results',
          'Brain MRI, CT, or PET reports',
          'Recent bloodwork',
          'A current medication list',
          'Insurance information',
        ],
        note: 'Please do not email records or health details. The team explains how to share them after you get in touch.',
      },
      {
        kind: 'steps',
        eyebrow: 'How it works',
        title: 'How the second opinion visit runs.',
        steps: [
          { title: 'Pick a time or call', copy: 'Choose an open visit time on our calendar, or call the number on this page.' },
          { title: 'We call you first', copy: 'We go over the diagnosis so far, the records you have, medications, and insurance.' },
          { title: 'Video visit with the neurologist', copy: 'About an hour. The neurologist goes through your history and records with you and a family member, if you like.' },
          { title: 'More testing only if useful', copy: 'If new labs or imaging would help, you complete them at local sites, then review results at a follow-up visit.' },
        ],
      },
      {
        kind: 'callout',
        tone: 'note',
        title: 'A second opinion does not promise a different answer.',
        copy: 'The aim is an accurate, well explained answer. The review may confirm the earlier diagnosis, refine it, or recommend more testing first. We work alongside your existing doctors, and you keep seeing them.',
      },
      { kind: 'midCta', title: 'Get a second look from a neurologist.', copy: 'Pick a visit time or call our team. Have your records nearby for the call before the visit.' },
    ],
    faqTitle: 'Second opinion questions.',
    faqs: [
      ['Will a second opinion change the diagnosis?', 'It might confirm it, refine it, or recommend more testing first. We cannot promise a different result. The aim is an accurate one.'],
      ['Does this work for an Alzheimer\'s diagnosis too?', "Yes. The same visit covers a diagnosis of dementia, Alzheimer's, or mild cognitive impairment that you want reviewed."],
      ['Do I need all my records first?', 'No. Book a visit and bring what you have. The team follows up on anything missing.'],
      ['Do I have to leave my current doctor?', 'No. We work alongside your existing doctors and can share what we find with them.'],
      ['Can a family member set this up?', 'Yes. A spouse, adult child, or other loved one can book the visit and join it with the patient.'],
      ['Do I need a referral?', 'No referral is needed. Pick a visit time or call our team, and we review insurance with you before the visit.'],
    ],
    closing: { title: 'Book a second opinion visit.', copy: 'Pick a visit time or call our team. We review your records and insurance with you before the visit.' },
    related: ['alzheimers-second-opinion', 'dementia-neurologist', 'how-is-dementia-diagnosed'],
  },

  'how-is-dementia-diagnosed': {
    slug: 'how-is-dementia-diagnosed',
    funnel: 'evaluation',
    ctaLabel: 'See open visit times',
    reassurance: heroReassurance,
    eyebrow: 'Dementia and Alzheimer\'s diagnosis',
    h1: "How is dementia or Alzheimer's diagnosed?",
    subhead: 'There is no single test. A clinician reviews symptoms and history, and orders tests only when they help. You can start with a neurologist by video.',
    lede: 'Wondering "how do I know if I have dementia?" The first step is a visit with a specialist. Medicare accepted, no referral needed.',
    heroSecondary: { label: 'See the steps doctors use', href: '#how-diagnosed' },
    facts: {
      title: 'Start with a specialist',
      items: [...trustFacts],
    },
    sections: [
      {
        kind: 'steps',
        id: 'how-diagnosed',
        eyebrow: 'How doctors diagnose it',
        title: 'The usual steps to a diagnosis.',
        intro: 'Doctors do not diagnose dementia or Alzheimer\'s from one score. They put several kinds of information together, and the order depends on the person.',
        steps: [
          { title: 'History and symptoms', copy: 'What changed, when it started, how it has progressed, and what family members have noticed at home.' },
          { title: 'Memory and thinking tests', copy: 'Short structured tests of memory, attention, language, and problem solving, given by a clinician.' },
          { title: 'Labs to rule out other causes', copy: 'Blood work can look for things such as thyroid problems or low vitamin B12 that can affect thinking. Labs happen at a local Quest or LabCorp.' },
          { title: 'Imaging or other tests, if needed', copy: 'An MRI or other tests may be ordered at a local site. The neurologist goes over the results with you at a follow-up visit.' },
        ],
      },
      {
        kind: 'cards',
        eyebrow: 'Common questions',
        title: 'What people search, answered plainly.',
        columns: 2,
        items: [
          { title: 'How do I know if I have dementia?', copy: 'Only a clinician can tell you, after an evaluation. Signs worth a visit include memory changes that affect daily life, getting lost in familiar places, or trouble with bills and appointments.' },
          { title: "Who diagnoses Alzheimer's?", copy: 'A primary care doctor may start the process. A neurologist, a doctor who specializes in the brain, often confirms the diagnosis and explains the options.' },
          { title: 'Can an online quiz tell me?', copy: 'No. An online quiz can raise a question, but it cannot diagnose anything. This website does not test or diagnose.' },
          { title: 'Is it always dementia?', copy: 'No. Sleep problems, medication side effects, mood, vitamin levels, and other treatable conditions can affect memory. Part of the evaluation is looking for those.' },
        ],
      },
      {
        kind: 'split',
        eyebrow: 'Video and local',
        title: 'What happens at home, and what happens near you.',
        columns: [
          {
            title: 'From home, by video',
            items: [
              'A call with our team about history and insurance',
              'Your visit with the neurologist, about an hour',
              'A follow-up visit to go over results and next steps',
            ],
          },
          {
            title: 'In person, near you',
            items: [
              'Blood work at a local Quest or LabCorp, if ordered',
              'MRI or other imaging at a local imaging center, if ordered',
            ],
          },
        ],
      },
      emergencyCallout,
      { kind: 'midCta', title: 'Start with a neurologist, from home.', copy: 'Choose a visit time. Our team calls to review your history and insurance before the visit.' },
    ],
    faqTitle: 'Diagnosis questions.',
    faqs: [
      ['Does booking a visit mean I will be diagnosed with dementia?', 'No. An evaluation may point to a different cause, recommend more testing, or find that no further workup is needed.'],
      ['Can I get tested for dementia?', "Yes. Testing starts with a neurologist's evaluation. The neurologist decides which memory tests, labs, or imaging make sense. This website does not test or diagnose."],
      ['Do I need a referral?', 'No referral is needed. Pick a visit time or call our team, and we review insurance with you before the visit.'],
      ['Can a family member join?', 'Yes. A spouse, adult child, or other loved one can book the visit and join the video visit with the patient.'],
      ['What should I bring?', 'Insurance information, a current medication list, any recent test results or visit notes, and the questions you and your family want to ask.'],
    ],
    closing: { title: 'Get answers from a neurologist.', copy: 'Pick an open visit time or call our team. We confirm insurance with you before the visit.' },
    related: ['dementia-evaluation', 'dementia-neurologist', 'dementia-test-online'],
  },

  'dementia-neurologist': {
    slug: 'dementia-neurologist',
    funnel: 'evaluation',
    ctaLabel: 'See open visit times',
    reassurance: heroReassurance,
    eyebrow: 'Dementia neurologist',
    h1: "See a neurologist for dementia or Alzheimer's, by video",
    subhead: 'A board-certified neurologist reviews memory changes, history, and past results with you and your family from home, and explains what comes next.',
    lede: 'You leave with a plan: what testing may help, what else could explain the changes, and how to move forward. Medicare accepted, no referral needed.',
    heroSecondary: { label: 'What the neurologist does', href: '#what-neurologist-does' },
    facts: {
      title: 'A neurologist, from home',
      items: [...trustFacts],
    },
    sections: [
      {
        kind: 'cards',
        id: 'what-neurologist-does',
        eyebrow: 'Why a neurologist',
        title: 'What a dementia neurologist looks at.',
        intro: 'A neurologist is a doctor who specializes in the brain and nervous system. For memory concerns, the visit works through the full story, not just a score.',
        columns: 4,
        items: [
          { title: 'Your concerns and timeline', copy: 'What changed, when it started, and what family members have noticed.' },
          { title: 'Health history and medications', copy: 'Other conditions, past tests, and medications, since several things besides dementia can affect thinking.' },
          { title: 'Daily life', copy: 'How the changes show up in conversations, appointments, bills, and household tasks.' },
          { title: 'What to test next', copy: 'Whether labs, imaging, or other tests are worth ordering. If they are, you complete them at local sites.' },
        ],
      },
      {
        kind: 'steps',
        eyebrow: 'How it works',
        title: 'How to see the neurologist.',
        steps: [
          { title: 'Pick a time or call', copy: 'Choose an open visit time on our calendar, or call the number on this page.' },
          { title: 'We call you first', copy: 'We go over concerns, history, medications, and insurance before the visit.' },
          { title: 'Video visit from home', copy: 'About an hour with the neurologist. A family member or care partner is welcome to join.' },
          { title: 'Local testing only if ordered', copy: 'If the plan includes labs or imaging, you go to sites near you, then review results at a follow-up visit.' },
        ],
      },
      {
        kind: 'checklist',
        eyebrow: 'Before the visit',
        title: 'What to have ready.',
        items: [...prepareChecklist],
      },
      {
        kind: 'callout',
        tone: 'note',
        title: 'We work with your other doctors.',
        copy: 'Seeing our neurologist does not replace your primary care doctor or other specialists. We can share what we find with them.',
      },
      { kind: 'midCta', title: 'See a neurologist from home.', copy: 'Choose a time that works for you. Our team calls to review your history and insurance before the visit.' },
    ],
    faqTitle: 'Neurologist questions.',
    faqs: [
      ['What kind of doctor diagnoses dementia?', 'A primary care doctor may start the process. A neurologist often confirms the diagnosis, looks for other causes, and explains the options.'],
      ["Do you see Alzheimer's patients?", "Yes. The same visit covers concerns about Alzheimer's, other types of dementia, and memory loss."],
      ['Is the visit in person?', 'No. Local Doctor is a virtual practice. The visit is by video from home, and you need to be located in Maryland or Virginia during it. Only ordered tests happen in person, at local sites.'],
      ['Do I need a referral?', 'No referral is needed. Pick a visit time or call our team, and we review insurance with you before the visit.'],
      ['Can a family member join?', 'Yes. A spouse, adult child, or other loved one can book the visit and join the video visit with the patient.'],
    ],
    closing: { title: 'See a neurologist without leaving home.', copy: 'Pick an open visit time or call our team. We confirm insurance with you before the visit.' },
    related: ['how-is-dementia-diagnosed', 'dementia-second-opinion', 'memory-doctor-near-me'],
  },

}

// Pages whose primary button opens the on-site evaluation form (/evaluation) instead of the scheduler.
export const evaluationFormSlugs: LandingSlug[] = (Object.keys(landingPages) as LandingSlug[]).filter(
  (slug) => landingPages[slug].funnel === 'evaluationForm',
)
