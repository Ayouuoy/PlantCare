const watering = require('../lib/calculator')
const schema = require('../lib/schemas')

function form(req, res, next) {
  req.form = 'calculator'
  res.locals.schema = schema.calculator
  res.locals.values = req.query
  res.locals.result = null
  res.locals.errors = {}
  if (Object.keys(req.query).length) return next()
  res.locals.values = {
    potVolumeL: 2, plantType: 'tropical', temperature: 25,
    location: 'indoor', rainExpected: 'no'
  }
  res.render('calculator')
}

function calculate(req, res) {
  const input = req.validated
  const result = watering(input)
  if (req.baseUrl === '/api') {
    return res.json({ input, result, calculatedAt: new Date().toISOString() })
  }
  res.render('calculator', { result })
}

module.exports = { form, calculate }
