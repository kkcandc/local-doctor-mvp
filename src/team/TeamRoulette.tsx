import { useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { teamMembers, type TeamMember } from './teamData'
import './team.css'

/*
  "Meet our team": a horizontally scrolling row of cards (a roulette). The row is plain CSS scroll-snap,
  so it works by swipe, trackpad, or keyboard, and the server render is the same static markup that hydrates.
  The arrow buttons only scroll the row by one card; there is no timer.
  `toneClass` is the host page's background class (for example "white", "ivory", or "sp-ivory"), because the
  home page and the service and landing pages name their section tones differently.
*/

function Silhouette() {
  return (
    <svg className="team-silhouette" viewBox="0 0 200 260" role="img" aria-label="Photo coming soon" focusable="false">
      <circle cx="100" cy="86" r="52" />
      <path d="M0 260c0-70 40-104 100-104s100 34 100 104z" />
    </svg>
  )
}

function Card({ member }: { member: TeamMember }) {
  return (
    <li className="team-card">
      <div className="team-card-panel">
        {member.image ? (
          <img
            className="team-photo"
            src={member.image}
            alt={member.imageAlt ?? member.name}
            width={member.imageWidth}
            height={member.imageHeight}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <Silhouette />
        )}
        <div className="team-card-role">
          <p className="team-role">{member.role}</p>
          <p className="team-tag">{member.tag}</p>
        </div>
      </div>
      <h3>{member.name}</h3>
      <p className="team-bio">{member.bio}</p>
    </li>
  )
}

export function TeamRoulette({ toneClass, idPrefix = 'team' }: { toneClass: string; idPrefix?: string }) {
  const track = useRef<HTMLUListElement>(null)

  function scrollByCard(direction: 1 | -1) {
    const row = track.current
    if (!row) return
    const card = row.querySelector<HTMLElement>('.team-card')
    const step = card ? card.getBoundingClientRect().width + 24 : row.clientWidth * 0.8
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    row.scrollBy({ left: direction * step, behavior: reduced ? 'auto' : 'smooth' })
  }

  return (
    <section className={`section ${toneClass} team-section`} aria-labelledby={`${idPrefix}-title`} data-team-roulette="">
      <div className="section-intro">
        <p className="eyebrow">Our team</p>
        <h2 id={`${idPrefix}-title`}>The best care by leading specialists in medicine</h2>
        <p>Meet the team of physicians and leaders behind Local Doctor, with experience across memory care, neurology, and palliative medicine.</p>
      </div>
      <div className="team-roulette" role="group" aria-roledescription="carousel" aria-label="Local Doctor team">
        <ul className="team-track" ref={track} tabIndex={0} aria-label="Team members, scroll sideways">
          {teamMembers.map((member) => (
            <Card key={member.name} member={member} />
          ))}
        </ul>
        <div className="team-controls">
          <button type="button" onClick={() => scrollByCard(-1)} aria-label="Previous team member">
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => scrollByCard(1)} aria-label="Next team member">
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  )
}
