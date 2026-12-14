const http = require('node:http')
const fs = require('node:fs/promises')
const path = require('node:path')
const { randomUUID } = require('node:crypto')
const calculate = require('./lib/calculator')
const validate = require('./lib/validate')
const storage = require('./lib/storage')
const { sendHtml, sendJson, readBody, parseQuery } = require('./lib/http-utils')
const { page, form, resultPage, historyPage, aboutPage } = require('./lib/views')

const port = process.env.PORT || 3000

function sendError(res, api, status, message) {
  if (api) return sendJson(res, status, { error: message })
  sendHtml(res, status, page(message, `<section class="card wide">
    <h2>${status} · ${message}</h2><a href="/">Back to calculator</a>
  </section>`))
}

async function handleCalculation(res, raw, api) {
  const { ok, values, errors } = validate(raw)
  if (!ok) {
    if (api) return sendJson(res, 400, { error: 'ValidationError', details: errors })
    return sendHtml(res, 400, await form(raw, errors))
  }

  const result = calculate(values)
  const createdAt = new Date().toISOString()
  await storage.addRecord({ id: randomUUID(), input: values, result, createdAt })

  if (api) return sendJson(res, 200, { input: values, result, calculatedAt: createdAt })
  sendHtml(res, 200, resultPage(values, result))
}

async function handleForm(req, res) {
  const raw = await readBody(req)
  if (raw === null) {
    res.setHeader('Connection', 'close')
    return sendError(res, false, 413, 'Request body exceeds 10 KB')
  }
  const type = req.headers['content-type']?.split(';')[0].trim().toLowerCase()
  if (type !== 'application/x-www-form-urlencoded') {
    return sendError(res, false, 400, 'Expected a URL-encoded form')
  }
  await handleCalculation(res, raw, false)
}

async function handleHistory(req, res, url) {
  const limit = url.searchParams.get('limit') ?? '20'
  if (!/^\d+$/.test(limit) || Number(limit) < 1 || Number(limit) > 100) {
    return sendJson(res, 400, {
      error: 'ValidationError', details: { limit: 'Limit must be an integer from 1 to 100.' }
    })
  }
  sendJson(res, 200, await storage.getHistory(Number(limit)))
}

async function sendCsv(req, res) {
  const history = await storage.getHistory()
  const lines = ['id,potVolumeL,plantType,temperature,location,rainExpected,waterMl,intervalDays,category,createdAt']
  for (const { id, input, result, createdAt } of history) {
    lines.push([id, input.potVolumeL, input.plantType, input.temperature, input.location,
      input.rainExpected, result.waterMl, result.intervalDays, result.category, createdAt].join(','))
  }
  res.writeHead(200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="history.csv"'
  })
  res.end(lines.join('\r\n'))
}

async function sendFile(res, name, type) {
  const file = await fs.readFile(path.join(__dirname, 'public', name))
  res.writeHead(200, { 'Content-Type': type })
  res.end(file)
}

const routes = new Map([
  ['GET /', async (req, res) => sendHtml(res, 200, await form({
    plantType: 'tropical', potVolumeL: '2', temperature: '25', location: 'indoor', rainExpected: 'no'
  }))],
  ['GET /style.css', (req, res) => sendFile(res, 'style.css', 'text/css; charset=utf-8')],
  ['GET /watering.jpg', (req, res) => sendFile(res, 'watering.jpg', 'image/jpeg')],
  ['POST /calculate', handleForm],
  ['GET /api/calculate', (req, res, url) => handleCalculation(res, parseQuery(url.searchParams), true)],
  ['GET /api/history', handleHistory],
  ['DELETE /api/history', async (req, res) => {
    await storage.clearHistory()
    res.writeHead(204)
    res.end()
  }],
  ['GET /api/history.csv', sendCsv],
  ['GET /history', async (req, res) => sendHtml(res, 200, historyPage(await storage.getHistory(10)))],
  ['GET /about', (req, res) => sendHtml(res, 200, aboutPage())]
])

const server = http.createServer(async (req, res) => {
  const start = performance.now()
  let pathname = '/'
  res.on('finish', () => {
    const ms = (performance.now() - start).toFixed(1)
    console.log(`${new Date().toISOString()} ${req.method} ${pathname} ${res.statusCode} ${ms}ms`)
  })

  try {
    const url = new URL(req.url, 'http://localhost')
    pathname = url.pathname
    const handler = routes.get(req.method + ' ' + pathname)
    if (handler) return await handler(req, res, url)

    const api = pathname.startsWith('/api/')
    const allowed = []
    for (const key of routes.keys()) {
      const [method, route] = key.split(' ')
      if (route === pathname) allowed.push(method)
    }
    if (allowed.length === 0) return sendError(res, api, 404, 'Page not found')
    res.setHeader('Allow', allowed.join(', '))
    sendError(res, api, 405, 'Method not allowed')
  } catch (error) {
    console.error(error)
    sendError(res, pathname.startsWith('/api/'), 500, 'Internal server error')
  }
})

storage.getHistory(1).catch(console.error).then(() => {
  server.listen(port, () => console.log(`http://localhost:${port}`))
})
