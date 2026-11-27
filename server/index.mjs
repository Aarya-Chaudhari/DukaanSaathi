import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import express from 'express'
import multer from 'multer'

const app = express()
const port = Number(process.env.API_PORT || 3001)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024, files: 1 },
})
const supportedLanguages = new Set([
  'en-IN', 'hi-IN', 'mr-IN', 'bn-IN', 'gu-IN',
  'pa-IN', 'kn-IN', 'ml-IN', 'ta-IN', 'te-IN',
])

app.get('/api/health', (_request, response) => {
  response.json({ ok: true, gnaniConfigured: Boolean(process.env.GNANI_API_KEY) })
})

app.post('/api/voice/transcribe', upload.single('audio'), async (request, response) => {
  const apiKey = process.env.GNANI_API_KEY
  if (!apiKey) {
    response.status(503).json({ error: 'Gnani is not configured. Add GNANI_API_KEY to the project root .env file.' })
    return
  }

  if (!request.file) {
    response.status(400).json({ error: 'No audio recording was uploaded.' })
    return
  }

  const languageCode = request.body.language_code
  if (!supportedLanguages.has(languageCode)) {
    response.status(400).json({ error: 'Unsupported language selected for transcription.' })
    return
  }

  const model = process.env.GNANI_MODEL || 'prisma-v2.5'
  if (!['prisma-v2.5', 'prisma-v3.0'].includes(model)) {
    response.status(500).json({ error: 'GNANI_MODEL must be prisma-v2.5 or prisma-v3.0.' })
    return
  }

  const payload = new FormData()
  payload.append('audio_file', new Blob([request.file.buffer], { type: 'audio/wav' }), 'voice.wav')
  payload.append('language_code', languageCode)
  payload.append('format', 'transcribe')
  payload.append('model', model)
  if (model === 'prisma-v2.5') {
    try {
      const names = JSON.parse(request.body.customer_names || '[]')
      if (Array.isArray(names)) {
        const terms = [...new Set(names.flatMap(name =>
          typeof name === 'string' ? name.split(/\s+/).filter(term => /^[a-z]+$/i.test(term)) : [],
        ))].slice(0, 100)
        if (terms.length) {
          payload.append('bias_list', JSON.stringify(terms))
          payload.append('bias_score', '1.5')
        }
      }
    } catch {
      response.status(400).json({ error: 'Invalid customer name hints.' })
      return
    }
  }

  try {
    const upstream = await fetch('https://api.vachana.ai/stt/v3', {
      method: 'POST',
      headers: {
        'X-API-Key-ID': apiKey,
        'X-API-Request-ID': randomUUID(),
      },
      body: payload,
      signal: AbortSignal.timeout(60000),
    })
    const result = await upstream.json()
    if (!upstream.ok || result.success !== true) {
      const message = result.error?.message || result.detail?.[0]?.msg || `Gnani returned HTTP ${upstream.status}.`
      response.status(upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502).json({ error: message })
      return
    }

    response.json({ transcript: result.transcript, model: result.model })
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError'
    response.status(timedOut ? 504 : 502).json({
      error: timedOut ? 'Gnani transcription timed out. Please try again.' : 'Could not reach Gnani transcription service.',
    })
  }
})

app.use((error, _request, response, _next) => {
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    response.status(413).json({ error: 'Recording is too large. Keep voice commands under 25 seconds.' })
    return
  }
  response.status(400).json({ error: 'Could not process the uploaded audio.' })
})

app.listen(port, '127.0.0.1', () => {
  console.log(`DukaanSaathi API proxy listening on http://127.0.0.1:${port}`)
})
