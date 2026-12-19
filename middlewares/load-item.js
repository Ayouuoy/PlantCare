const plants = require('../services/plants.service')

module.exports = async function loadItem(req, res, next) {
  req.item = await plants.find(req.params.id)
  if (!req.item) {
    const err = new Error('Plant not found.')
    err.status = 404
    return next(err)
  }
  next()
}
