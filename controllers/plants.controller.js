const plants = require('../services/plants.service')
const { plant } = require('../lib/schemas')

async function list(req, res) {
  const filters = req.validated
  const api = req.baseUrl === '/api'
  if (!filters.limit && (!api || req.query.page !== undefined)) filters.limit = 6
  const result = await plants.list(filters)
  if (api) return res.json(result.plants)

  function pageLink(page) {
    const params = new URLSearchParams({ ...filters, page })
    return '/plants?' + params.toString()
  }

  res.render('plants/list', {
    ...result, filters, pageLink,
    pages: Math.max(1, Math.ceil(result.total / filters.limit)),
    message: req.query.msg === 'deleted' ? 'Plant deleted.' : ''
  })
}

function show(req, res) {
  if (req.baseUrl === '/api') return res.json(req.item)
  let message = ''
  if (req.query.msg === 'created') message = 'Plant created.'
  if (req.query.msg === 'updated') message = 'Plant updated.'
  res.render('plants/show', { item: req.item, message })
}

function form(req, res, next) {
  req.form = 'plants/form'
  res.locals.item = req.item
  res.locals.schema = plant
  res.locals.errors = {}
  if (req.method === 'POST') {
    res.locals.values = req.body || {}
    return next()
  }
  res.locals.values = req.item || {}
  res.render(req.form)
}

async function save(req, res, next) {
  const saved = await plants.save(req.validated, req.item?.id)
  if (!saved) return next()
  const msg = req.item ? 'updated' : 'created'
  res.redirect(303, '/plants/' + saved.id + '?msg=' + msg)
}

async function remove(req, res, next) {
  const deleted = await plants.remove(req.item.id)
  if (!deleted) return next()
  res.redirect(303, '/plants?msg=deleted')
}

module.exports = { list, show, form, save, remove }
