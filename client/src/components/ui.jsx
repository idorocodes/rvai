import { AlertCircle, Loader2 } from 'lucide-react'

const base = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50'
const variants = {
  primary: 'bg-indigo text-white hover:bg-ink',
  accent: 'bg-marigold text-ink hover:bg-white',
  outline: 'border border-line bg-white text-ink hover:border-indigo',
  danger: 'border border-record/40 bg-white text-record hover:bg-record hover:text-white',
}
export const buttonClass = (variant = 'primary') => `${base} ${variants[variant]}`

export function Button({ variant, busy, icon: Icon, children, className = '', disabled, ...props }) {
  return (
    <button type="button" {...props} disabled={disabled || busy} className={`${buttonClass(variant)} ${className}`}>
      {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : Icon && <Icon className="size-5" aria-hidden />}
      {children}
    </button>
  )
}

export function Page({ title, intro, wide, children }) {
  return (
    <div className={`mx-auto w-full px-3 py-6 sm:py-12 ${wide ? 'max-w-5xl' : 'max-w-2xl'}`}>
      <div className="rounded-[2rem] bg-paper/95 p-5 shadow-2xl shadow-ink/30 sm:p-10">
      <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
      {intro && <p className="mt-3 max-w-prose text-lg text-muted">{intro}</p>}
      <div className="mt-8">{children}</div>
      </div>
    </div>
  )
}

export function Card({ className = '', ...props }) {
  return <div {...props} className={`rounded-3xl border border-line bg-white p-6 ${className}`} />
}

export function ErrorNote({ children }) {
  if (!children) return null
  return (
    <p role="alert" className="flex gap-2 rounded-2xl bg-record/10 p-4 text-record">
      <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  )
}

export function Loading({ label = 'Loading' }) {
  return (
    <p role="status" className="flex items-center gap-2 py-8 text-muted">
      <Loader2 className="size-5 animate-spin" aria-hidden /> {label}
    </p>
  )
}

export const inputClass = 'min-h-12 w-full rounded-2xl border border-line bg-white px-4'

export const seconds = (ms) => (ms == null ? '–' : `${(ms / 1000).toFixed(1)}s`)
