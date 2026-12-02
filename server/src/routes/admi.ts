import crypto from 'node:crypto'
import { pipeline } from 'node:stream/promises'
import { Router } from 'express'
import type { Request, Response } from 'express'
import { rateLimit } from 'express-rate-limit'
import { db } from '../db.js'
import { fail } from '../lib/http.js'
import { promptIds } from './prompt.js'
import { detectAudio, receiveAudio } from '../lib/upload.js'
import { requireAdmin, signAdminToken } from '../middleware.js'
import { sha256 } from '../middleware.js'
import { getAudio, removeAudio, saveAudio } from '../lib/storage.js'
import { toClip } from './getSpeakers.js'
import type { ClipRow } from './getSpeakers.js'

export const admin = Router()

const PAGE_SIZE = 20
const LABELS = ['all', 'real', 'ai']
const CLIP_COLUMNS = 'id, speaker_id, prompt_id, duration_ms, label, generator, created_at'


const loginLimit = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { message: 'Too many attempts. Wait 15 minutes and try again.' } },
})

admin.post('/login', loginLimit, (req: Request, res: Response) => {
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  const given = crypto.createHash('sha256').update(password).digest()
  const expected = crypto.createHash('sha256').update(process.env.ADMIN_PASSWORD ?? '').digest()
  if (!password || !crypto.timingSafeEqual(given, expected)) return fail(res, 401, 'Wrong password.')
  res.json({ token: signAdminToken() })
})

admin.use(requireAdmin)


admin.get('/stats', async (_req: Request, res: Response) => {
  try {
    const { rows } = await db.query<{ speakers: number; clips: number; real: number; ai: number }>(
      `select (select count(*)::int from speakers) as speakers,
              count(*)::int as clips,
              (count(*) filter (where label = 'real'))::int as "real",
              (count(*) filter (where label = 'ai'))::int as "ai"
         from clips`,
    )
    res.json(rows[0])
  } catch (err) {
    console.error('admin stats failed', err)
    fail(res, 500, 'Could not load the counts. Try again.')
  }
})


admin.get('/clips', async (req: Request, res: Response) => {
  const label = String(req.query.label ?? 'all')
  if (!LABELS.includes(label)) return fail(res, 400, 'Label must be all, real or ai.')
  const page = Math.min(100_000, Math.max(1, Math.floor(Number(req.query.page)) || 1))
  try {
    const [list, count] = await Promise.all([
      db.query<ClipRow>(
        `select ${CLIP_COLUMNS} from clips
          where ($1::text = 'all' or label = $1::text)
          order by created_at desc limit $2 offset $3`,
        [label, PAGE_SIZE, (page - 1) * PAGE_SIZE],
      ),
      db.query<{ total: number }>(
        `select count(*)::int as total from clips where ($1::text = 'all' or label = $1::text)`,
        [label],
      ),
    ])
    res.json({ clips: list.rows.map(toClip), total: count.rows[0].total, page, pageSize: PAGE_SIZE })
  } catch (err) {
    console.error('admin list failed', err)
    fail(res, 500, 'Could not load clips. Try again.')
  }
})


admin.get('/clips/:id/audio', async (req: Request<{ id: string }>, res: Response) => {
  try {
    const { rows } = await db.query<{ file_key: string; mime_type: string }>(
      'select file_key, mime_type from clips where id = $1',
      [req.params.id],
    )
    if (rows.length === 0) return fail(res, 404, 'We could not find that clip.')
    const file = await getAudio(rows[0].file_key)
    if (!file) return fail(res, 404, 'The audio file is missing from storage.')

    res.setHeader('Content-Type', rows[0].mime_type)
    if (file.length) res.setHeader('Content-Length', String(file.length))
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    await pipeline(file.body, res)
  } catch (err) {
    console.error('admin audio failed', err)
    if (res.headersSent) res.destroy()
    else fail(res, 500, 'Could not load that audio. Try again.')
  }
})


admin.delete('/clips/:id', async (req: Request<{ id: string }>, res: Response) => {
  try {
    const { rows } = await db.query<{ file_key: string }>(
      'delete from clips where id = $1 returning file_key',
      [req.params.id],
    )
    if (rows.length === 0) return fail(res, 404, 'We could not find that clip.')
    await removeAudio(rows[0].file_key)
    res.status(204).end()
  } catch (err) {
    console.error('admin delete failed', err)
    fail(res, 500, 'Could not delete that clip. Try again.')
  }
})


admin.post('/clips/ai', receiveAudio, async (req: Request, res: Response) => {
  const file = req.file
  if (!file) return fail(res, 400, 'Attach an audio file.')

  const speakerId = String(req.body?.speakerId ?? '').trim()
  const generator = String(req.body?.generator ?? '').trim()
  const promptId = String(req.body?.promptId ?? '').trim()
  if (!speakerId) return fail(res, 400, 'Enter a speaker ID.')
  if (!generator || generator.length > 60) return fail(res, 400, 'Enter the generator name (up to 60 characters).')
  if (promptId && !promptIds.has(promptId)) return fail(res, 400, 'Unknown sentence ID.')

  const kind = await detectAudio(file.buffer)
  if (!kind) return fail(res, 415, 'That file is not a supported audio recording.')

  try {
    const found = await db.query<{ consent_cloning: boolean }>(
      'select consent_cloning from speakers where id = $1',
      [speakerId],
    )
    if (found.rows.length === 0) return fail(res, 404, 'No speaker with that ID.')
    if (!found.rows[0].consent_cloning) return fail(res, 403, 'This speaker did not agree to voice cloning.')

    const id = 'clp_' + crypto.randomBytes(6).toString('hex')
    const key = `${speakerId}/${id}.${kind.ext}`
    await saveAudio(key, file.buffer, kind.mime)
    try {
      const { rows } = await db.query<ClipRow>(
        `insert into clips (id, speaker_id, prompt_id, label, generator, duration_ms, mime_type, file_key)
         values ($1,$2,$3,'ai',$4,null,$5,$6)
         returning ${CLIP_COLUMNS}`,
        [id, speakerId, promptId || null, generator, kind.mime, key],
      )
      res.status(201).json({ clip: toClip(rows[0]) })
    } catch (err) {
      await removeAudio(key)
      throw err
    }
  } catch (err) {
    console.error('admin ai upload failed', err)
    fail(res, 500, 'Could not save that clip. Try again.')
  }
})


const heldOutGenerator = process.env.HELDOUT_GENERATOR


function splitFor(speakerId: string, generator: string | null): string {
  if (heldOutGenerator && generator === heldOutGenerator) return 'test_unseen_generator'
  const n = parseInt(sha256(speakerId).slice(0, 8), 16) % 100
  return n < 70 ? 'train' : n < 85 ? 'val' : 'test'
}

// Quotes every cell and defuses spreadsheet formulas.
function cell(value: string | null): string {
  let s = value ?? ''
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  return `"${s.replaceAll('"', '""')}"`
}

admin.get('/export.csv', async (_req: Request, res: Response) => {
  try {
    const { rows } = await db.query<{ file_key: string; label: string; speaker_id: string; generator: string | null }>(
      'select file_key, label, speaker_id, generator from clips order by created_at',
    )
    const lines = rows.map((r) =>
      [r.file_key, r.label, r.speaker_id, r.generator, splitFor(r.speaker_id, r.generator)].map(cell).join(','),
    )
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', 'attachment; filename="clips.csv"')
    res.send(['file,label,speaker,generator,split', ...lines].join('\n'))
  } catch (err) {
    console.error('admin export failed', err)
    fail(res, 500, 'Could not build the CSV. Try again.')
  }
})