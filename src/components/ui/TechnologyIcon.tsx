import type { CSSProperties } from 'react'
import {
  SiArduino,
  SiCss,
  SiDocker,
  SiExpress,
  SiGithub,
  SiHtml5,
  SiJavascript,
  SiLaravel,
  SiLinux,
  SiMariadb,
  SiMysql,
  SiNodedotjs,
  SiOpenjdk,
  SiPhp,
  SiPython,
  SiRaspberrypi,
  SiReact,
  SiSharp,
  SiSqlite,
  SiTypescript,
} from 'react-icons/si'
import {
  FaBrain,
  FaChartArea,
  FaChartBar,
  FaChartPie,
  FaDatabase,
  FaKey,
  FaNetworkWired,
  FaProjectDiagram,
  FaShieldAlt,
} from 'react-icons/fa'
import type { IconType } from 'react-icons'

type BrandColor = { ink: string; glow?: string }

const technologyIcons: Record<string, IconType> = {
  'node.js': SiNodedotjs,
  'express.js': SiExpress,
  laravel: SiLaravel,
  php: SiPhp,
  'rest apis': FaNetworkWired,
  'authentication & access control': FaKey,
  python: SiPython,
  sql: FaDatabase,
  'power bi': FaChartBar,
  tableau: FaChartPie,
  'data modeling': FaProjectDiagram,
  sarima: FaChartArea,
  xgboost: FaBrain,
  mysql: SiMysql,
  mariadb: SiMariadb,
  sqlite: SiSqlite,
  'relational schema design': FaDatabase,
  'aes-256-gcm': FaShieldAlt,
  docker: SiDocker,
  linux: SiLinux,
  'git / github': SiGithub,
  'raspberry pi': SiRaspberrypi,
  arduino: SiArduino,
  'basic networking': FaNetworkWired,
  javascript: SiJavascript,
  typescript: SiTypescript,
  java: SiOpenjdk,
  'c#': SiSharp,
  react: SiReact,
  html: SiHtml5,
  css: SiCss,
}

// These are the same light-surface brand colors used by the source portfolio.
const technologyColors: Record<string, BrandColor> = {
  'node.js': { ink: '#278434', glow: '#339933' },
  'express.js': { ink: '#252525', glow: '#626262' },
  laravel: { ink: '#D92D20', glow: '#FF2D20' },
  php: { ink: '#6862A6', glow: '#777BB4' },
  python: { ink: '#3776AB' },
  'power bi': { ink: '#7A6200', glow: '#F2C811' },
  tableau: { ink: '#B85A1B', glow: '#E97627' },
  mysql: { ink: '#4479A1' },
  mariadb: { ink: '#003545', glow: '#7AC3D8' },
  sqlite: { ink: '#0F80CC' },
  docker: { ink: '#1D7CC2', glow: '#2496ED' },
  'git / github': { ink: '#24292F', glow: '#636A73' },
  'raspberry pi': { ink: '#C51D4A' },
  arduino: { ink: '#00878F' },
  linux: { ink: '#252525', glow: '#686868' },
  javascript: { ink: '#8A6D00', glow: '#F7DF1E' },
  typescript: { ink: '#3178C6' },
  java: { ink: '#C76E00', glow: '#ED8B00' },
  'c#': { ink: '#512BD4', glow: '#7C5CFF' },
  react: { ink: '#0E7C9E', glow: '#61DAFB' },
  html: { ink: '#C63D1E', glow: '#E34F26' },
  css: { ink: '#1572B6' },
}

const labelColors: Record<string, BrandColor> = {
  'rest apis': { ink: '#59616B' },
  'authentication & access control': { ink: '#59616B' },
  sql: { ink: '#59616B' },
  'data modeling': { ink: '#59616B' },
  sarima: { ink: '#59616B' },
  xgboost: { ink: '#59616B' },
  'relational schema design': { ink: '#59616B' },
  'aes-256-gcm': { ink: '#59616B' },
  'basic networking': { ink: '#59616B' },
}

export function TechnologyIcon({ name }: { name: string }) {
  const key = name.toLowerCase()
  const Icon = technologyIcons[key]
  if (!Icon) return null

  const color = technologyColors[key] ?? labelColors[key]
  const style = color
    ? ({ '--technology-ink': color.ink, '--technology-glow': color.glow ?? color.ink } as CSSProperties)
    : undefined

  return <Icon className="technology-icon" aria-hidden="true" focusable="false" style={style} />
}
