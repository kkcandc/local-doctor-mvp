/*
  The "What to expect" steps and the "Who it is for" card of the Alzheimer's evaluation service page.
  They live in this small file, not inside servicePages.ts, so the Alzheimer's doctor landing pages can show
  the same words without loading every service page's copy. No dashes (en or em) anywhere in this copy.
*/

export const alzheimersEvaluationSteps = {
  eyebrow: 'What to expect',
  title: "What an Alzheimer's evaluation involves",
  items: [
    {
      title: 'Book a visit',
      copy: 'Pick a time that works for you. We call beforehand to review your medical history and verify your insurance and eligibility.',
    },
    {
      title: 'Specialist video visit',
      copy: 'Review symptoms, timeline, daily function, family history, and any prior results. The neurologist may order labs, genetic testing, or imaging.',
    },
    { title: 'Local testing, if ordered', copy: 'Complete any tests at a local lab or imaging center.' },
    { title: 'Results and options', copy: 'After testing, a follow-up visit to review what the results mean and what options may exist.' },
  ],
}

export const alzheimersEvaluationFit = {
  eyebrow: 'Who it is for',
  title: "Is an Alzheimer's evaluation right for you?",
  copy: 'Treatment questions come after the workup, not before. The evaluation shows where you stand and which options, if any, apply.',
  items: [
    "You've been told you may have mild cognitive impairment or early Alzheimer's.",
    'Memory or thinking changes are getting worse.',
    'You want to know which tests make sense, and which do not.',
    "You're considering an Alzheimer's treatment and want to know whether you may be a candidate.",
    'You want a plan you can share with your family.',
  ],
  note: "An evaluation does not promise eligibility for any medication. Not sure? Book a visit and we'll help you find the right next step.",
}
