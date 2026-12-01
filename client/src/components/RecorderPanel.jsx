import { Mic, Square } from 'lucide-react'
import { MAX_MS } from '../hooks/useRecorder.js'
import Waveform from './Waveform.jsx'
import { ErrorNote, seconds } from './ui.jsx'

export default function RecorderPanel({ recorder, disabled, children }) {
  const { status, elapsed, clip, error, analyser, start, stop } = recorder
  const recording = status === 'recording'

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-indigo p-6 text-white">
        {children}
        <Waveform analyser={analyser} />
        <div className="mt-2 flex items-center justify-between gap-4">
          <span className="font-mono text-sm" aria-live="off">
            {seconds(clip ? clip.durationMs : elapsed)} / {seconds(MAX_MS)}
          </span>
          {status !== 'done' && (
            <button
              type="button"
              onClick={recording ? stop : start}
              disabled={disabled || status === 'starting'}
              aria-label={recording ? 'Stop recording' : 'Start recording'}
              className={`grid size-16 place-items-center rounded-full ring-4 ring-white/25 disabled:opacity-50 ${recording ? 'bg-record' : 'bg-marigold text-ink'}`}
            >
              {recording ? <Square className="size-6 fill-current" aria-hidden /> : <Mic className="size-7" aria-hidden />}
            </button>
          )}
        </div>
        <p role="status" className="mt-3 text-sm text-white/75">
          {recording ? 'Recording. Tap the square when you finish.' : status === 'done' ? 'Listen back before you continue.' : 'Tap the microphone to start.'}
        </p>
      </div>
      {clip && <audio controls src={clip.url} className="w-full" />}
      <ErrorNote>{error}</ErrorNote>
    </div>
  )
}
