function sendHtml(res, status, html) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' })
  res.end(html)
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(data, null, 2))
}

function parseQuery(params) {
  return Object.fromEntries(params)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0

    req.on('data', chunk => {
      size += chunk.length
      if (size > 10 * 1024) {
        req.pause()
        resolve(null)
        return
      }
      chunks.push(chunk)
    })

    req.on('end', () => {
      const body = Buffer.concat(chunks).toString('utf8')
      resolve(parseQuery(new URLSearchParams(body)))
    })
    req.on('error', reject)
  })
}

module.exports = { sendHtml, sendJson, readBody, parseQuery }
