import 'dotenv/config'
import express from 'express'
import multer from 'multer'
import { transcribeAudio } from './transcription.mjs'

const app = express()
const port = Number(process.env.PORT || 5001)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024, files: 1 },
})

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' })
})

app.post('/api/voice/transcribe', upload.single('audio'), async (request, response) => {
  const result = await transcribeAudio(request.file, request.body)
  response.status(result.status).json(result.body)
})

app.use((error, _request, response, _next) => {
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    response.status(413).json({ error: 'Recording is too large. Keep voice commands under 25 seconds.' })
    return
  }
  response.status(400).json({ error: 'Could not process the uploaded audio.' })
})

app.listen(port, '0.0.0.0', () => {
  console.log(`DukaanSaathi API listening on http://0.0.0.0:${port}`)
})
