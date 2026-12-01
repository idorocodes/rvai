import { ApiError } from './http.js'
import { SAMPLE_PROMPTS } from './prompts.js'
import { speakerToken } from './storage.js'

// In-memory stand-in for the server. Nothing leaves the browser; a refresh clears it.
const db = { speakers: new Map(), clips: [] }
const wait = (value) => new Promise((resolve) => setTimeout(() => resolve(value), 350))
const id = (prefix) => `${prefix}_${Math.random().toString(36).slice(2, 8)}`

async function current() {
  const speaker = db.speakers.get(speakerToken.get())
  if (!speaker) throw new ApiError('We could not find that contributor code.', 401)
  return speaker
}

const publicClip = ({ blob, ...clip }) => clip
const remove = (test) => { db.clips = db.clips.filter((c) => !test(c)) }

export const mockApi = {
  getPrompts: (language) =>
    wait({ prompts: (SAMPLE_PROMPTS[language] ?? []).map((text, i) => ({ id: `${language}-${i + 1}`, language, text })) }),
  async createSpeaker(body) {
    const speaker = { id: id('spk'), languages: body.languages, consent: body.consent, createdAt: new Date().toISOString() }
    const token = id('code')
    db.speakers.set(token, speaker)
    return wait({ speakerId: speaker.id, token })
  },
  async getMe() {
    const speaker = await current()
    return wait({ speaker, clips: db.clips.filter((c) => c.speakerId === speaker.id).map(publicClip) })
  },
  async deleteMe() {
    const speaker = await current()
    remove((c) => c.speakerId === speaker.id)
    for (const [token, s] of db.speakers) if (s === speaker) db.speakers.delete(token)
    return wait(null)
  },
  async deleteMyClip(clipId) {
    const speaker = await current()
    remove((c) => c.id === clipId && c.speakerId === speaker.id)
    return wait(null)
  },
  async uploadClip({ audio, promptId, durationMs }) {
    const speaker = await current()
    const clip = { id: id('clp'), speakerId: speaker.id, promptId, durationMs, label: 'real', generator: null, createdAt: new Date().toISOString(), blob: audio }
    db.clips.unshift(clip)
    return wait({ clip: publicClip(clip) })
  },
  checkVoice: () => wait({ verdict: 'unsure', score: null }),
  adminLogin: (password) =>
    password ? wait({ token: 'mock-admin' }) : Promise.reject(new ApiError('Enter a password.', 400)),
  adminStats: () =>
    wait({
      speakers: db.speakers.size,
      clips: db.clips.length,
      real: db.clips.filter((c) => c.label === 'real').length,
      ai: db.clips.filter((c) => c.label === 'ai').length,
    }),
  adminClips({ page, label }) {
    const all = db.clips.filter((c) => label === 'all' || c.label === label)
    return wait({ clips: all.slice((page - 1) * 20, page * 20).map(publicClip), total: all.length, page, pageSize: 20 })
  },
  adminClipAudio: (clipId) => wait(db.clips.find((c) => c.id === clipId)?.blob),
  adminDeleteClip(clipId) {
    remove((c) => c.id === clipId)
    return wait(null)
  },
  async adminUploadAiClip({ audio, speakerId, generator, promptId }) {
    const speaker = [...db.speakers.values()].find((s) => s.id === speakerId)
    if (!speaker) throw new ApiError('No speaker with that ID.', 404)
    if (!speaker.consent.cloning) throw new ApiError('This speaker did not agree to voice cloning.', 403)
    const clip = { id: id('clp'), speakerId, promptId, durationMs: null, label: 'ai', generator, createdAt: new Date().toISOString(), blob: audio }
    db.clips.unshift(clip)
    return wait({ clip: publicClip(clip) })
  },
  adminExport() {
    const rows = db.clips.map((c) => [c.id, c.label, c.speakerId, c.generator ?? '', ''].join(','))
    return wait(new Blob([['file,label,speaker,generator,split', ...rows].join('\n')], { type: 'text/csv' }))
  },
}
