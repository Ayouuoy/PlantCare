const test = require('node:test')
const assert = require('node:assert/strict')
const calculate = require('../lib/calculator')

const plant = {
  potVolumeL: 2,
  plantType: 'tropical',
  temperature: 22,
  location: 'indoor',
  rainExpected: 'no'
}

test('2 L tropical plant needs 300 mL every 3 days', () => {
  assert.deepEqual(calculate(plant), { waterMl: 300, intervalDays: 3, category: 'normal' })
})

test('1.5 L herb at 32 °C needs 300 mL plus 20%', () => {
  const result = calculate({ ...plant, potVolumeL: 1.5, plantType: 'herb', temperature: 32 })
  assert.deepEqual(result, { waterMl: 360, intervalDays: 2, category: 'extra' })
})

test('succulent at exactly 20 °C uses the base rate', () => {
  const result = calculate({ ...plant, plantType: 'succulent', temperature: 20 })
  assert.deepEqual(result, { waterMl: 100, intervalDays: 14, category: 'normal' })
})

test('a partial step at 24.9 °C adds nothing', () => {
  assert.equal(calculate({ ...plant, temperature: 24.9 }).waterMl, 300)
})

test('the first 10% increase starts at exactly 25 °C', () => {
  const result = calculate({ ...plant, temperature: 25 })
  assert.deepEqual(result, { waterMl: 330, intervalDays: 3, category: 'extra' })
})

test('outdoor rain takes priority over high temperature', () => {
  const result = calculate({ ...plant, location: 'outdoor', rainExpected: 'yes', temperature: 35 })
  assert.deepEqual(result, { waterMl: 0, intervalDays: 1, category: 'skip' })
})

test('rain does not affect indoor plants', () => {
  assert.deepEqual(calculate({ ...plant, rainExpected: 'yes' }), calculate(plant))
})

test('a cold dry day outdoors does not reduce the base amount', () => {
  const result = calculate({ ...plant, location: 'outdoor', temperature: -5 })
  assert.equal(result.waterMl, 300)
})

test('round only after applying the temperature increase', () => {
  const result = calculate({ ...plant, potVolumeL: 1.23456, temperature: 25 })
  assert.equal(result.waterMl, 203.7)
})
