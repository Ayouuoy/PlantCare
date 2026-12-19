module.exports = function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)

  const status = err.name === 'DuplicateNickname' ? 409 : err.status || 500
  const names = { 400: 'ValidationError', 404: 'NotFound', 409: 'Conflict', 413: 'PayloadTooLarge' }
  let message = err.message
  if (status >= 500) {
    console.error(err.stack)
    message = 'Something went wrong. Please try again later.'
  }
  if (err.type === 'entity.parse.failed') message = 'Invalid JSON body.'

  res.status(status)
  if (req.originalUrl.startsWith('/api/')) {
    return res.json({ error: names[status] || 'ServerError', message, details: err.details })
  }

  if (req.form && (status === 400 || status === 409)) {
    return res.render(req.form, { errors: err.details || { nickname: message } })
  }
  res.render('error', { status, message, errors: err.details || {} })
}
