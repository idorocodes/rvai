import { useState } from 'react'
import { AudioLines, Menu, X } from 'lucide-react'
import { isMock } from '../lib/api.js'
import { Link } from '../lib/router.jsx'

const NAV = [
  { to: '/record', label: 'Record' },
  { to: '/check', label: 'Check a voice' },
  { to: '/my-data', label: 'My recordings' },
  { to: '/privacy', label: 'Privacy' },
]

export default function Layout({ path, children }) {
  const [open, setOpen] = useState(false)
  const links = NAV.map(({ to, label }) => (
    <Link
      key={to}
      to={to}
      onClick={() => setOpen(false)}
      aria-current={path === to ? 'page' : undefined}
      className="rounded-full px-4 py-2 text-sm font-medium text-muted hover:text-ink aria-[current=page]:bg-indigo-soft aria-[current=page]:text-indigo"
    >
      {label}
    </Link>
  ))

  return (
    <div className="flex min-h-dvh flex-col">
      <div aria-hidden className="fixed inset-0 -z-10 bg-indigo bg-[url(/background.jpg)] bg-cover bg-[position:70%_bottom]" />
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main').focus() }} className="sr-only focus:not-sr-only focus:p-3">
        Skip to content
      </a>
      {isMock && (
        <p className="bg-marigold px-4 py-2 text-center text-sm font-medium">
          Demo mode: nothing is sent to a server, and refreshing clears it.
        </p>
      )}
      <header className="border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold" onClick={() => setOpen(false)}>
            RVAI
          </Link>
          <nav className="hidden gap-1 md:flex" aria-label="Main">{links}</nav>
          <button type="button" className="grid size-11 place-items-center md:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">
            {open ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
        </div>
        {open && <nav className="flex flex-col gap-1 border-t border-line p-3 md:hidden" aria-label="Main">{links}</nav>}
      </header>
      <main id="main" tabIndex={-1} className="flex-1">{children}</main>
      <footer className="border-t border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap justify-between gap-2 px-4 py-6 text-sm text-muted">
          <p>A student-built research pilot on AI voice detection.</p>
          <Link to="/admin" className="underline underline-offset-4">Team sign in</Link>
        </div>
      </footer>
    </div>
  )
}
