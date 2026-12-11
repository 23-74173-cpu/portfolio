import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/instrument-sans/latin-400.css'
import '@fontsource/instrument-sans/latin-500.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/portfolio.css'
import App from './App'

const supportsViewTransitions = typeof document.startViewTransition === 'function'
document.documentElement.classList.toggle('has-view-transitions', supportsViewTransitions)

const root = document.getElementById('root')
if (!root) throw new Error('The application root is missing from index.html.')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
