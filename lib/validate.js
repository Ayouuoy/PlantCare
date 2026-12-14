function validate(raw) {
  const errors = {}
  const values = {}

  function number(field, label, min, max) {
    const text = raw[field]?.trim()
    if (!text) {
      errors[field] = label + ' is required.'
    } else if (!/^-?(\d+|\d*\.\d+)(e[+-]?\d+)?$/i.test(text)) {
      errors[field] = 'Enter a number.'
    } else {
      const value = Number(text)
      if (value < min || value > max) {
        errors[field] = `${label} must be between ${min} and ${max}.`
      } else {
        values[field] = value
      }
    }
  }

  function choice(field, options) {
    if (options.includes(raw[field])) {
      values[field] = raw[field]
    } else {
      errors[field] = 'Choose ' + options.join(' or ') + '.'
    }
  }

  number('potVolumeL', 'Pot volume', 0.01, 1000)
  number('temperature', 'Temperature', -50, 60)
  choice('plantType', ['succulent', 'tropical', 'herb'])
  choice('location', ['indoor', 'outdoor'])
  choice('rainExpected', ['yes', 'no'])

  return { ok: Object.keys(errors).length === 0, values, errors }
}

module.exports = validate
