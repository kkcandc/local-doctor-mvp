import { BadgeCheck, House, ReceiptText } from 'lucide-react'

// Hero copy for the pages on the main-site layout (isMemoryRedesignSlug in landingMeta.ts).
export const redesignHero = {
  bullets: [
    'Top rated neurology doctors in the country',
    'Free evaluation and treatment plan, no catch',
    'No insurance or referral needed',
    'Trusted by over 3,000 people just like you',
  ],
  ctaLabel: 'Book now',
  ctaNote: 'Appointments tomorrow',
  pills: [
    { label: 'Board-certified clinicians', Icon: BadgeCheck },
    { label: 'No surprise bills', Icon: ReceiptText },
    { label: 'Virtual care from your home', Icon: House },
  ],
}

// The hero button label. Pages that send visitors to the evaluation form use their own label ("Get an answer now");
// the booking pages say "Book now".
export function heroCtaLabel(page: { funnel: string; ctaLabel: string }): string {
  return page.funnel === 'evaluationForm' ? page.ctaLabel : redesignHero.ctaLabel
}
