import { useCallback, useEffect, useRef, useState } from 'react'

export const MIN_MS = 2000
export const MAX_MS = 20000
const TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus']

export function useRecorder() {
  const [status, setStatus] = useState('idle') // idle | starting | recording | done
  const [elapsed, setElapsed] = useState(0)
  const [clip, setClip] = useState(null) // { blob, url, durationMs }
  const [error, setError] = useState('')
  const [analyser, setAnalyser] = useState(null)
  const ref = useRef({ run: 0 })

  const release = useCallback(() => {
    const r = ref.current
    clearInterval(r.timer)
    r.stream?.getTracks().forEach((t) => t.stop())
    r.context?.close().catch(() => {})
    r.stream = r.context = r.timer = null
    setAnalyser(null)
  }, [])

  const stop = useCallback(() => {
    const { recorder } = ref.current
    if (recorder?.state === 'recording') recorder.stop()
  }, [])

  const reset = useCallback(() => {
    const r = ref.current
    r.run += 1 // ignore anything still arriving from the previous take
    if (r.recorder?.state === 'recording') r.recorder.stop()
    release()
    if (r.url) URL.revokeObjectURL(r.url)
    r.url = null
    setClip(null)
    setElapsed(0)
    setError('')
    setStatus('idle')
  }, [release])

  const start = useCallback(async () => {
    reset()
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError('This browser cannot record audio. Open the page in an up-to-date Chrome, Safari or Firefox.')
      return
    }
    const run = ref.current.run
    setStatus('starting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (run !== ref.current.run) return stream.getTracks().forEach((t) => t.stop())

      const context = new AudioContext()
      context.resume().catch(() => {}) // Safari may start it suspended
      const node = context.createAnalyser()
      node.fftSize = 1024
      context.createMediaStreamSource(stream).connect(node)

      const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t))
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      const chunks = []
      const startedAt = performance.now()
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data)
      recorder.onstop = () => {
        if (run !== ref.current.run) return
        const durationMs = Math.min(Math.round(performance.now() - startedAt), MAX_MS)
        const blob = new Blob(chunks, { type: recorder.mimeType })
        release()
        if (durationMs < MIN_MS) {
          setError('That was too short. Record for at least 2 seconds.')
          setStatus('idle')
          return
        }
        ref.current.url = URL.createObjectURL(blob)
        setClip({ blob, url: ref.current.url, durationMs })
        setStatus('done')
      }

      Object.assign(ref.current, { stream, context, recorder })
      recorder.start()
      setAnalyser(node)
      setStatus('recording')
      ref.current.timer = setInterval(() => {
        const ms = performance.now() - startedAt
        setElapsed(Math.min(ms, MAX_MS))
        if (ms >= MAX_MS) stop()
      }, 100)
    } catch (e) {
      release()
      setStatus('idle')
      setError(
        e.name === 'NotAllowedError'
          ? 'Microphone access is blocked. Allow it in your browser settings, then try again.'
          : 'No working microphone was found. Connect one and try again.',
      )
    }
  }, [release, reset, stop])

  useEffect(() => reset, [reset])

  return { status, elapsed, clip, error, analyser, start, stop, reset }
}
