
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import type { Readable } from 'node:stream'


export async function getAudio(key: string): Promise<{ body: Readable; length?: number } | null> {
  try {
    const out = await s3.send(new GetObjectCommand({ Bucket, Key: key }))
    if (!out.Body) return null
    return { body: out.Body as Readable, length: out.ContentLength }
  } catch (err) {
    if ((err as { name?: string }).name === 'NoSuchKey') return null
    throw err
  }
}
const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID ?? '',
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? '',
  },
})
const Bucket = process.env.R2_BUCKET ?? ''

export async function saveAudio(key: string, data: Buffer, contentType: string): Promise<void> {
  await s3.send(new PutObjectCommand({ Bucket, Key: key, Body: data, ContentType: contentType }))
}

export async function removeAudio(key: string): Promise<void> {
  await s3.send(new DeleteObjectCommand({ Bucket, Key: key })) // a missing key is not an error
}
