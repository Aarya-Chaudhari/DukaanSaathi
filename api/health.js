function jsonResponse(status, body) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  })
}

export default {
  fetch(request) {
    if (request.method !== 'GET') {
      return jsonResponse(405, { error: 'Method not allowed.' })
    }

    return jsonResponse(200, { status: 'ok' })
  },
}
