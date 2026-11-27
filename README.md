# DukaanSaathi

Voice-first digital khata demo for kirana shops. Frontend and local API proxy are both started by `npm run dev`.

## Run locally

1. Get an API key from the [Gnani API dashboard](https://app.gnani.ai/voice).
2. Copy `.env.example` to `.env` in the project root.
3. Set `GNANI_API_KEY=your_key` in `.env`. Do not add a `VITE_` prefix or commit this file.
4. Run `npm install` and `npm run dev`.
5. Open the Vite URL (normally `http://localhost:5173`) in a browser and allow microphone access.
6. Tap the microphone to start recording; tap it again to send the recording to Prisma and process the transcript. Voice clips are limited to 25 seconds.

The local Express proxy keeps the Gnani key server-side and calls Gnani's Prisma REST transcription API. The browser records mono WAV and sends it to the local proxy; the proxy forwards it to Gnani using `X-API-Key-ID`. Select English, Hindi, or Marathi in the app before recording to set the transcription language.

The API key is read from `.env` by [server/index.mjs](./server/index.mjs). It is never sent to the browser. If `GNANI_API_KEY` is missing, the app displays a configuration error rather than simulating recognition. Demo commands remain available without a key.

For Vite's single-process lock, stop any old dev server with `Ctrl+C` in its terminal before running `npm run dev` again.

Gnani API docs: [REST transcription](https://docs.gnani.ai/api/STT/speech-to-text) · [Prisma v2.5](https://docs.gnani.ai/api/STT/models/prisma-v2-5)
