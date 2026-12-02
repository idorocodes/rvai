 import crypto from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'
import { db } from './db.js'


export interface SpeakerRow {
  id: string
  languages: string[]
  consent_adult: boolean
  consent_recording: boolean
  consent_research: boolean
  consent_cloning: boolean
  created_at: Date
}

export const sha256 = (s: string): string =>
  crypto.createHash('sha256').update(s).digest('hex')

const CACHE_TTL = 30_000 // 30 seconds

const speakerCache = new Map<
  string,
  {
    speaker: SpeakerRow
    expiresAt: number
  }
>()

export async function requireSpeaker(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const header = req.header('authorization') ?? ''
  const token = header.startsWith('Bearer ')
    ? header.slice(7).trim()
    : ''

  if (!token) {
    return res
      .status(401)
      .json({ error: { message: 'Missing contributor code.' } })
  }

  const tokenHash = sha256(token)

  // Check cache before querying the database
  const cached = speakerCache.get(tokenHash)

  if (cached && cached.expiresAt > Date.now()) {
    res.locals.speaker = cached.speaker
    return next()
  }

  // Remove expired cache entry
  speakerCache.delete(tokenHash)

  try {
    const { rows } = await db.query<SpeakerRow>(
      `select
        id,
        languages,
        consent_adult,
        consent_recording,
        consent_research,
        consent_cloning,
        created_at
      from speakers
      where token_hash = $1`,
      [tokenHash],
    )

    if (rows.length === 0) {
      return res.status(401).json({
        error: { message: 'We could not find that contributor code.' },
      })
    }

    const speaker = rows[0]

    // Cache the speaker record
    speakerCache.set(tokenHash, {
      speaker,
      expiresAt: Date.now() + CACHE_TTL,
    })

    res.locals.speaker = speaker
    return next()
  } catch (err) {
    console.error('auth lookup failed:', err)

    return res.status(503).json({
      error: { message: 'Database temporarily unavailable. Try again.' },
    })
  }
}



const TTL_MS = 8 * 60 * 60 * 1000
const sign = (payload: string): string =>
  crypto.createHmac('sha256', process.env.ADMIN_TOKEN_SECRET ?? '').update(payload).digest('base64url')

export function signAdminToken(): string {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + TTL_MS })).toString('base64url')
  return `${payload}.${sign(payload)}`
}

function verify(token: string): boolean {
  const [payload, sig] = token.split('.')
  if (!payload || !sig) return false
  const given = Buffer.from(sig)
  const expected = Buffer.from(sign(payload))
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return false
  try {
    const { exp } = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { exp?: unknown }
    return typeof exp === 'number' && exp > Date.now()
  } catch {
    return false
  }
}



export function fail(res: Response, status: number, message: string): void {
  res.status(status).json({ error: { message } })
}
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const header = req.header('authorization') ?? ''
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  if (!token || !verify(token)) return fail(res, 401, 'Sign in again.')
  next()
}