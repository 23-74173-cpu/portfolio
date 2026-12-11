interface LogoProps {
  size?: number
  withWordmark?: boolean
  className?: string
}

interface LogoMarkProps {
  size?: number
  className?: string
  variant?: 'default' | 'inverse'
}

export function LogoMark({ size = 26, className, variant = 'default' }: LogoMarkProps) {
  const inverse = variant === 'inverse'
  const tile = inverse ? '#f2f0e8' : '#111412'
  const ink = inverse ? '#111412' : '#f2f0e8'
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="64" height="64" fill={tile} />
      <rect x="4" y="4" width="56" height="56" fill="none" stroke={ink} strokeWidth="3" />
      <path d="M38 15v24c0 7-4 10-10 10-5 0-9-2-12-6l6-5c2 3 4 4 6 4 2 0 3-1 3-4V15h7Z" fill={ink} />
      <circle cx="49" cy="15" r="3" fill="#c7ff3d" />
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
