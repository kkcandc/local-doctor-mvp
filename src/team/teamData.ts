/*
  The people shown in the "Meet our team" roulette (TeamRoulette.tsx).
  Photos are background-removed cut-outs in public/assets/team. A member without an image gets a neutral
  silhouette; to add Eric's photo later, set `image` and `imageAlt` on his entry.
*/

export type TeamMember = {
  name: string
  role: string
  tag: string
  bio: string
  image?: string
  imageAlt?: string
  imageWidth?: number
  imageHeight?: number
}

export const teamMembers: TeamMember[] = [
  {
    name: "Dr. Kyra O'Brien",
    role: 'Medical Advisor, Local Doctor',
    tag: 'Memory disorders',
    bio: "Dr. O'Brien leads Penn Medicine's GUIDE dementia care program, is an associate professor, and helps train the next generation of memory specialists at the University of Pennsylvania. A board-certified neurologist at the Penn Memory Center, she specializes in memory disorders and studies how to detect Alzheimer's disease earlier.",
    image: '/assets/team/kyra-obrien.webp',
    imageAlt: "Dr. Kyra O'Brien",
    imageWidth: 477,
    imageHeight: 800,
  },
  {
    name: 'Dr. Deborah Rose',
    role: 'Neurologist MD, Local Doctor',
    tag: "Alzheimer's disease",
    bio: 'Dr. Rose is a board-certified neurologist specializing in Alzheimer\'s disease, with neurology residency training at Duke and fellowship training in behavioral neurology and neuropsychiatry at Johns Hopkins. Selected as the 2024 Physicians Foundation Fellow, she has studied how chronic stress and social conditions shape brain health and dementia risk.',
    image: '/assets/team/deborah-rose.webp',
    imageAlt: 'Dr. Deborah Rose',
    imageWidth: 640,
    imageHeight: 794,
  },
  {
    name: 'Dr. Myrick Shinall',
    role: 'Chief Medical Director, Local Doctor',
    tag: 'Surgery & palliative care',
    bio: 'Dr. Shinall is a Vanderbilt surgeon-scientist and Fellow of the American College of Surgeons. Board-certified in both general surgery and hospice and palliative medicine, he has earned an NIH Rising Star Award and published his research in JAMA Surgery and Annals of Surgery.',
    image: '/assets/team/myrick-shinall.webp',
    imageAlt: 'Dr. Myrick Shinall',
    imageWidth: 640,
    imageHeight: 800,
  },
  {
    name: 'Eric Tabarly',
    role: 'Practice Director, Local Doctor',
    tag: 'Practice operations',
    bio: 'Eric has launched various virtual care delivery businesses, many of them designed to provide the best possible care to older adults where existing care models fall short. He has more than 12 years of product management and leadership experience, driving care outcomes and resolving unmet needs for thousands of patients.',
  },
]
