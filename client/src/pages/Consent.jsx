import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { api } from '../lib/api.js'
import { Link, navigate } from '../lib/router.jsx'
import { speakerToken } from '../lib/storage.js'
import { Button, Card, ErrorNote, Page, buttonClass } from '../components/ui.jsx'

// Bump this whenever the wording below changes, so the server records what each person agreed to.
export const CONSENT_VERSION = '2026-12-01'
const LANGUAGES = [['english', 'English'], ['pidgin', 'Pidgin'], ['yoruba', 'Yoruba']]
const CHOICES = [
  ['adult', 'I am 18 or older.', true],
  ['recording', 'You may record and store my voice.', true],
  ['research', 'You may use my recordings to build and test voice detectors.', true],
  ['cloning', 'You may make AI copies of my voice, only to test detectors.', false],
]

export default function Consent() {
  const [checked, setChecked] = useState({})
  const [languages, setLanguages] = useState(['english'])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [existing, setExisting] = useState(() => speakerToken.get())
  const ready = CHOICES.every(([key, , required]) => !required || checked[key]) && languages.length > 0

  async function submit(e) {
    e.preventDefault()
    if (!ready) return
    setBusy(true)
    setError('')
    try {
      const { token } = await api.createSpeaker({
        consentVersion: CONSENT_VERSION,
        consent: Object.fromEntries(CHOICES.map(([key]) => [key, Boolean(checked[key])])),
        languages,
      })
      speakerToken.set(token)
      navigate('/record')
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  if (existing) {
    return (
      <Page title="You have already signed up" intro="This browser has a contributor code saved.">
        <div className="flex flex-wrap gap-3">
          <Link to="/record" className={buttonClass()}>Continue recording</Link>
          <Button variant="outline" onClick={() => {
            if (!window.confirm('Remove the saved code from this browser? Copy it from My recordings first if you may want to delete your clips later.')) return
            speakerToken.clear()
            setExisting(null)
          }}>Sign up someone else</Button>
        </div>
      </Page>
    )
  }

  return (
    <Page title="Before you record" intro="Tick only what you agree to. We do not ask for your name.">
      <form onSubmit={submit} className="space-y-6">
        <Card>
          <fieldset className="space-y-4">
            <legend className="mb-2 font-display text-lg font-bold">Your permission</legend>
            {CHOICES.map(([key, text, required]) => (
              <label key={key} className="flex cursor-pointer gap-3">
                <input type="checkbox" className="mt-1 size-5 shrink-0 accent-indigo" checked={Boolean(checked[key])} onChange={(e) => setChecked({ ...checked, [key]: e.target.checked })} />
                <span>{text} <span className="text-sm text-muted">({required ? 'required' : 'optional'})</span></span>
              </label>
            ))}
          </fieldset>
        </Card>
        <Card>
          <fieldset>
            <legend className="mb-3 font-display text-lg font-bold">Languages you will record</legend>
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map(([value, label]) => (
                <label key={value} className="cursor-pointer rounded-full border border-line px-5 py-2.5 has-checked:border-indigo has-checked:bg-indigo has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-marigold">
                  <input type="checkbox" className="sr-only" checked={languages.includes(value)} onChange={(e) => setLanguages(e.target.checked ? [...languages, value] : languages.filter((l) => l !== value))} />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        </Card>
        <p className="text-muted">Read the <Link to="/privacy" className="text-indigo underline">privacy notes</Link> before you agree.</p>
        <ErrorNote>{error}</ErrorNote>
        <Button type="submit" busy={busy} disabled={!ready} icon={ArrowRight}>Agree and continue</Button>
      </form>
    </Page>
  )
}
