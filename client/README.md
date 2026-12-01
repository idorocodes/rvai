# Real Voice

Frontend for collecting consented voice clips, to test whether AI voice detectors work on Nigerian speech.
React, Tailwind CSS and Lucide icons, built with Vite. The server is not included.

## Run it

Needs Node.js 20.19+ or 22.12+.

```bash
npm install
cp .env.example .env
npm run dev
```

Open the address Vite prints (usually http://localhost:5173).

## Demo mode
With `VITE_USE_MOCK=true` the app works with no server. Data stays in memory and disappears on refresh,
the check page always answers "Not sure", and any non-empty admin password works.

## Connect your server
1. Build the routes in [API.md](API.md).
2. In `.env`, set `VITE_USE_MOCK=false`.
3. Run your server on port 4000 (Vite proxies `/api` to it), or set `VITE_API_URL`.
4. Restart `npm run dev`.

| Variable | Purpose |
|---|---|
| `VITE_USE_MOCK` | `true` for demo mode |
| `VITE_API_URL` | Server origin without a trailing slash; empty uses the same origin |
| `VITE_CONTACT_EMAIL` | Shown on the privacy page |

`VITE_` values are visible to anyone using the site. Never put secrets in them.

## Pages

| Address | What it does |
|---|---|
| `#/` | Introduction |
| `#/consent` | Permissions and language choice |
| `#/record` | Read a sentence, record (2 to 20 s), replay, send |
| `#/check` | Record or upload a clip and get an estimate |
| `#/my-data` | Contributor code, delete one clip or everything |
| `#/privacy` | Privacy notes |
| `#/admin` | Counts, playback, delete, add AI clips, download CSV |

## Look
Background: `public/background.jpg` (make sure you have the right to use it). Fonts: Sora and Manrope, bundled through Fontsource.
Colours are in `src/index.css`.

## Structure

```
src/
  App.jsx            page table
  components/        Layout, RecorderPanel, Waveform, shared UI
  hooks/             useRecorder, useAsync
  lib/               routes, http client, mock, router, storage, prompts
  pages/             one file per page
```

## Deploy
`npm run build` writes `dist/`. Upload it to any static host. Routing uses `#`, so no rewrite rules are needed.
The microphone only works over HTTPS (or on localhost). Set the `VITE_` variables before building.

## Before collecting real voices
- Set `VITE_USE_MOCK=false` and confirm an upload reaches your server.
- Edit the wording in `pages/Privacy.jsx` and `pages/Consent.jsx` to match what you actually do, and set a contact email.
  Change `CONSENT_VERSION` whenever consent wording changes.
- Check it against the Nigeria Data Protection Act 2023.
- Have native speakers check the Yoruba and Pidgin sentences, then serve them from `/api/prompts`.
- Browsers record compressed audio (WebM, MP4 or Ogg). Apply matching compression to AI clips so a model
  cannot learn the format instead of the voice.
