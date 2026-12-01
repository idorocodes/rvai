import { ROUTES } from './routes.js'
import { adminToken, speakerToken } from './storage.js'

const BASE = import.meta.env.VITE_API_URL ?? ''

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

async function request(path, { method = 'GET', json, form, auth, as = 'json' } = {}) {
  const headers = {}
  const token = auth === 'admin' ? adminToken.get() : auth === 'speaker' ? speakerToken.get() : null
  if (token) headers.Authorization = `Bearer ${token}`
  if (json) headers['Content-Type'] = 'application/json'

  let res
  try {
    res = await fetch(BASE + path, { method, headers, body: json ? JSON.stringify(json) : form })
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0)
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new ApiError(body?.error?.message ?? `Request failed (${res.status}).`, res.status)
  }
  if (res.status === 204) return null
  return as === 'blob' ? res.blob() : res.json()
}

const formData = (fields) => {
  const form = new FormData()
  Object.entries(fields).forEach(([k, v]) => {
    if (v === undefined || v === null) return
    if (v instanceof Blob) form.append(k, v, v.name ?? `clip.${extension(v.type)}`)
    else form.append(k, String(v))
  })
  return form
}

const extension = (type = '') => (type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm')

export const httpApi = {
  getPrompts: (language) => request(`${ROUTES.prompts}?language=${encodeURIComponent(language)}`),
  createSpeaker: (json) => request(ROUTES.speakers, { method: 'POST', json }),
  getMe: () => request(ROUTES.me, { auth: 'speaker' }),
  deleteMe: () => request(ROUTES.me, { method: 'DELETE', auth: 'speaker' }),
  deleteMyClip: (id) => request(ROUTES.myClip(id), { method: 'DELETE', auth: 'speaker' }),
  uploadClip: ({ audio, promptId, durationMs }) =>
    request(ROUTES.clips, { method: 'POST', auth: 'speaker', form: formData({ audio, promptId, durationMs, mimeType: audio.type }) }),
  checkVoice: (audio) => request(ROUTES.check, { method: 'POST', form: formData({ audio }) }),
  adminLogin: (password) => request(ROUTES.adminLogin, { method: 'POST', json: { password } }),
  adminStats: () => request(ROUTES.adminStats, { auth: 'admin' }),
  adminClips: ({ page, label }) =>
    request(`${ROUTES.adminClips}?${new URLSearchParams({ page, label })}`, { auth: 'admin' }),
  adminClipAudio: (id) => request(ROUTES.adminClipAudio(id), { auth: 'admin', as: 'blob' }),
  adminDeleteClip: (id) => request(ROUTES.adminClip(id), { method: 'DELETE', auth: 'admin' }),
  adminUploadAiClip: (fields) => request(ROUTES.adminAiClips, { method: 'POST', auth: 'admin', form: formData(fields) }),
  adminExport: () => request(ROUTES.adminExport, { auth: 'admin', as: 'blob' }),
}
