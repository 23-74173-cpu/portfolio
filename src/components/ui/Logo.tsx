interface LogoProps {
  size?: number
  withWordmark?: boolean
  className?: string
}

export function LogoMark({ size = 26, className }: { size?: number; className?: string }) {
  return (
    <img
      className={className}
      src="/jedv-mark.svg"
      width={size}
      height={size}
      alt=""
    />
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
