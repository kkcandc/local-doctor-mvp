import { CheckCircle2 } from 'lucide-react'
import './sections.css'

/*
  The "What to expect" steps and the "Who it is for" card, shared by the service pages
  (ServicePage.tsx) and the memory landing pages (LandingPage.tsx) so both show the same markup
  and the same words. The caller picks the section class (its background) and id.
*/

export function StepsSection({
  className,
  id,
  eyebrow,
  title,
  items,
}: {
  className: string
  id?: string
  eyebrow: string
  title: string
  items: ReadonlyArray<{ title: string; copy: string }>
}) {
  return (
    <section className={className} id={id}>
      <div className="sp-column">
        <div className="section-intro">
          <p className="eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
        </div>
        <ol className="sp-steps">
          {items.map((item, index) => (
            <li key={item.title}>
              <span className="sp-step-number" aria-hidden="true">
                {index + 1}
              </span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.copy}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function FitSection({
  className,
  id,
  eyebrow,
  title,
  copy,
  items,
  note,
}: {
  className: string
  id?: string
  eyebrow: string
  title: string
  copy: string
  items: ReadonlyArray<string>
  note: string
}) {
  return (
    <section className={className} id={id}>
      <div className="sp-split">
        <div className="section-intro">
          <p className="eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
          <p>{copy}</p>
        </div>
        <div>
          <ul className="sp-fit-card">
            {items.map((item) => (
              <li key={item}>
                <CheckCircle2 size={22} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="sp-note">{note}</p>
        </div>
      </div>
    </section>
  )
}
