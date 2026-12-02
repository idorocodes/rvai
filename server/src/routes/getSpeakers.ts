import { Router } from 'express'
import type { Request, Response } from 'express'
import { db } from '../db.js'
import type { SpeakerRow } from '../middleware.js'
import { removeAudio } from '../lib/storage.js'
import { fail } from '../lib/http.js'

export interface ClipRow {
  id: string
  speaker_id: string
  prompt_id: string | null
  duration_ms: number | null
  label: 'real' | 'ai'
  generator: string | null
  created_at: Date
}

export const toSpeaker = (r: SpeakerRow) => ({
  id: r.id,
  languages: r.languages,
  consent: {
    adult: r.consent_adult,
    recording: r.consent_recording,
    research: r.consent_research,
    cloning: r.consent_cloning,
  },
  createdAt: r.created_at.toISOString(),
})

export const toClip = (r: ClipRow) => ({
  id: r.id,
  speakerId: r.speaker_id,
  promptId: r.prompt_id,
  durationMs: r.duration_ms,
  label: r.label,
  generator: r.generator,
  createdAt: r.created_at.toISOString(),
})



export const  meFUnc =( async (_req: Request, res: Response) => {
  const speaker: SpeakerRow = res.locals.speaker
  try {
    const { rows } = await db.query<ClipRow>(
      `select id, speaker_id, prompt_id, duration_ms, label, generator, created_at
         from clips where speaker_id = $1 order by created_at desc`,
      [speaker.id],
    )
    res.json({ speaker: toSpeaker(speaker), clips: rows.map(toClip) })
  } catch (err) {
    console.error('get me failed', err)
    res.status(500).json({ error: { message: 'Could not load your recordings. Try again.' } })
  }
})



export const delClip =  async (_req: Request, res: Response) => {
  const speaker: SpeakerRow = res.locals.speaker
  try {
    const { rows } = await db.query<{ file_key: string }>('select file_key from clips where speaker_id = $1', [speaker.id])
    await Promise.all(rows.map((r) => removeAudio(r.file_key)))        // files first
    await db.query('delete from speakers where id = $1', [speaker.id]) // cascades to clips
    res.status(204).end()
  } catch (err) {
    console.error('delete me failed', err)
    fail(res, 500, 'Could not delete everything. Try again.')
  }
}


export const delCLip = async (req: Request<{ id: string }>, res: Response) => {
  const speaker: SpeakerRow = res.locals.speaker
  try {
    const { rows } = await db.query<{ file_key: string }>(
      'delete from clips where id = $1 and speaker_id = $2 returning file_key',
      [req.params.id, speaker.id], // the speaker_id check stops people deleting each other's clips
    )
    if (rows.length === 0) return fail(res, 404, 'We could not find that recording.')
    await removeAudio(rows[0].file_key)
    res.status(204).end()
  } catch (err) {
    console.error('delete clip failed', err)
    fail(res, 500, 'Could not delete that recording. Try again.')
  }
}


