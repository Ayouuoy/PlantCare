function check(value, rule) {
  if (rule.type === 'enum' && !rule.options.includes(value)) {
    return 'Choose ' + rule.options.join(' or ') + '.'
  }

  if (rule.type === 'date') {
    const date = new Date(value)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000') ||
        isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      return 'Enter a valid date in YYYY-MM-DD format.'
    }
  }

  if (rule.type === 'integer' && !/^-?\d+$/.test(value)) {
    return 'Enter a whole number.'
  }
  if (rule.type === 'number' && !/^-?(\d+|\d*\.\d+)(e[+-]?\d+)?$/i.test(value)) {
    return 'Enter a number.'
  }

  const number = rule.type === 'number' || rule.type === 'integer'
  if (number && !Number.isFinite(Number(value))) return 'Enter a finite number.'
  const size = rule.type === 'string' ? value.length : number ? Number(value) : value
  const unit = rule.type === 'string' ? ' characters' : ''
  if (size < rule.min) return 'Minimum is ' + rule.min + unit + '.'
  if (size > rule.max) return 'Maximum is ' + rule.max + unit + '.'
}

module.exports = function validate(schema) {
  return function (req, res, next) {
    const input = req.method === 'POST' ? req.body || {} : req.query
    const errors = {}
    const values = {}

    for (const [key, rule] of Object.entries(schema)) {
      const raw = input[key]
      const numeric = rule.type === 'number' || rule.type === 'integer'
      if (raw !== undefined && typeof raw !== 'string' && !(numeric && typeof raw === 'number')) {
        errors[key] = 'Enter one value.'
        continue
      }
      const value = String(raw ?? '').trim()
      if (raw === undefined) {
        if (rule.required) errors[key] = 'This field is required.'
        else if (rule.default !== undefined) values[key] = rule.default
        continue
      }
      if (!value && rule.required) {
        errors[key] = 'This field is required.'
        continue
      }
      if (!value && rule.allowEmpty) continue

      const message = check(value, rule)
      if (message) errors[key] = message
      else values[key] = numeric ? Number(value) : value
    }

    if (Object.keys(errors).length) {
      const err = new Error('Please check the marked fields.')
      err.status = 400
      err.details = errors
      return next(err)
    }
    req.validated = values
    next()
  }
}
