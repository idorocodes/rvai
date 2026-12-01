import { useState } from 'react'
import { RotateCcw, SkipForward, Upload } from 'lucide-react'
import RecorderPanel from '../components/RecorderPanel.jsx'
import { Button, ErrorNote, Loading, Page, buttonClass } from '../components/ui.jsx'
import { useAsync } from '../hooks/useAsync.js'
import { useRecorder } from '../hooks/useRecorder.js'
import { api } from '../lib/api.js'
import { Link } from '../lib/router.jsx'
import { speakerToken } from '../lib/storage.js'

async function loadSession() {
  const { speaker, clips } = await api.getMe()
  const lists = await Promise.all(speaker.languages.map((l) => api.getPrompts(l)))
  const done = new Set(clips.map((c) => c.promptId))
  const all = lists.flatMap((l) => l.prompts)
  return { queue: all.filter((p) => !done.has(p.id)), total: all.length }
}

function Session({ data }) {
  const [queue, setQueue] = useState(data.queue)
  const [sent, setSent] = useState(data.total - data.queue.length)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const recorder = useRecorder()
  const prompt = queue[0]

  if (!prompt) {
    return (
      <div className="space-y-4">
        <h2 className="text-2xl font-bold">All {data.total} sentences recorded</h2>
        <p className="text-muted">Thank you. Save your contributor code so you can manage these later.</p>
        <Link to="/my-data" className={buttonClass()}>View my recordings</Link>
      </div>
    )
  }

  async function upload() {
    setBusy(true)
    setError('')
    try {
      await api.uploadClip({ audio: recorder.clip.blob, promptId: prompt.id, durationMs: recorder.clip.durationMs })
      recorder.reset()
      setSent((n) => n + 1)
      setQueue((q) => q.slice(1))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex justify-between text-sm text-muted">
          <span>{sent} of {data.total} sent</span>
          <span className="capitalize">{prompt.language}</span>
        </div>
        <progress value={sent} max={data.total} aria-label="Recordings sent" className="h-2 w-full appearance-none overflow-hidden rounded-full [&::-moz-progress-bar]:bg-indigo [&::-webkit-progress-bar]:bg-line [&::-webkit-progress-value]:bg-indigo" />
      </div>
      <RecorderPanel recorder={recorder} disabled={busy}>
        <p className="mb-2 text-sm text-white/70">Read this aloud, the way you normally talk</p>
        <p lang={prompt.language === 'yoruba' ? 'yo' : prompt.language === 'pidgin' ? 'pcm' : 'en'} className="font-display text-2xl font-medium leading-snug sm:text-3xl">{prompt.text}</p>
      </RecorderPanel>
      <ErrorNote>{error}</ErrorNote>
      <div className="flex flex-wrap gap-3">
        {recorder.clip ? (
          <>
            <Button icon={Upload} busy={busy} onClick={upload}>Send recording</Button>
            <Button variant="outline" icon={RotateCcw} disabled={busy} onClick={recorder.reset}>Record again</Button>
          </>
        ) : (
          <Button variant="outline" icon={SkipForward} disabled={recorder.status !== 'idle' || queue.length < 2} onClick={() => { recorder.reset(); setQueue((q) => [...q.slice(1), q[0]]) }}>
            Skip for now
          </Button>
        )}
      </div>
    </div>
  )
}

function Loader() {
  const { data, error, loading, reload } = useAsync(loadSession, [])
  if (loading) return <Loading label="Getting your sentences" />
  if (error) {
    return (
      <div className="space-y-4">
        <ErrorNote>{error.message}</ErrorNote>
        <div className="flex flex-wrap gap-3">
          <Button onClick={reload}>Try again</Button>
          {error.status === 401 && <Button variant="outline" onClick={() => { speakerToken.clear(); window.location.hash = '/consent' }}>Sign up again</Button>}
        </div>
      </div>
    )
  }
  return <Session data={data} />
}

export default function Record() {
  return (
    <Page title="Record" intro="Find a quiet spot and hold your phone as you would for a voice note.">
      {speakerToken.get() ? <Loader /> : <Link to="/consent" className={buttonClass()}>Give permission to start</Link>}
    </Page>
  )
}
