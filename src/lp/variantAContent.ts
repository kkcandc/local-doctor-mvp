import { landingPages, type LandingPageContent, type LandingSection } from '../landing/landingContent'

/*
  /lp/a: the control. It is the dementia evaluation page as merged in PR 67 and PR 69: buttons go
  straight to the scheduler on /get-started, no evaluation form, no speed or cost claims, and
  booking-first copy ("Pick an open visit time"). /dementia-evaluation itself now sends its
  buttons to the on-site /evaluation form, so this page keeps its own funnel ('evaluation', which
  resolves to the scheduler) and its own booking copy below instead of following that page's
  short-form copy. Every other field still reads the live /dementia-evaluation content. Only the
  page frame differs: the shared minimal test header and footer.
*/

const base = landingPages['dementia-evaluation']

function bookingSection(section: LandingSection): LandingSection {
  if (section.kind === 'steps' && section.id === 'how-it-works') {
    return {
      ...section,
      title: 'From a booked visit to a clear next step.',
      steps: section.steps.map((step, index) =>
        index === 0 ? { title: 'Book a visit', copy: 'Pick an open visit time, or call us. Either way, a team member follows up with you by phone.' } : step,
      ),
    }
  }
  if (section.kind === 'midCta') {
    return { ...section, copy: 'Pick a time that works for you. Our team will call to confirm the details before the visit.' }
  }
  return section
}

export const variantAContent: LandingPageContent = {
  ...base,
  funnel: 'evaluation',
  sections: base.sections.map(bookingSection),
  faqs: base.faqs.map(([question, answer]) =>
    question === 'Do I need a referral from my doctor?'
      ? [question, 'No referral is needed. Pick an open visit time or call our team, and we review eligibility and insurance with you before the visit.']
      : [question, answer],
  ),
  closing: { title: base.closing.title, copy: 'Pick an open visit time or call our team. We review eligibility and insurance with you before the visit.' },
}
