interface LogoProps {
  tone?: 'black' | 'white'
  className?: string
}

export function Logo({ tone = 'black', className }: LogoProps) {
  return <img
    className={className}
    src={`/logo-${tone}.png`}
    width={1290}
    height={278}
    alt=""
    aria-hidden="true"
    draggable={false}
  />
}
