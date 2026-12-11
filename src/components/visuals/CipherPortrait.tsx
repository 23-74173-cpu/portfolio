interface CipherPortraitProps {
  seed: number
  name: string
  accent?: string
  className?: string
}

/** Deterministic, original portrait system: an identity glyph rather than a stock face. */
export function CipherPortrait({ seed, name, accent = '#d3f36a', className }: CipherPortraitProps) {
  let s = seed * 9301 + 49297
  const rand = () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }

  const rings = Array.from({ length: 7 }, (_, i) => ({
    r: 22 + i * 12 + rand() * 5,
    dash: `${6 + rand() * 30} ${8 + rand() * 26}`,
    offset: rand() * 360,
    opacity: 0.18 + rand() * 0.5,
  }))

  const ticks = Array.from({ length: 28 }, (_, i) => {
    const angle = (i / 28) * Math.PI * 2
    const inner = 74 + rand() * 8
    const outer = inner + 3 + rand() * 10
    return {
      x1: 100 + Math.cos(angle) * inner,
      y1: 112 + Math.sin(angle) * inner,
      x2: 100 + Math.cos(angle) * outer,
      y2: 112 + Math.sin(angle) * outer,
      opacity: 0.2 + rand() * 0.6,
    }
  })

  const nodeAngle = rand() * Math.PI * 2
  const nodeR = 42 + rand() * 30

  return (
    <svg
      viewBox="0 0 200 224"
      className={className}
      role="img"
      aria-label={`Abstract identity glyph for ${name}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`cp-fade-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f3f1e9" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#f3f1e9" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`cp-glow-${seed}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.16" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="200" height="224" fill="#0d0f0c" />
      <rect width="200" height="224" fill={`url(#cp-glow-${seed})`} />
      {[0, 1, 2, 3, 4].map((i) => (
        <line
          key={i}
          x1="0"
          y1={(224 / 5) * i + 22}
          x2="200"
          y2={(224 / 5) * i + 22}
          stroke="#f3f1e9"
          strokeOpacity="0.05"
        />
      ))}
      {rings.map((ring, i) => (
        <circle
          key={i}
          cx="100"
          cy="112"
          r={ring.r}
          fill="none"
          stroke="#f3f1e9"
          strokeOpacity={ring.opacity}
          strokeWidth="0.7"
          strokeDasharray={ring.dash}
          strokeDashoffset={ring.offset}
        />
      ))}
      {ticks.map((tick, i) => (
        <line
          key={i}
          x1={tick.x1}
          y1={tick.y1}
          x2={tick.x2}
          y2={tick.y2}
          stroke={i % 7 === 0 ? accent : '#f3f1e9'}
          strokeOpacity={tick.opacity}
          strokeWidth="0.6"
        />
      ))}
      <circle cx="100" cy="112" r="1.8" fill={accent} />
      <circle
        cx={100 + Math.cos(nodeAngle) * nodeR}
        cy={112 + Math.sin(nodeAngle) * nodeR}
        r="2.4"
        fill={accent}
      />
      <path
        d={`M100 112 L${100 + Math.cos(nodeAngle) * nodeR} ${112 + Math.sin(nodeAngle) * nodeR}`}
        stroke={accent}
        strokeOpacity="0.35"
        strokeWidth="0.7"
      />
      <rect width="200" height="224" fill={`url(#cp-fade-${seed})`} />
    </svg>
  )
}
