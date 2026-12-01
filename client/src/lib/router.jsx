import { useEffect, useState } from 'react'

// Small hash router: works on any static host without rewrite rules.
const read = () => window.location.hash.replace(/^#/, '') || '/'

export function useRoute() {
  const [path, setPath] = useState(read)
  useEffect(() => {
    const onChange = () => {
      setPath(read())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return path
}

export const navigate = (to) => {
  window.location.hash = to
}

export function Link({ to, ...props }) {
  return <a href={`#${to}`} {...props} />
}
