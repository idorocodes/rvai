import { useEffect, useRef } from 'react'

const BARS = 48

// Live microphone level, drawn as scrolling bars. Flat line when idle.
export default function Waveform({ analyser }) {
  const canvas = useRef(null)

  useEffect(() => {
    const el = canvas.current
    const ctx = el.getContext('2d')
    const levels = Array(BARS).fill(0)
    const samples = analyser ? new Uint8Array(analyser.fftSize) : null
    let frame
    let last = 0

    const draw = (time = 0) => {
      const ratio = window.devicePixelRatio || 1
      const w = el.clientWidth
      const h = el.clientHeight
      if (el.width !== w * ratio) { el.width = w * ratio; el.height = h * ratio }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)

      if (analyser && time - last > 60) {
        last = time
        analyser.getByteTimeDomainData(samples)
        const rms = Math.sqrt(samples.reduce((sum, v) => sum + ((v - 128) / 128) ** 2, 0) / samples.length)
        levels.push(Math.min(1, rms * 4))
        levels.shift()
      }
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = '#ffd9c4'
      const step = w / BARS
      levels.forEach((level, i) => {
        const bar = Math.max(4, level * h)
        ctx.beginPath()
        ctx.roundRect(i * step + step * 0.25, (h - bar) / 2, step * 0.5, bar, step)
        ctx.fill()
      })
      if (analyser) frame = requestAnimationFrame(draw)
    }

    draw()
    window.addEventListener('resize', draw)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', draw)
    }
  }, [analyser])

  return <canvas ref={canvas} aria-hidden="true" className="h-28 w-full" />
}
