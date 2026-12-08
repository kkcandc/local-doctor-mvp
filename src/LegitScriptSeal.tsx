/*
  LegitScript certification seal for trylocaldoctor.com. The markup is LegitScript's official seal
  code for this domain, kept as issued. It is a plain img at its native 73 by 79 size: CSS must not scale it.
*/
const LEGITSCRIPT_SEAL = {
  href: 'https://www.legitscript.com/websites/?checker_keywords=trylocaldoctor.com',
  title: 'Verify LegitScript Approval for www.trylocaldoctor.com',
  src: 'https://static.legitscript.com/seals/52623532.png',
  alt: 'Verify Approval for www.trylocaldoctor.com',
  width: 73,
  height: 79,
} as const

export function LegitScriptSeal({ className = '' }: { className?: string }) {
  return (
    <a
      className={`legitscript-seal ${className}`.trim()}
      href={LEGITSCRIPT_SEAL.href}
      target="_blank"
      rel="noopener"
      title={LEGITSCRIPT_SEAL.title}
    >
      <img
        src={LEGITSCRIPT_SEAL.src}
        alt={LEGITSCRIPT_SEAL.alt}
        width={LEGITSCRIPT_SEAL.width}
        height={LEGITSCRIPT_SEAL.height}
        loading="lazy"
        decoding="async"
      />
    </a>
  )
}
