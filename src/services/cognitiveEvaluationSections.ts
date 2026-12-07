/*
  The "What to expect" steps and the "Who it is for" card of the cognitive evaluation service page.
  They live in this small file, not inside servicePages.ts, so the memory landing pages can show the
  same words without loading every service page's copy.
*/

export const cognitiveEvaluationSteps = {
  eyebrow: 'What to expect',
  title: 'What to expect from a cognitive evaluation',
  items: [
    { title: 'Share your history', copy: 'Tell us what you have noticed, your health history, and the medications you take.' },
    { title: 'Complete a cognitive screen', copy: 'Your clinician asks questions and has you complete short tasks that look at memory, attention, and thinking.' },
    { title: 'Review what it shows', copy: 'Talk through the results in plain language, alongside your history and medications.' },
    { title: 'Get your plan', copy: 'Leave with guidance, further testing if it is needed, or a plan to monitor.' },
  ],
}

export const cognitiveEvaluationFit = {
  eyebrow: 'Who it is for',
  title: 'Is a cognitive evaluation right for you?',
  copy: 'A screen is one tool. It helps show whether further evaluation makes sense.',
  items: [
    "You've noticed changes in your memory, attention, or thinking.",
    'Family or friends have mentioned changes.',
    "You're having trouble with tasks that used to be routine.",
    'You want to know whether further testing is worth doing.',
    'You want a clear next step, not just a worry.',
  ],
  note: "Not sure? Book a visit and we'll help you find the right next step.",
}
