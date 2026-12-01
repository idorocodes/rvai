import { useState } from 'react'
import { Check, Copy, KeyRound, Trash2 } from 'lucide-react'
import { Button, Card, ErrorNote, Loading, Page, buttonClass, inputClass, seconds } from '../components/ui.jsx'
import { useAsync } from '../hooks/useAsync.js'
import { api } from '../lib/api.js'
import { Link } from '../lib/router.jsx'
import { speakerToken } from '../lib/storage.js'

function Recordings({ token, onSignOut }) {
  const { data, error, loading, reload } = useAsync(() => api.getMe(), [token])
  const [busy, setBusy] = useState('')
  const [failure, setFailure] = useState('')
  const [copied, setCopied] = useState(false)

  async function run(key, question, action) {
    if (!window.confirm(question)) return
    setBusy(key)
    setFailure('')
    try {
      await action()
    } catch (err) {
      setFailure(err.message)
    } finally {
      setBusy('')
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(token)
      setCopied(true)
    } catch {
      setFailure('Copying failed. Select the code and copy it yourself.')
    }
  }

  if (loading && !data) return <Loading label="Finding your recordings" />
  if (error) {
    return (
      <div className="space-y-4">
        <ErrorNote>{error.message}</ErrorNote>
        <div className="flex flex-wrap gap-3">
          <Button onClick={reload}>Try again</Button>
          <Button variant="outline" onClick={onSignOut}>Use a different code</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-lg font-bold">Your contributor code</h2>
        <p className="mt-1 text-muted">Keep it private. Anyone with it can delete your recordings.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <code className="break-all rounded-xl bg-indigo-soft px-4 py-3 font-mono text-sm">{token}</code>
          <Button variant="outline" icon={copied ? Check : Copy} onClick={copy}>{copied ? 'Copied' : 'Copy code'}</Button>
        </div>
      </Card>
      <ErrorNote>{failure}</ErrorNote>
      <section>
        <h2 className="text-lg font-bold">Recordings ({data.clips.length})</h2>
        {data.clips.length === 0 ? (
          <p className="mt-3 text-muted">Nothing here yet. <Link to="/record" className="text-indigo underline">Record a sentence</Link>.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-3xl border border-line bg-white">
            {data.clips.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-medium">{c.promptId ?? c.id}{c.label === 'ai' && ' (AI copy)'}</p>
                  <p className="text-sm text-muted">{new Date(c.createdAt).toLocaleString()} · {seconds(c.durationMs)}</p>
                </div>
                <Button variant="danger" icon={Trash2} busy={busy === c.id} disabled={Boolean(busy)} aria-label={`Delete ${c.promptId ?? c.id}`}
                  onClick={() => run(c.id, 'Delete this recording?', async () => { await api.deleteMyClip(c.id); reload() })}>
                  Delete
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="flex flex-wrap gap-3 border-t border-line pt-6">
        <Button variant="danger" icon={Trash2} busy={busy === 'all'} disabled={Boolean(busy)}
          onClick={() => run('all', 'Delete all your recordings and withdraw permission? This cannot be undone.', async () => { await api.deleteMe(); onSignOut() })}>
          Delete everything
        </Button>
        <Button variant="outline" disabled={Boolean(busy)} onClick={() => window.confirm('Remove the code from this browser? Your recordings stay stored. Copy the code first.') && onSignOut()}>
          Forget code on this device
        </Button>
      </div>
    </div>
  )
}

export default function MyData() {
  const [token, setToken] = useState(() => speakerToken.get())
  const [draft, setDraft] = useState('')

  const signOut = () => { speakerToken.clear(); setToken(null); setDraft('') }
  const signIn = (e) => {
    e.preventDefault()
    if (!draft.trim()) return
    speakerToken.set(draft.trim())
    setToken(draft.trim())
  }

  return (
    <Page title="My recordings" intro="See what you have sent and remove any of it.">
      {token ? (
        <Recordings token={token} onSignOut={signOut} />
      ) : (
        <form onSubmit={signIn} className="space-y-4">
          <label className="block">
            <span className="mb-2 block font-medium">Contributor code</span>
            <input className={`${inputClass} font-mono`} value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" spellCheck="false" />
          </label>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" icon={KeyRound} disabled={!draft.trim()}>Show my recordings</Button>
            <Link to="/consent" className={buttonClass('outline')}>I am new here</Link>
          </div>
        </form>
      )}
    </Page>
  )
}
