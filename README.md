# DukaanSaathi

DukaanSaathi is a voice-first digital khata demo for kirana shops. Shopkeepers can review customers, transactions, and pending dues, and can record voice commands that are transcribed by Gnani Prisma.

## Technology stack

- React, TypeScript, and Vite
- Node.js and Express for the local development API
- Vercel Node.js Functions for the deployed API
- Gnani Prisma speech-to-text API

## Architecture

```text
Shopkeeper → React frontend (Vercel) → Vercel API Functions → Gnani Prisma API
```

In local development, Vite proxies `/api/*` to the Express server instead.

## Implemented and demo functionality

- The dashboard, customer ledger, dues, transaction views, and voice command interface are implemented.
- Microphone recordings are encoded as mono, 16 kHz, 16-bit PCM WAV and uploaded as multipart form data.
- The server-side transcription handler forwards recordings to Gnani Prisma. A valid `GNANI_API_KEY` is required for a real transcription.
- Customer and transaction data are demo data stored in browser local storage. Sign-in/OTP, payment collection, WhatsApp/SMS reminders, and some dashboard metrics are demonstrations; they do not call production account, payment, messaging, or persistence services.

## Local development

1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env` and set `GNANI_API_KEY` if you want to test real transcription. Keep the key out of frontend variables.
3. Install dependencies and start the frontend with its local Express API:

   ```sh
   npm install
   npm run dev
   ```

4. Open the Vite URL printed in the terminal (normally `http://localhost:5173`). Allow microphone access and select a language before recording.

The local API listens on `http://localhost:5001` by default. `PORT` overrides that value. Vite proxies `/api/*` to it. To run only the Express API, use `npm start`.

To run the Vercel Functions locally alongside the frontend, authenticate and link the Vercel CLI once (`npx vercel login`, then `npx vercel link`), then run `npx vercel dev`. Configure `GNANI_API_KEY` in Vercel's local environment (for example, in the ignored `.env.local` file) if testing an actual transcription. Vercel Functions and local Express use the same transcription implementation.

## Environment variables

| Variable | Used by | Purpose |
| --- | --- | --- |
| `GNANI_API_KEY` | Express / Vercel Function | Server-side Gnani authentication. Never use a `VITE_` prefix. |
| `GNANI_MODEL` | Express / Vercel Function | Optional model; defaults to `prisma-v2.5`. Supported values are `prisma-v2.5` and `prisma-v3.0`. |
| `PORT` | Express | Optional listening port; defaults to `5001`. |

The frontend and API are same-origin on Vercel, so no API base URL or Vercel domain is hardcoded in the frontend.

## Deploy to Vercel

1. Import the repository into Vercel and set the project root to the repository root.
2. Use the Vite framework preset, or configure:
   - Build command: `npm run build`
   - Output directory: `dist`
   - Install command: `npm install`
3. Add `GNANI_API_KEY` as a server-side environment variable in Vercel for the environments you intend to use (Production, and Preview/Development if needed). Do not create `VITE_GNANI_API_KEY`.
4. Redeploy after changing environment variables or pushing code.

The root `api/` directory contains Vercel Functions. No rewrite to `index.html` is needed for API routes. Vercel should deploy:

- `GET /api/health`
- `POST /api/voice/transcribe`

## Health check and API testing

After deployment, visit:

```text
https://<your-vercel-domain>/api/health
```

Expected JSON:

```json
{"status":"ok"}
```

To exercise the transcription endpoint, use the app's microphone flow over HTTPS. The endpoint accepts a multipart `audio` file in WAV format, plus `language_code` and optional `customer_names` fields. It returns `{ "transcript": "...", "model": "..." }` on success or a JSON `{ "error": "..." }` response on API failures. No live transcription is claimed unless a request succeeds with a valid Gnani key.

## Troubleshooting

- **API route returns 404:** confirm the Vercel project root is this repository, that `api/health.js` and `api/voice/transcribe.js` are included in the deployed commit, and redeploy. Do not add a rewrite that routes `/api/*` to the frontend.
- **`GNANI_API_KEY` missing:** configure it in the Vercel project environment variables, select the environment being tested, and redeploy.
- **Gnani authentication error (401/403):** verify the key in Vercel against the Gnani dashboard. Do not put it in frontend code or logs.
- **Upload rejected (413):** Vercel Functions accept request bodies up to 4.5 MB by default. The API limits the audio file to 4 MiB to leave room for multipart fields. The app's 25-second mono WAV recording is about 0.8 MB at 16 kHz / 16-bit, so this cap does not reduce its audio quality or duration.
- **Transcription timeout (504):** the upstream request has a 60-second timeout and the Vercel function allows 70 seconds. Check Gnani service availability and Vercel function logs for the request.
- **API unavailable locally:** use `npm run dev` for Express + Vite, or `npx vercel dev` to exercise the Vercel Functions locally. The frontend uses same-origin `/api/*` paths in both cases.

## Security notes

- `GNANI_API_KEY` is read only by server-side code and is sent only to Gnani in the `X-API-Key-ID` header.
- `.env` and `.env.local` are ignored by Git. Never commit real keys or expose them through a `VITE_` variable.
- If a key has been exposed in source control or a frontend build, revoke it in Gnani and replace it in Vercel.

Gnani API docs: [REST transcription](https://docs.gnani.ai/api/STT/speech-to-text) · [Prisma v2.5](https://docs.gnani.ai/api/STT/models/prisma-v2-5)
