import { ArrowRight, Mic, ShieldCheck, Trash2 } from 'lucide-react'
import { Link } from '../lib/router.jsx'
import { buttonClass } from '../components/ui.jsx'

const STEPS = [
  ['Agree', 'Read what your recordings are used for and choose what you allow.'],
  ['Read aloud', 'Record short sentences in English, Pidgin or Yoruba.'],
  ['Stay in control', 'Play back, delete one clip, or remove everything later.'],
]

export default function Home() {
  return (
    <>
      <section className="flex min-h-[85svh] bg-gradient-to-b from-ink/50  via-ink/10 to-transparent text-white">
        <div className="mx-auto w-full max-w-5xl px-4 pb-24 pt-14 text-center sm:pt-24">
          <h1 className="mx-auto max-w-3xl mt-30 text-balance text-4xl font-semibold leading-[1.1] tracking-tight [text-shadow:0_2px_24px_rgb(26_11_54/0.7)] sm:text-6xl">
            Can a machine tell your voice from a fake one?
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg font-bold font-medium [text-shadow:0_1px_12px_rgb(26_11_54/0.9)]">
            We are testing AI voice detectors on Nigerian speech. Lend a few short recordings so we can find out where they fail.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link to="/consent" className={buttonClass('accent')}>
              <Mic className="size-5" aria-hidden /> Record my voice
            </Link>
            <Link to="/check" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/50 bg-ink/50 px-6 font-medium backdrop-blur hover:border-white">
              Check a voice <ArrowRight className="size-5" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-paper">
        <div className="mx-auto max-w-5xl px-4 py-16">
        <h2 className="text-2xl font-bold">How contributing works</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="border-t-2 border-indigo pt-4">
              <span className="font-mono text-sm text-muted">Step {i + 1}</span>
              <h3 className="mt-1 text-xl font-bold">{title}</h3>
              <p className="mt-2 text-muted">{text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-14 grid gap-4 md:grid-cols-2">
          <p className="flex gap-3 rounded-3xl bg-indigo-soft p-6">
            <ShieldCheck className="size-6 shrink-0 text-indigo" aria-hidden />
            Voice cloning is a separate choice. You can record without agreeing to it.
          </p>
          <p className="flex gap-3 rounded-3xl bg-indigo-soft p-6">
            <Trash2 className="size-6 shrink-0 text-indigo" aria-hidden />
            Save your contributor code. You need it to delete recordings from another device.
          </p>
        </div>
        </div>
      </section>
    </>
  )
}
