import multer from 'multer'
import { fileTypeFromBuffer } from 'file-type'
import type { NextFunction, Request, Response } from 'express'
import { fail } from './http.js'

export const MAX_BYTES = 10 * 1024 * 1024
const ALLOWED = new Set(['webm', 'ogg', 'opus', 'm4a', 'mp4', 'wav', 'mp3'])

const parser = multer({
  storage: multer.memoryStorage(), 
  limits: { fileSize: MAX_BYTES, files: 1, fields: 10 },
}).single('audio')

export function receiveAudio(req: Request, res: Response, next: NextFunction): void {
  parser(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      return err.code === 'LIMIT_FILE_SIZE'
        ? fail(res, 413, 'That file is over 10 MB.')
        : fail(res, 400, 'Upload failed.')
    }
    if (err) return next(err)
    next()
  })
}

// Checks the real file contents, not the name or the type the browser claims.
export async function detectAudio(buf: Buffer): Promise<{ ext: string; mime: string } | null> {
  const t = await fileTypeFromBuffer(buf)
  return t && ALLOWED.has(t.ext) ? { ext: t.ext, mime: t.mime } : null
}