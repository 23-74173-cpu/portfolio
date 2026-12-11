interface LogoProps {
  size?: number
  withWordmark?: boolean
  className?: string
}

export function LogoMark({ size = 26, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="0.5" y="0.5" width="31" height="31" stroke="currentColor" strokeOpacity="0.22" />
      <path
        d="M8 24V8L24 24V8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <rect x="22.5" y="5" width="4" height="4" fill="var(--accent)" />
      <path d="M8 8H12" stroke="currentColor" strokeWidth="2" />
      <path d="M20 24H24" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

export function Logo({ size = 26, withWordmark = true, className }: LogoProps) {
  return (
    <span className={`brand ${className ?? ''}`}>
      <LogoMark size={size} className="brand__mark" />
      {withWordmark && (
        <span className="brand__word">
          John Eduard<span> De Villa</span>
        </span>
      )}
    </span>
  )
}
