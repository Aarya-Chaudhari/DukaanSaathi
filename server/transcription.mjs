import { randomUUID } from 'node:crypto'

const supportedLanguages = new Set([
  'en-IN', 'hi-IN', 'mr-IN', 'bn-IN', 'gu-IN',
  'pa-IN', 'kn-IN', 'ml-IN', 'ta-IN', 'te-IN',
])

export async function transcribeAudio(file, body = {}) {
  const apiKey = process.env.GNANI_API_KEY
  if (!apiKey) {
    return {
      status: 503,
      body: { error: 'Gnani is not configured. Set GNANI_API_KEY in the server environment.' },
    }
  }

  if (!file) {
    return { status: 400, body: { error: 'No audio recording was uploaded.' } }
  }

  const languageCode = body.language_code
  if (!supportedLanguages.has(languageCode)) {
    return { status: 400, body: { error: 'Unsupported language selected for transcription.' } }
  }

  const model = process.env.GNANI_MODEL || 'prisma-v2.5'
  if (!['prisma-v2.5', 'prisma-v3.0'].includes(model)) {
    return { status: 500, body: { error: 'GNANI_MODEL must be prisma-v2.5 or prisma-v3.0.' } }
  }

  const payload = new FormData()
  payload.append('audio_file', new Blob([file.buffer], { type: 'audio/wav' }), 'voice.wav')
  payload.append('language_code', languageCode)
  payload.append('format', 'transcribe')
  payload.append('model', model)

  if (model === 'prisma-v2.5') {
    let names
    try {
      names = JSON.parse(body.customer_names || '[]')
    } catch {
      return { status: 400, body: { error: 'Invalid customer name hints.' } }
    }

    if (Array.isArray(names)) {
      const terms = [...new Set(names.flatMap(name =>
        typeof name === 'string' ? name.split(/\s+/).filter(term => /^[a-z]+$/i.test(term)) : [],
      ))].slice(0, 100)
      if (terms.length) {
        payload.append('bias_list', JSON.stringify(terms))
        payload.append('bias_score', '1.5')
      }
    }
  }

  let upstream
  try {
    upstream = await fetch('https://api.vachana.ai/stt/v3', {
      method: 'POST',
      headers: {
        'X-API-Key-ID': apiKey,
        'X-API-Request-ID': randomUUID(),
      },
      body: payload,
      signal: AbortSignal.timeout(60000),
    })
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError'
    return {
      status: timedOut ? 504 : 502,
      body: {
        error: timedOut
          ? 'Gnani transcription timed out. Please try again.'
          : 'Could not reach Gnani transcription service.',
      },
    }
  }

  let result
  try {
    result = await upstream.json()
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError'
    return {
      status: timedOut ? 504 : 502,
      body: {
        error: timedOut
          ? 'Gnani transcription timed out. Please try again.'
          : `Gnani returned an invalid response (HTTP ${upstream.status}).`,
      },
    }
  }

  if (!upstream.ok || result?.success !== true) {
    if (upstream.status === 401 || upstream.status === 403) {
      return {
        status: upstream.status,
        body: { error: 'Gnani authentication failed. Verify GNANI_API_KEY in the server environment.' },
      }
    }

    const message = result?.error?.message
      || result?.detail?.[0]?.msg
      || `Gnani returned HTTP ${upstream.status}.`
    return {
      status: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502,
      body: { error: message },
    }
  }

  return {
    status: 200,
    body: { transcript: result.transcript, model: result.model },
  }
}
