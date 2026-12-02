import crypto from 'node:crypto'
import { Router } from 'express'
import type { Request, Response } from 'express'
import { db } from '../db.js'
import { fail } from '../lib/http.js'
import { promptIds } from './prompt.js'
import { detectAudio, receiveAudio } from '../lib/upload.js'
import { requireSpeaker } from '../middleware.js'
import type { SpeakerRow } from '../middleware.js'
import { removeAudio, saveAudio } from '../lib/storage.js'
import { toClip } from './getSpeakers.js'

export const newClip =  async (req: Request, res: Response) => {
  const speaker: SpeakerRow = res.locals.speaker
  const file = req.file
  if (!file) return fail(res, 400, 'Attach an audio recording.')

  const promptId = String(req.body?.promptId ?? '')
  const durationMs = Number(req.body?.durationMs)
  if (!promptIds.has(promptId)) return fail(res, 400, 'Unknown sentence.')
  if (!Number.isInteger(durationMs) || durationMs < 2000 || durationMs > 20500)
    return fail(res, 400, 'Recordings must be between 2 and 20 seconds.')

  const kind = await detectAudio(file.buffer) // the client's mimeType field is ignored on purpose
  if (!kind) return fail(res, 415, 'That file is not a supported audio recording.')

  const id = 'clp_' + crypto.randomBytes(6).toString('hex')
  const key = `${speaker.id}/${id}.${kind.ext}` // we choose the name, never the user

  try {
    await saveAudio(key, file.buffer,kind.mime)
    try {
      const { rows } = await db.query(
        `insert into clips (id, speaker_id, prompt_id, label, duration_ms, mime_type, file_key)
         values ($1,$2,$3,'real',$4,$5,$6)
         returning id, speaker_id, prompt_id, duration_ms, label, generator, created_at`,
        [id, speaker.id, promptId, durationMs, kind.mime, key],
      )
      res.status(201).json({ clip: toClip(rows[0]) })
    } catch (err) {
      await removeAudio(key) 
      throw err
    }
  } catch (err) {
    console.error('upload clip failed', err)
    fail(res, 500, 'Could not save your recording. Try again.')
  }
}