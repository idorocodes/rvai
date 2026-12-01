import { useRef, useState } from 'react'
import { Bot, FileAudio, HelpCircle, RotateCcw, ScanSearch, Upload, UserRound } from 'lucide-react'
import RecorderPanel from '../components/RecorderPanel.jsx'
import { Button, Card, ErrorNote, Page } from '../components/ui.jsx'
import { useRecorder } from '../hooks/useRecorder.js'
import { api, isMock } from '../lib/api.js'

const MAX_BYTES = 10 * 1024 * 1024
const VERDICTS = {
  likely_human: { icon: UserRound, title: 'Likely human', tone: 'text-leaf' },
  likely_ai: { icon: Bot, title: 'Likely AI', tone: 'text-record' },
  unsure: { icon: HelpCircle, title: 'Not sure', tone: 'text-indigo' },
}

export default function Check() {
  const recorder = useRecorder()
  const [file, setFile] = useState(null)
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const picker = useRef(null)
  const audio = file ?? recorder.clip?.blob

  function clear() {
    recorder.reset()
    setFile(null)
    setResult(null)
    setError('')
    if (picker.current) picker.current.value = ''
  }

  function choose(e) {
    const next = e.target.files?.[0]
    if (!next) return
    clear()
    if (next.size > MAX_BYTES) return setError('That file is over 10 MB. Choose a shorter clip.')
    setFile(next)
  }

  async function check() {
    setBusy(true)
    setError('')
    try {
      setResult(await api.checkVoice(audio))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const verdict = result && (VERDICTS[result.verdict] ?? VERDICTS.unsure)

  return (
    <Page title="Check a voice" intro="Upload a voice note or record one. The answer is an estimate and can be wrong.">
      <div className="space-y-5">
        {!file && !result && <RecorderPanel recorder={recorder} disabled={busy} />}
        {!result && (
          <div>
            <input ref={picker} id="file" type="file" accept="audio/*,.opus,.m4a" onChange={choose} className="sr-only" disabled={busy || recorder.status === 'recording'} />
            <label htmlFor="file" className="flex cursor-pointer items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-line bg-white p-6 text-center hover:border-indigo">
              {file ? <FileAudio className="size-6" aria-hidden /> : <Upload className="size-6" aria-hidden />}
              <span className="break-all">{file ? file.name : 'Or choose an audio file, up to 10 MB'}</span>
            </label>
          </div>
        )}
        <ErrorNote>{error}</ErrorNote>
        {verdict && (
          <Card role="status" className="text-center">
            <verdict.icon className={`mx-auto size-12 ${verdict.tone}`} aria-hidden />
            <h2 className={`mt-3 text-3xl font-bold ${verdict.tone}`}>{verdict.title}</h2>
            {typeof result.score === 'number' && <p className="mt-2 font-mono text-sm text-muted">Model score for AI: {result.score.toFixed(2)} (0 to 1)</p>}
            <p className="mx-auto mt-4 max-w-md text-muted">
              {isMock ? 'Demo mode: no detector ran. This is a placeholder result.' : 'Do not send money or share codes based on this. Call the person on a number you already know.'}
            </p>
          </Card>
        )}
        <div className="flex flex-wrap gap-3">
          {!result && <Button icon={ScanSearch} busy={busy} disabled={!audio} onClick={check}>Check this clip</Button>}
          {(audio || result) && <Button variant="outline" icon={RotateCcw} disabled={busy} onClick={clear}>Start over</Button>}
        </div>
      </div>
    </Page>
  )
}
