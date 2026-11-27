export async function fetchApiJson<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, init)
  } catch {
    throw new Error('Could not reach the DukaanSaathi API. Check your connection and try again.')
  }

  const contentType = response.headers.get('content-type')?.toLowerCase() || ''
  if (!contentType.includes('application/json')) {
    const message = response.ok
      ? 'The DukaanSaathi API returned an unexpected non-JSON response.'
      : `The DukaanSaathi API returned a non-JSON response (HTTP ${response.status}).`
    throw new Error(message)
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new Error(`The DukaanSaathi API returned invalid JSON (HTTP ${response.status}).`)
  }

  if (!response.ok) {
    const error = body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
      ? body.error
      : `API request failed (${response.status}).`
    throw new Error(error)
  }

  return body as T
}
