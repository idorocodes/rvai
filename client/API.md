# API routes

The frontend calls these. Paths live in `src/lib/routes.js`, calls in `src/lib/http.js`.

## Conventions
- JSON unless marked multipart. Dates are ISO 8601.
- Errors: any non-2xx status with `{ "error": { "message": "Shown to the user" } }`.
- Auth: `Authorization: Bearer <token>`. **speaker** = contributor code, **admin** = login token.
- `204` means success with no body.

## Shapes
```
Speaker { id, languages: string[], consent: { adult, recording, research, cloning }, createdAt }
Clip    { id, speakerId, promptId|null, durationMs|null, label: "real"|"ai", generator|null, createdAt }
Prompt  { id, language: "english"|"pidgin"|"yoruba", text }
```

## Routes

| Method | Path | Auth | Request | Success |
|---|---|---|---|---|
| GET | `/api/health` | none | | `200 { ok: true }` (not called by the UI) |
| GET | `/api/prompts?language=` | none | | `200 { prompts: Prompt[] }` |
| POST | `/api/speakers` | none | `{ consentVersion, consent, languages }` | `201 { speakerId, token }` |
| GET | `/api/me` | speaker | | `200 { speaker, clips: Clip[] }` |
| DELETE | `/api/me` | speaker | | `204` |
| DELETE | `/api/me/clips/:id` | speaker | | `204` |
| POST | `/api/clips` | speaker | multipart `audio, promptId, durationMs, mimeType` | `201 { clip }` |
| POST | `/api/check` | none | multipart `audio` | `200 { verdict, score }` |
| POST | `/api/admin/login` | none | `{ password }` | `200 { token }` |
| GET | `/api/admin/stats` | admin | | `200 { speakers, clips, real, ai }` |
| GET | `/api/admin/clips?page=1&label=all` | admin | label: `all, real, ai` | `200 { clips, total, page, pageSize }` |
| GET | `/api/admin/clips/:id/audio` | admin | | `200` audio bytes with correct `Content-Type` |
| DELETE | `/api/admin/clips/:id` | admin | | `204` |
| POST | `/api/admin/clips/ai` | admin | multipart `audio, speakerId, generator, promptId?` | `201 { clip }` |
| GET | `/api/admin/export.csv` | admin | | CSV: `file,label,speaker,generator,split` |

`verdict` is `likely_human`, `likely_ai` or `unsure`. `score` is 0 to 1 (higher = more likely AI) or `null`.
Until your model is ready, return `{ "verdict": "unsure", "score": null }`.

## Status codes the UI relies on
- `401` bad or expired token. Admin is signed out; the record page offers sign-up again.
- `403` AI clip for a speaker without cloning consent.
- `404` unknown ID.

## Your server must
1. Reject sign-up unless `adult`, `recording` and `research` are all `true`. Store `consentVersion` and the time.
2. Generate long random contributor codes (32+ random bytes) and store only their hashes.
3. Let a speaker delete only their own clips. Deleting removes the audio file, the database row and any AI copies. `DELETE /api/me` removes the speaker too.
4. Check cloning consent on `/api/admin/clips/ai`.
5. Validate real file type and size (10 MB max) and recording length. Generate filenames yourself.
6. Keep audio in private storage, never a public folder.
7. Delete `/api/check` uploads after scoring, including when scoring fails.
8. Rate limit sign-up, login, uploads and checks. Expire admin tokens.
9. Escape CSV cells (including formula characters in `generator`).
10. Allow your frontend origin with CORS if it is on a different domain. Use HTTPS.
