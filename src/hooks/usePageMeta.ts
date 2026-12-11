import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

export function usePageMeta(title: string, description: string) {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = title
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'description'
      document.head.appendChild(meta)
    }
    meta.content = description
  }, [title, description, pathname])
}
