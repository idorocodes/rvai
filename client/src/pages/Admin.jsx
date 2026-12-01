import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, LogIn, LogOut, Play, Trash2, Upload } from 'lucide-react'
import { Button, Card, ErrorNote, Loading, Page, inputClass, seconds } from '../components/ui.jsx'
import { useAsync } from '../hooks/useAsync.js'
import { api } from '../lib/api.js'
import { adminToken } from '../lib/storage.js'

function Login({ onDone }) {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { token } = await api.adminLogin(password)
      adminToken.set(token)
      onDone()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <Page title="Team sign in">
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="mb-2 block font-medium">Password</span>
          <input type="password" autoComplete="current-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <ErrorNote>{error}</ErrorNote>
        <Button type="submit" icon={LogIn} busy={busy} disabled={!password}>Sign in</Button>
      </form>
    </Page>
  )
}

function AiUpload({ onDone, onAuthError }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState({ error: '', ok: '' })

  async function submit(e) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    setBusy(true)
    setMessage({ error: '', ok: '' })
    try {
      await api.adminUploadAiClip({
        audio: data.get('audio'),
        speakerId: data.get('speakerId').trim(),
        generator: data.get('generator').trim(),
        promptId: data.get('promptId').trim() || undefined,
      })
      form.reset()
      setMessage({ error: '', ok: 'AI clip added.' })
      onDone()
    } catch (err) {
      if (err.status === 401) return onAuthError()
      setMessage({ error: err.message, ok: '' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <h2 className="text-lg font-bold">Add an AI clip</h2>
      <p className="mt-1 text-muted">Only for speakers who agreed to voice cloning.</p>
      <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
        {[['speakerId', 'Speaker ID', true], ['generator', 'Generator', true], ['promptId', 'Sentence ID (optional)', false]].map(([name, label, required]) => (
          <label key={name} className="block">
            <span className="mb-1 block text-sm font-medium">{label}</span>
            <input name={name} required={required} className={inputClass} />
          </label>
        ))}
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Audio file</span>
          <input name="audio" type="file" accept="audio/*,.opus,.m4a" required className={`${inputClass} py-3 text-sm`} />
        </label>
        <div className="space-y-3 sm:col-span-2">
          <ErrorNote>{message.error}</ErrorNote>
          {message.ok && <p role="status" className="text-leaf">{message.ok}</p>}
          <Button type="submit" icon={Upload} busy={busy}>Add clip</Button>
        </div>
      </form>
    </Card>
  )
}

function Dashboard({ onSignOut }) {
  const [page, setPage] = useState(1)
  const [label, setLabel] = useState('all')
  const stats = useAsync(() => api.adminStats(), [])
  const list = useAsync(() => api.adminClips({ page, label }), [page, label])
  const [player, setPlayer] = useState(null)
  const [error, setError] = useState('')

  const signOut = () => { adminToken.clear(); onSignOut() }
  const expired = [stats.error, list.error].some((e) => e?.status === 401)
  useEffect(() => { if (expired) signOut() }, [expired])
  useEffect(() => () => { if (player) URL.revokeObjectURL(player.url) }, [player])

  const refresh = () => { stats.reload(); list.reload() }
  async function act(fn) {
    setError('')
    try {
      await fn()
    } catch (err) {
      if (err.status === 401) return signOut()
      setError(err.message)
    }
  }
  const play = (id) => act(async () => setPlayer({ id, url: URL.createObjectURL(await api.adminClipAudio(id)) }))
  const remove = (id) => window.confirm(`Delete clip ${id}?`) && act(async () => {
    await api.adminDeleteClip(id)
    if (player?.id === id) setPlayer(null)
    if (list.data.clips.length === 1 && page > 1) setPage(page - 1)
    refresh()
  })
  const download = () => act(async () => {
    const url = URL.createObjectURL(await api.adminExport())
    Object.assign(document.createElement('a'), { href: url, download: 'clips.csv' }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  })
  const pages = list.data ? Math.max(1, Math.ceil(list.data.total / list.data.pageSize)) : 1

  return (
    <Page wide title="Collected data">
      <div className="space-y-6">
        <div className="flex flex-wrap gap-3">
          <Button icon={Download} onClick={download}>Download clips.csv</Button>
          <Button variant="outline" icon={LogOut} onClick={signOut}>Sign out</Button>
        </div>
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[['speakers', 'Speakers'], ['clips', 'All clips'], ['real', 'Real'], ['ai', 'AI']].map(([key, name]) => (
            <Card key={key}>
              <dt className="text-sm text-muted">{name}</dt>
              <dd className="font-display text-3xl font-bold">{stats.data?.[key] ?? '–'}</dd>
            </Card>
          ))}
        </dl>
        <ErrorNote>{error || stats.error?.message || list.error?.message}</ErrorNote>
        <AiUpload onDone={refresh} onAuthError={signOut} />
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Clips</h2>
            <label className="flex items-center gap-2 text-sm">Show
              <select value={label} onChange={(e) => { setLabel(e.target.value); setPage(1) }} className="min-h-11 rounded-full border border-line bg-white px-4">
                <option value="all">All</option>
                <option value="real">Real</option>
                <option value="ai">AI</option>
              </select>
            </label>
          </div>
          {player && <audio key={player.url} controls autoPlay src={player.url} className="mt-3 w-full" aria-label={`Clip ${player.id}`} />}
          {list.loading ? <Loading /> : list.data?.clips.length === 0 ? <p className="mt-3 text-muted">No clips match this filter.</p> : list.data && (
            <div className="mt-3 overflow-x-auto rounded-3xl border border-line bg-white">
              <table className="w-full min-w-xl text-left text-sm">
                <thead className="border-b border-line text-muted">
                  <tr>{['Clip', 'Speaker', 'Label', 'Generator', 'Length', 'Actions'].map((h) => <th key={h} className="p-4 font-medium">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {list.data.clips.map((c) => (
                    <tr key={c.id}>
                      <td className="p-4 font-mono">{c.id}</td>
                      <td className="p-4 font-mono">{c.speakerId}</td>
                      <td className="p-4">{c.label}</td>
                      <td className="p-4">{c.generator ?? '–'}</td>
                      <td className="p-4">{seconds(c.durationMs)}</td>
                      <td className="flex gap-1 p-2">
                        <button type="button" onClick={() => play(c.id)} aria-label={`Play ${c.id}`} className="grid size-11 place-items-center rounded-full hover:bg-indigo-soft"><Play className="size-4" aria-hidden /></button>
                        <button type="button" onClick={() => remove(c.id)} aria-label={`Delete ${c.id}`} className="grid size-11 place-items-center rounded-full text-record hover:bg-record/10"><Trash2 className="size-4" aria-hidden /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {pages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-4">
              <Button variant="outline" icon={ChevronLeft} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
              <span className="text-sm text-muted">Page {page} of {pages}</span>
              <Button variant="outline" icon={ChevronRight} disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          )}
        </section>
      </div>
    </Page>
  )
}

export default function Admin() {
  const [signedIn, setSignedIn] = useState(() => Boolean(adminToken.get()))
  return signedIn ? <Dashboard onSignOut={() => setSignedIn(false)} /> : <Login onDone={() => setSignedIn(true)} />
}
