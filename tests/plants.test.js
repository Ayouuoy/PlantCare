const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const os = require('node:os')
const { randomUUID } = require('node:crypto')
const request = require('supertest')

const file = path.join(os.tmpdir(), 'plants-' + randomUUID() + '.json')
process.env.PLANTS_FILE = file
const app = require('../app')

const plant = {
  nickname: 'Clover', species: 'Oxalis triangularis', location: 'indoor',
  sunlight: 'medium', potVolumeL: 2, lastWateredAt: '2026-12-17'
}
const seed = [
  { ...plant, id: 'one' },
  { ...plant, id: 'two', nickname: 'Ivy', species: 'English ivy', potVolumeL: 12 },
  { ...plant, id: 'three', nickname: 'Mint', species: 'Spearmint', location: 'outdoor' }
]

test.beforeEach(() => fs.writeFile(file, JSON.stringify(seed)))
test.after(() => fs.rm(file, { force: true }))

test('API searches species without case and filters by location', async () => {
  const res = await request(app).get('/api/plants?q=OXALIS&location=indoor').expect(200)
  assert.deepEqual(res.body, [seed[0]])
  await request(app).get('/api/plants?q=clover&location=outdoor').expect(200, [])
})

test('API sorts numbers and applies pagination after filtering', async () => {
  const url = '/api/plants?location=indoor&sort=potVolumeL&order=desc'
  await request(app).get(url).expect(200, [seed[1], seed[0]])
  await request(app).get(url + '&page=2&limit=1').expect(200, [seed[0]])
})

test('validator reports all invalid query fields together', async () => {
  const res = await request(app).get('/api/plants?order=up&sort=price&location=roof&page=1.5&limit=101').expect(400)
  assert.equal(res.body.error, 'ValidationError')
  assert.deepEqual(Object.keys(res.body.details).sort(), ['limit', 'location', 'order', 'page', 'sort'])
})

test('invalid or repeated sort values return 400 on both routes', async () => {
  for (const query of ['sort=', 'sort=unknown', 'order=none', 'sort=nickname&sort=species', 'page=0']) {
    await request(app).get('/plants?' + query).expect(400).expect('Content-Type', /html/)
    await request(app).get('/api/plants?' + query).expect(400).expect('Content-Type', /json/)
  }
})

test('API returns one plant by id', async () => {
  await request(app).get('/api/plants/two').expect(200, seed[1])
})

test('missing plants and unknown URLs use the correct error format', async () => {
  await request(app).get('/api/plants/missing').expect(404, { error: 'NotFound', message: 'Plant not found.' })
  await request(app).get('/api/missing').expect(404).expect('Content-Type', /json/)
  await request(app).get('/missing').expect(404).expect('Content-Type', /html/)
  await request(app).get('/plants/missing/edit').expect(404)
  await request(app).post('/plants/missing/delete').expect(404)
})

test('calculator API converts numbers and applies the A1 formula', async () => {
  const res = await request(app).get('/api/calculate?potVolumeL=2&temperature=25&plantType=tropical&location=indoor&rainExpected=no').expect(200)
  assert.equal(res.body.input.potVolumeL, 2)
  assert.deepEqual(res.body.result, { waterMl: 330, intervalDays: 3, category: 'extra' })
})

test('calculator rejects empty and missing fields', async () => {
  const res = await request(app).get('/api/calculate?potVolumeL=&temperature=abc').expect(400)
  assert.equal(Object.keys(res.body.details).length, 5)
  await request(app).get('/calculator?temperature=abc').expect(400).expect(/Enter a number/)
})

test('create and update share validation and keep the submitted fields', async () => {
  for (const url of ['/plants', '/plants/one']) {
    const res = await request(app).post(url).type('form').send({
      ...plant, nickname: 'A', lastWateredAt: '2026-02-30', potVolumeL: -2, sunlight: 'none'
    }).expect(400)
    assert.match(res.text, /Minimum is 2 characters/)
    assert.match(res.text, /Enter a valid date/)
    assert.match(res.text, /Minimum is 0.01/)
    assert.match(res.text, /Choose low or medium or high/)
    assert.match(res.text, /value="Oxalis triangularis"/)
  }
  assert.deepEqual(JSON.parse(await fs.readFile(file, 'utf8')), seed)
})

test('nickname must be unique on create and update', async () => {
  for (const url of ['/plants', '/plants/two']) {
    await request(app).post(url).type('form').send({ ...plant, nickname: ' CLOVER ' })
      .expect(409).expect(/already taken/)
  }
  await request(app).post('/plants/one').type('form').send(plant).expect(303)
})

test('create, edit and delete persist changes with 303 redirects', async () => {
  const created = await request(app).post('/plants').type('form').send({ ...plant, nickname: 'Lily' }).expect(303)
  const url = created.headers.location.split('?')[0]
  assert.match(url, /^\/plants\/[a-f0-9-]{36}$/)
  await request(app).get(created.headers.location).expect(200).expect(/Plant created/)
  await request(app).get(url + '/edit').expect(200).expect(/value="Lily"/)
  await request(app).post(url).type('form').send({ ...plant, nickname: 'Rose' }).expect(303).expect('Location', url + '?msg=updated')
  const res = await request(app).get('/api' + url).expect(200)
  assert.equal(res.body.nickname, 'Rose')
  assert.ok(res.body.updatedAt >= res.body.createdAt)
  await request(app).post(url + '/delete').expect(303).expect('Location', '/plants?msg=deleted')
  await request(app).get(url).expect(404)
})

test('EJS escapes a script in the nickname on all plant pages', async () => {
  const nickname = '<script>alert(1)</script>'
  const res = await request(app).post('/plants').type('form').send({ ...plant, nickname }).expect(303)
  const url = res.headers.location.split('?')[0]
  for (const page of [url, url + '/edit', '/plants']) {
    const html = await request(app).get(page).expect(200)
    assert.ok(html.text.includes('&lt;script&gt;alert(1)&lt;/script&gt;'))
    assert.ok(!html.text.includes(nickname))
  }
})

test('concurrent requests cannot create duplicate nicknames', async () => {
  const responses = await Promise.all(['Fern', 'FERN'].map(nickname =>
    request(app).post('/plants').type('form').send({ ...plant, nickname })))
  assert.deepEqual(responses.map(r => r.status).sort(), [303, 409])
  const res = await request(app).get('/api/plants?q=fern').expect(200)
  assert.equal(res.body.length, 1)
})

test('corrupt JSON returns a generic 500 error without a stack trace', async t => {
  const log = t.mock.method(console, 'error', () => {})
  await fs.writeFile(file, '{broken')
  const res = await request(app).get('/api/plants').expect(500)
  assert.deepEqual(res.body, { error: 'ServerError', message: 'Something went wrong. Please try again later.' })
  await request(app).get('/plants').expect(500).expect(/Something went wrong/)
  assert.equal(log.mock.callCount(), 2)
})
