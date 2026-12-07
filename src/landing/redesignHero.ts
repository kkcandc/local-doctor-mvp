import { BadgeCheck, House, ReceiptText } from 'lucide-react'

// Hero copy for the pages on the main-site layout (isMemoryRedesignSlug in landingMeta.ts).
export const redesignHero = {
  bullets: [
    'Free full evaluation by a cognitive specialist, no frills or obligations',
    'All of our doctors are rigorously vetted and in the top 2% of their field',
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
