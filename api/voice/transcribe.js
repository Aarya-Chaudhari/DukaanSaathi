import { transcribeAudio } from '../../server/transcription.mjs'

export const config = {
  maxDuration: 70,
}

const maxAudioBytes = 4 * 1024 * 1024

function jsonResponse(status, body) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  })
}

export default {
  async fetch(request) {
    if (request.method !== 'POST') {
      return jsonResponse(405, { error: 'Method not allowed.' })
    }

    const contentType = request.headers.get('content-type') || ''
    if (!contentType.toLowerCase().startsWith('multipart/form-data;')) {
      return jsonResponse(400, { error: 'Expected a multipart audio upload.' })
    }

    let form
    try {
      form = await request.formData()
    } catch {
      return jsonResponse(400, { error: 'Could not process the uploaded audio.' })
    }

    const audio = form.get('audio')
    if (!(audio instanceof File)) {
      return jsonResponse(400, { error: 'No audio recording was uploaded.' })
    }
    if (audio.size > maxAudioBytes) {
      return jsonResponse(413, { error: 'Recording is too large. Keep voice commands under 25 seconds.' })
    }

    const languageCode = form.get('language_code')
    const customerNames = form.get('customer_names')
    if (typeof languageCode !== 'string' || (customerNames !== null && typeof customerNames !== 'string')) {
      return jsonResponse(400, { error: 'Invalid transcription form fields.' })
    }

    try {
      const file = { buffer: Buffer.from(await audio.arrayBuffer()) }
      const result = await transcribeAudio(file, {
        language_code: languageCode,
        customer_names: customerNames ?? '[]',
      })
      return jsonResponse(result.status, result.body)
    } catch {
      return jsonResponse(500, { error: 'Could not process the transcription request.' })
    }
  },
}
