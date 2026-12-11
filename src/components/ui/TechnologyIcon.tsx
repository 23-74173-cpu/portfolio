import type { ComponentType } from 'react'
import {
  SiArduino,
  SiClaude,
  SiCodeigniter,
  SiCplusplus,
  SiCss,
  SiCursor,
  SiDocker,
  SiExpo,
  SiExpress,
  SiGit,
  SiGithub,
  SiHostinger,
  SiHtml5,
  SiJavascript,
  SiJsonwebtokens,
  SiLaravel,
  SiLinux,
  SiMariadb,
  SiMysql,
  SiNextdotjs,
  SiNodedotjs,
  SiOpencode,
  SiPhp,
  SiPython,
  SiRailway,
  SiRaspberrypi,
  SiReact,
  SiSharp,
  SiSqlite,
  SiTailwindcss,
  SiTypescript,
  SiVercel,
  SiXampp,
} from 'react-icons/si'
import { FaJava, FaWindows } from 'react-icons/fa'
import { IoLogoTableau } from 'react-icons/io5'
import {
  Brain,
  ChartSpline,
  Database,
  KeyRound,
  LockKeyhole,
  Network,
  ScrollText,
  Sparkles,
  Table2,
  TrendingUp,
  Webhook,
  Workflow,
} from 'lucide-react'

type GlyphProps = {
  className?: string
  size?: number
  'aria-hidden'?: boolean
  focusable?: 'true' | 'false'
}
type Glyph = ComponentType<GlyphProps>

// Product silhouette from Wikimedia's New Power BI Logo.svg (Microsoft mark),
// with gradients/shadows replaced by monochrome fills. No external asset load.
const PowerBiMark = ({ className, size = 16 }: GlyphProps) => (
  <svg className={className} width={size} height={size} viewBox="0 0 630 630" fill="currentColor" aria-hidden="true" focusable="false">
    <g transform="translate(77.5 0)">
      <rect x="256" width="219" height="630" rx="26" />
      <path opacity=".8" d="M346 604v26H153c-14.36 0-26-11.64-26-26V183c0-14.36 11.64-26 26-26h167c14.36 0 26 11.64 26 26v421Z" />
      <path opacity=".65" d="M219 604v26H26c-14.36 0-26-11.64-26-26V341c0-14.36 11.64-26 26-26h167c14.36 0 26 11.64 26 26v263Z" />
    </g>
  </svg>
)

const FigmaMark = ({ className, size = 16 }: GlyphProps) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M7 2h5v6H7a3 3 0 1 1 0-6Z" />
    <path d="M12 2h3a3 3 0 1 1 0 6h-3V2Z" />
    <path d="M7 8h5v6H7a3 3 0 1 1 0-6Z" />
    <path d="M12 8h3a3 3 0 1 1 0 6h-3V8Z" />
    <path d="M7 14h5v3a3 3 0 1 1-5-3Z" />
  </svg>
)

const technologyIcons: Record<string, Glyph> = {
  'node.js': SiNodedotjs,
  'express.js': SiExpress,
  laravel: SiLaravel,
  codeigniter: SiCodeigniter,
  php: SiPhp,
  python: SiPython,
  sql: Database,
  'power bi': PowerBiMark,
  tableau: IoLogoTableau,
  'data modeling': Workflow,
  forecasting: TrendingUp,
  sarima: ChartSpline,
  xgboost: Brain,
  mysql: SiMysql,
  mariadb: SiMariadb,
  sqlite: SiSqlite,
  'relational schema design': Table2,
  encryption: LockKeyhole,
  'audit logging': ScrollText,
  docker: SiDocker,
  'git / github': SiGithub,
  git: SiGit,
  linux: SiLinux,
  windows: FaWindows,
  railway: SiRailway,
  hostinger: SiHostinger,
  vercel: SiVercel,
  'xampp / lampp': SiXampp,
  'basic networking': Network,
  'raspberry pi': SiRaspberrypi,
  arduino: SiArduino,
  javascript: SiJavascript,
  typescript: SiTypescript,
  java: FaJava,
  'java swing': FaJava,
  'c#': SiSharp,
  'c++': SiCplusplus,
  react: SiReact,
  'react native (expo)': SiExpo,
  'next.js': SiNextdotjs,
  'tailwind css': SiTailwindcss,
  html: SiHtml5,
  css: SiCss,
  'rest apis': Webhook,
  'authentication & access control': KeyRound,
  'jwt auth': SiJsonwebtokens,
  bcryptjs: KeyRound,
  'ai integration': Sparkles,
  'claude code': SiClaude,
  opencode: SiOpencode,
  cursor: SiCursor,
  figma: FigmaMark,
}

function normalize(name: string) {
  const n = name.toLowerCase().trim()
  if (n.includes('react native')) return 'react native (expo)'
  if (n.includes('power bi')) return 'power bi'
  if (n.includes('tailwind')) return 'tailwind css'
  if (n.includes('raspberry pi')) return 'raspberry pi'
  if (n.includes('arduino')) return 'arduino'
  if (n.includes('java swing')) return 'java swing'
  if (n.includes('aes') || n.includes('encryption')) return 'encryption'
  if (n.includes('data model')) return 'data modeling'
  if (n.includes('relational schema')) return 'relational schema design'
  if (n.includes('authentication') || n.includes('access control')) return 'authentication & access control'
  if (n.includes('jwt')) return 'jwt auth'
  if (n.includes('bcrypt')) return 'bcryptjs'
  if (n.includes('network')) return 'basic networking'
  if (n.includes('rest api')) return 'rest apis'
  if (n.includes('audit')) return 'audit logging'
  if (n.includes('forecast')) return 'forecasting'
  if (n.includes('sarima')) return 'sarima'
  if (n.includes('xgboost')) return 'xgboost'
  if (n.includes('xampp') || n.includes('lampp')) return 'xampp / lampp'
  if (n.includes('git')) return 'git / github'
  if (n.includes('sql') && !/(mysql|mariadb|sqlite)/.test(n)) return 'sql'
  if (n === 'java') return 'java'
  if (n === 'c++') return 'c++'
  if (n === 'c#') return 'c#'
  if (n === 'html') return 'html'
  if (n === 'css') return 'css'
  if (n === 'ai integration') return 'ai integration'
  return n
}

export function TechnologyIcon({ name }: { name: string }) {
  const key = normalize(name)
  const Icon = technologyIcons[key]
  if (!Icon) return <span className="technology-icon" data-technology="generic" aria-hidden="true" />
  return (
    <span className="technology-icon" data-technology={key} aria-hidden="true">
      <Icon className="technology-icon__glyph" size={16} focusable="false" />
    </span>
  )
}
